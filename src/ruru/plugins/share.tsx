import type { GraphiQLPlugin } from "@graphiql/react";
import { StarIcon, useGraphiQL } from "@graphiql/react";
import type { FC } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  requestDeviceCode,
  pollForToken,
  getGist,
  createGist,
  updateGist,
  getUser,
  parseGistId,
  packGist,
  unpackGist,
  type GitHubUser,
  type DeviceCodeResponse,
} from "../../github";
import { encodePlayground } from "../../urlCodec";
import { MigrationContext } from "./migration.tsx";
import { PresetContext } from "./preset.tsx";

// ── Context ───────────────────────────────────────────────────────

export interface ShareContextValue {
  /** Load values from a gist into the editors */
  loadGist: (values: {
    migration?: string;
    preset?: string;
    query?: string;
  }) => void;
  /** Current gist ID if loaded/saved */
  gistId: string | null;
  setGistId: (id: string | null) => void;
}

export const ShareContext = createContext<ShareContextValue | null>(null);

// ── Constants ─────────────────────────────────────────────────────

const TOKEN_KEY = "postgraphile-playground:github-token";
const USER_KEY = "postgraphile-playground:github-user";

// ── Panel ─────────────────────────────────────────────────────────

const SharePanel: FC = () => {
  const shareCtx = useContext(ShareContext);
  const migrationCtx = useContext(MigrationContext);
  const presetCtx = useContext(PresetContext);
  const queryEditor = useGraphiQL((s) => s.queryEditor);
  const query = queryEditor?.getValue();

  const [token, setTokenState] = useState<string | null>(
    () => localStorage.getItem(TOKEN_KEY),
  );
  const [user, setUser] = useState<GitHubUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [deviceCode, setDeviceCode] = useState<DeviceCodeResponse | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importValue, setImportValue] = useState("");
  const [saving, setSaving] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const setToken = useCallback((t: string | null) => {
    setTokenState(t);
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  }, []);

  // Fetch user info when token is set
  useEffect(() => {
    if (!token) {
      setUser(null);
      localStorage.removeItem(USER_KEY);
      return;
    }
    getUser(token)
      .then((u) => {
        setUser(u);
        localStorage.setItem(USER_KEY, JSON.stringify(u));
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      });
  }, [token, setToken]);

  // ── OAuth Device Flow ──────────────────────────────────────────

  const startDeviceFlow = useCallback(async () => {
    setError(null);
    setStatus("Requesting device code...");
    try {
      const dc = await requestDeviceCode();
      setDeviceCode(dc);
      setStatus(null);

      const abort = new AbortController();
      abortRef.current = abort;

      const tokenRes = await pollForToken(
        dc.device_code,
        dc.interval,
        abort.signal,
      );
      setToken(tokenRes.access_token);
      setDeviceCode(null);
      setStatus(null);
    } catch (e: any) {
      if (e.name !== "AbortError") {
        setError(e.message);
      }
      setDeviceCode(null);
      setStatus(null);
    }
  }, [setToken]);

  const cancelDeviceFlow = useCallback(() => {
    abortRef.current?.abort();
    setDeviceCode(null);
    setStatus(null);
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    abortRef.current?.abort();
    setDeviceCode(null);
  }, [setToken]);

  // ── Import ─────────────────────────────────────────────────────

  const handleImport = useCallback(async () => {
    if (!shareCtx) return;
    const id = parseGistId(importValue);
    if (!id) {
      setError("Invalid gist URL or ID");
      return;
    }
    setError(null);
    setStatus("Loading gist...");
    try {
      const gist = await getGist(id);
      const values = unpackGist(gist);
      shareCtx.loadGist(values);
      shareCtx.setGistId(id);
      window.location.hash = `gist/${id}`;
      setStatus("Loaded!");
      setTimeout(() => setStatus(null), 2000);
    } catch (e: any) {
      setError(e.message);
      setStatus(null);
    }
  }, [importValue, shareCtx]);

  // ── Export ─────────────────────────────────────────────────────

  const handleExport = useCallback(async () => {
    if (!token || !migrationCtx || !presetCtx) return;
    setError(null);
    setSaving(true);
    try {
      const files = packGist(
        migrationCtx.value,
        presetCtx.value,
        query ?? "",
      );
      const description = "postgraphile-playground playground";
      let gist;
      if (shareCtx?.gistId) {
        gist = await updateGist(token, shareCtx.gistId, description, files);
      } else {
        gist = await createGist(token, description, files);
      }
      shareCtx?.setGistId(gist.id);
      window.location.hash = `gist/${gist.id}`;
      setStatus("Saved!");
      setTimeout(() => setStatus(null), 2000);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }, [token, migrationCtx, presetCtx, query, shareCtx]);

  // ── Copy link ──────────────────────────────────────────────────

  const copyLink = useCallback(() => {
    if (!shareCtx?.gistId) return;
    const url = `${window.location.origin}${window.location.pathname}#gist/${shareCtx.gistId}`;
    navigator.clipboard.writeText(url);
    setStatus("Copied!");
    setTimeout(() => setStatus(null), 1500);
  }, [shareCtx?.gistId]);

  // ── Copy as encoded URL ─────────────────────────────────────

  const copyEncodedUrl = useCallback(async () => {
    if (!migrationCtx || !presetCtx) return;
    try {
      const encoded = await encodePlayground({
        migration: migrationCtx.value,
        preset: presetCtx.value,
        query: query ?? "",
      });
      const url = `${window.location.origin}${window.location.pathname}#encoded/${encoded}`;
      await navigator.clipboard.writeText(url);
      setStatus("URL copied!");
      setTimeout(() => setStatus(null), 1500);
    } catch (e: any) {
      setError(e.message);
    }
  }, [migrationCtx, presetCtx, query]);

  if (!shareCtx) return <div>Share context not available</div>;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        gap: 12,
        padding: 12,
        fontSize: "0.85rem",
        overflow: "auto",
      }}
    >
      <div className="graphiql-doc-explorer-header" style={{ padding: 0 }}>
        <div className="graphiql-doc-explorer-title">Share</div>
      </div>

      {/* Status / Error */}
      {error && (
        <div style={{ ...msgStyle, color: "hsl(var(--color-error))" }}>
          {error}
        </div>
      )}
      {status && <div style={msgStyle}>{status}</div>}

      {/* Auth Section */}
      <Section title="GitHub Account">
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <img
              src={user.avatar_url}
              alt=""
              style={{ width: 24, height: 24, borderRadius: "50%" }}
            />
            <span style={{ flex: 1 }}>{user.login}</span>
            <SmallButton onClick={signOut}>Sign out</SmallButton>
          </div>
        ) : deviceCode ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div>
              Go to{" "}
              <a
                href={deviceCode.verification_uri}
                target="_blank"
                rel="noreferrer"
                style={{ color: "hsl(var(--color-primary))" }}
              >
                {deviceCode.verification_uri}
              </a>
            </div>
            <div>
              Enter code:{" "}
              <code
                style={{
                  fontSize: "1.1em",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  userSelect: "all",
                }}
              >
                {deviceCode.user_code}
              </code>
            </div>
            <div style={{ fontSize: "0.75rem", opacity: 0.6 }}>
              Waiting for authorization...
            </div>
            <SmallButton onClick={cancelDeviceFlow}>Cancel</SmallButton>
          </div>
        ) : (
          <SmallButton onClick={startDeviceFlow}>
            Sign in with GitHub
          </SmallButton>
        )}
      </Section>

      {/* Import Section */}
      <Section title="Import from Gist">
        <div style={{ display: "flex", gap: 6 }}>
          <input
            type="text"
            placeholder="Gist URL or ID"
            value={importValue}
            onChange={(e) => setImportValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleImport()}
            style={inputStyle}
          />
          <SmallButton onClick={handleImport}>Load</SmallButton>
        </div>
      </Section>

      {/* Share as URL */}
      <Section title="Share as URL">
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <SmallButton onClick={copyEncodedUrl}>
            Copy playground URL
          </SmallButton>
          <div style={{ fontSize: "0.7rem", opacity: 0.5 }}>
            Encodes the current state directly in the URL — no GitHub needed
          </div>
        </div>
      </Section>

      {/* Export Section */}
      <Section title="Export to Gist">
        {token ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <SmallButton onClick={handleExport} disabled={saving}>
              {shareCtx.gistId ? "Update Gist" : "Create Gist"}
            </SmallButton>
            {shareCtx.gistId && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: "0.8rem",
                }}
              >
                <a
                  href={`https://gist.github.com/${shareCtx.gistId}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: "hsl(var(--color-primary))",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    flex: 1,
                  }}
                >
                  {shareCtx.gistId.slice(0, 12)}...
                </a>
                <SmallButton onClick={copyLink}>Copy link</SmallButton>
              </div>
            )}
          </div>
        ) : (
          <div style={{ opacity: 0.6 }}>Sign in to export</div>
        )}
      </Section>
    </div>
  );
};

export const SHARE_PLUGIN: GraphiQLPlugin = {
  title: "Share",
  icon: StarIcon,
  content: SharePanel,
};

// ── Small UI helpers ──────────────────────────────────────────────

const Section: FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <div>
    <div
      style={{
        fontSize: "0.7rem",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        opacity: 0.5,
        marginBottom: 6,
      }}
    >
      {title}
    </div>
    {children}
  </div>
);

const SmallButton: FC<
  React.ButtonHTMLAttributes<HTMLButtonElement>
> = (props) => (
  <button
    {...props}
    style={{
      background: "hsl(var(--color-primary))",
      color: "hsl(var(--color-base))",
      border: "none",
      borderRadius: 4,
      padding: "4px 10px",
      cursor: props.disabled ? "not-allowed" : "pointer",
      fontSize: "0.8rem",
      fontWeight: 600,
      opacity: props.disabled ? 0.5 : 1,
      whiteSpace: "nowrap",
      ...props.style,
    }}
  />
);

const msgStyle: React.CSSProperties = {
  fontSize: "0.75rem",
  fontFamily: "monospace",
  padding: "4px 8px",
  borderRadius: 4,
  background: "hsl(var(--color-neutral) / 0.1)",
};

const inputStyle: React.CSSProperties = {
  flex: 1,
  background: "transparent",
  border: "1px solid hsl(var(--color-neutral) / 0.3)",
  borderRadius: 4,
  padding: "4px 8px",
  color: "inherit",
  fontSize: "0.8rem",
  outline: "none",
};
