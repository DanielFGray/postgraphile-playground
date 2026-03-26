import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Ruru, MigrationContext, PresetContext, ShareContext } from "./ruru";
import type { MigrationContextValue, PresetContextValue, ShareContextValue } from "./ruru";
import { createEngine, type Engine } from "./engine";
import { evalPreset } from "./evalPreset";
import { getGist, unpackGist, parseGistId } from "./github";
import { decodePlayground } from "./urlCodec";
import {
  extractPlaceholders,
  substitutePlaceholders,
  savePlaceholders,
} from "./placeholders";
import { PlaceholderModal } from "./PlaceholderModal";
import "graphiql/style.css";
import "@graphiql/plugin-explorer/style.css";
import "./ruru/ruru.css";

const DEFAULT_MIGRATION = `-- Edit your schema here and click "Apply" (or Ctrl+Enter)

CREATE TABLE author (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  bio TEXT
);

CREATE TABLE post (
  id SERIAL PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES author(id),
  title TEXT NOT NULL,
  body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed data
INSERT INTO author (name, bio) VALUES
  ('Alice', 'Writes about databases'),
  ('Bob', 'Writes about GraphQL');

INSERT INTO post (author_id, title, body) VALUES
  (1, 'PGlite is amazing', 'It runs Postgres in your browser!'),
  (1, 'Effect is great', 'Structured concurrency for TypeScript'),
  (2, 'GraphQL + Postgres', 'A natural combination');
`;

const DEFAULT_PRESET = `// PostGraphile Preset — export default a preset object to configure PostGraphile.
// Apply with Ctrl+Enter. Available modules: postgraphile, postgraphile/utils, grafast, graphql
//
// A preset can include:
//   plugins  — an array of PostGraphile plugins
//   schema   — schema build options (e.g. pgOmitListSuffix)
//   grafast  — grafast execution options
//   extends  — other presets to extend

import { makeExtendSchemaPlugin, gql } from "postgraphile/utils";

const HelloPlugin = makeExtendSchemaPlugin((build) => ({
  typeDefs: gql\`
    extend type Query {
      hello: String
    }
  \`,
  plans: {
    Query: {
      hello() {
        return build.grafast.constant("Hello from a custom plugin!");
      },
    },
  },
}));

export default {
  plugins: [HelloPlugin],
};
`;

const DEFAULT_QUERY = `{
  allAuthors {
    nodes {
      rowId
      name
      bio
    }
  }
  allPosts {
    nodes {
      title
      body
      authorByAuthorId {
        name
      }
    }
  }
}`;

type Status =
  | { state: "booting" }
  | { state: "building" }
  | { state: "ready" }
  | { state: "applying" }
  | { state: "error"; message: string };

/** Parse #gist/ID from URL hash */
function getGistIdFromHash(): string | null {
  const hash = window.location.hash;
  const match = hash.match(/^#gist\/([a-f0-9]+)/i);
  return match?.[1] ?? null;
}

/** Check if URL hash contains encoded playground state */
function getEncodedFromHash(): string | null {
  const hash = window.location.hash;
  const match = hash.match(/^#encoded\/(.+)/);
  return match?.[1] ?? null;
}

export function App() {
  const [migration, setMigration] = useState(DEFAULT_MIGRATION);
  const [presetCode, setPresetCode] = useState(DEFAULT_PRESET);
  const [defaultQuery, setDefaultQuery] = useState(DEFAULT_QUERY);
  const [presetError, setPresetError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ state: "booting" });
  const [schemaVersion, setSchemaVersion] = useState(0);
  const [gistId, setGistId] = useState<string | null>(getGistIdFromHash);
  const engineRef = useRef<Engine | null>(null);

  // Boot engine on mount (optionally loading from a gist URL)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setStatus({ state: "building" });

        // If URL has a gist or encoded hash, load it first
        let initialMigration = DEFAULT_MIGRATION;
        const hashGistId = getGistIdFromHash();
        const encodedData = getEncodedFromHash();
        if (hashGistId) {
          try {
            const gist = await getGist(hashGistId);
            const values = unpackGist(gist);
            if (values.migration) {
              initialMigration = values.migration;
              setMigration(values.migration);
            }
            if (values.preset) setPresetCode(values.preset);
            if (values.query) setDefaultQuery(values.query);
            setGistId(hashGistId);
          } catch {
            // Gist load failed — continue with defaults
          }
        } else if (encodedData) {
          try {
            const values = await decodePlayground(encodedData);
            if (values.migration) {
              initialMigration = values.migration;
              setMigration(values.migration);
            }
            if (values.preset) setPresetCode(values.preset);
            if (values.query) setDefaultQuery(values.query);
          } catch {
            // Decode failed — continue with defaults
          }
        }

        // Substitute any placeholders using saved values (skip modal on boot)
        const placeholders = extractPlaceholders(initialMigration);
        if (placeholders.length > 0) {
          const saved = (await import("./placeholders")).loadSavedPlaceholders();
          const allFilled = placeholders.every((p) => saved[p]?.trim());
          if (allFilled) {
            initialMigration = substitutePlaceholders(initialMigration, saved);
          }
          // If not all filled, engine boots with raw SQL — user can Apply to trigger modal
        }

        const engine = await createEngine(initialMigration);
        if (cancelled) {
          await engine.destroy();
          return;
        }
        engineRef.current = engine;
        setStatus({ state: "ready" });
      } catch (e: any) {
        if (!cancelled) setStatus({ state: "error", message: e.message });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Refs so rebuild callbacks always see latest values without re-creating
  const migrationRef = useRef(migration);
  migrationRef.current = migration;
  const presetCodeRef = useRef(presetCode);
  presetCodeRef.current = presetCode;
  const lastPresetRef = useRef<any>(undefined);

  // Placeholder modal state
  const [pendingPlaceholders, setPendingPlaceholders] = useState<{
    placeholders: string[];
    sql: string;
    preset?: any;
  } | null>(null);

  // Full restart: drop tables → re-run SQL → rebuild schema (optionally with preset)
  const doRebuild = useCallback(async (sql: string, preset?: any) => {
    const engine = engineRef.current;
    if (!engine) return;

    setPresetError(null);
    setStatus({ state: "applying" });

    try {
      const result = await engine.rebuild(sql, preset);
      if (result.error) {
        setPresetError(result.error);
        setStatus({ state: "error", message: result.error });
      } else {
        lastPresetRef.current = preset;
        setSchemaVersion((v) => v + 1);
        setStatus({ state: "ready" });
      }
    } catch (e: any) {
      setPresetError(e.message);
      setStatus({ state: "error", message: e.message });
    }
  }, []);

  /** Check for placeholders; if found show modal, else rebuild directly. */
  const rebuildWithPlaceholders = useCallback(
    (sql: string, preset?: any) => {
      const placeholders = extractPlaceholders(sql);
      if (placeholders.length > 0) {
        setPendingPlaceholders({ placeholders, sql, preset });
      } else {
        doRebuild(sql, preset);
      }
    },
    [doRebuild],
  );

  const onPlaceholderSubmit = useCallback(
    (vars: Record<string, string>) => {
      if (!pendingPlaceholders) return;
      savePlaceholders(vars);
      const processed = substitutePlaceholders(
        pendingPlaceholders.sql,
        vars,
      );
      setPendingPlaceholders(null);
      doRebuild(processed, pendingPlaceholders.preset);
    },
    [pendingPlaceholders, doRebuild],
  );

  const onPlaceholderCancel = useCallback(() => {
    setPendingPlaceholders(null);
  }, []);

  const applyMigration = useCallback(async () => {
    rebuildWithPlaceholders(migrationRef.current, lastPresetRef.current);
  }, [rebuildWithPlaceholders]);

  const applyPresetCode = useCallback(async () => {
    setPresetError(null);

    try {
      const { preset, error: evalError } = await evalPreset(presetCodeRef.current);
      if (evalError) {
        setPresetError(evalError);
        return;
      }
      rebuildWithPlaceholders(migrationRef.current, preset);
    } catch (e: any) {
      setPresetError(e.message);
    }
  }, [rebuildWithPlaceholders]);

  const fetcher = useCallback(
    async (params: { query: string; variables?: Record<string, unknown> }) => {
      const engine = engineRef.current;
      if (!engine) throw new Error("Engine not ready");
      return engine.fetcher(params);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schemaVersion],
  );

  const migrationCtx = useMemo<MigrationContextValue>(
    () => ({
      value: migration,
      onChange: setMigration,
      onApply: applyMigration,
      status: status.state,
    }),
    [migration, applyMigration, status.state],
  );

  const presetCtx = useMemo<PresetContextValue>(
    () => ({
      value: presetCode,
      onChange: setPresetCode,
      onApply: applyPresetCode,
      status: status.state,
      error: presetError,
    }),
    [presetCode, applyPresetCode, status.state, presetError],
  );

  const loadGist = useCallback(
    (values: { migration?: string; preset?: string; query?: string }) => {
      if (values.migration) setMigration(values.migration);
      if (values.preset) setPresetCode(values.preset);
      if (values.query) setDefaultQuery(values.query);
      // Trigger a rebuild with the new migration
      if (values.migration && engineRef.current) {
        migrationRef.current = values.migration;
        rebuildWithPlaceholders(values.migration, lastPresetRef.current);
      }
    },
    [rebuildWithPlaceholders],
  );

  const shareCtx = useMemo<ShareContextValue>(
    () => ({ loadGist, gistId, setGistId }),
    [loadGist, gistId],
  );

  const isReady = status.state === "ready";

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <MigrationContext.Provider value={migrationCtx}>
        <PresetContext.Provider value={presetCtx}>
          <ShareContext.Provider value={shareCtx}>
            {isReady ? (
              <Ruru
                key={schemaVersion}
                fetcher={fetcher}
                defaultQuery={defaultQuery}
              />
            ) : (
              <div style={placeholderStyleCSS}>
                {status.state === "error"
                  ? `Error: ${(status as any).message}`
                  : "Initializing..."}
              </div>
            )}
          </ShareContext.Provider>
        </PresetContext.Provider>
      </MigrationContext.Provider>
      {pendingPlaceholders && (
        <PlaceholderModal
          placeholders={pendingPlaceholders.placeholders}
          onSubmit={onPlaceholderSubmit}
          onCancel={onPlaceholderCancel}
        />
      )}
    </div>
  );
}

const placeholderStyleCSS: React.CSSProperties = {
  flex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#888",
  background: "#1a1a2e",
};
