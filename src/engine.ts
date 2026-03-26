/**
 * GraphQL engine: builds PostGraphile schema from PGlite and executes queries.
 * Runs makeSchema() directly in the browser — no Node.js `pg` package needed.
 */

import { PGlite } from "@electric-sql/pglite";
import { makePgService } from "dataplan-pglite";
import { makeSchema } from "postgraphile";
import { grafast } from "postgraphile/grafast";
import _amber from "postgraphile/presets/amber";
const amber = (_amber as any).PostGraphileAmberPreset ?? (_amber as any).default ?? _amber;
import type { GraphQLSchema } from "graphql";
import type { WithPgClient } from "@dataplan/pg";

export interface Engine {
  db: PGlite;
  schema: GraphQLSchema;
  resolvedPreset: any;
  withPgClient: WithPgClient;
  /** Full restart: drop tables → re-run SQL → rebuild schema with preset */
  rebuild(sql: string, customPreset?: any): Promise<{ schema: GraphQLSchema; error?: string }>;
  fetcher(params: { query: string; variables?: Record<string, unknown> }): Promise<any>;
  destroy(): Promise<void>;
}

async function buildSchema(db: PGlite, customPreset?: any): Promise<{ schema: GraphQLSchema; resolvedPreset: any }> {
  const presets = [amber];
  if (customPreset) presets.push(customPreset);
  return makeSchema({
    extends: presets,
    pgServices: [
      makePgService({ pglite: db, schemas: ["public"] }),
    ],
  });
}

export async function createEngine(initialSql: string): Promise<Engine> {
  const db = new PGlite();

  // Apply initial migrations
  await db.exec(initialSql);

  // Build the schema
  const { schema, resolvedPreset } = await buildSchema(db);

  // Get a withPgClient for query execution
  const { adaptor } = await import("dataplan-pglite");
  const withPgClient = adaptor.createWithPgClient({ pglite: db });

  async function rebuild(sql: string, customPreset?: any) {
    // Drop all user tables
    const tables = await db.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    );
    for (const { tablename } of tables.rows) {
      await db.exec(`DROP TABLE IF EXISTS "${tablename}" CASCADE`);
    }

    try {
      await db.exec(sql);
      const result = await buildSchema(db, customPreset);
      engine.schema = result.schema;
      engine.resolvedPreset = result.resolvedPreset;
      return { schema: result.schema };
    } catch (e: any) {
      return { schema: engine.schema, error: e.message };
    }
  }

  async function fetcher(params: { query: string; variables?: Record<string, unknown> }) {
    return grafast({
      schema: engine.schema,
      resolvedPreset: {
        ...engine.resolvedPreset,
        grafast: {
          ...engine.resolvedPreset.grafast,
          explain: true,
          context(requestContext: any) {
            return {
              pgSettings: requestContext.pgSettings ?? {},
              withPgClient: requestContext.withPgClient,
            };
          },
        },
      },
      requestContext: {
        pgSettings: {},
        withPgClient,
      },
      source: params.query,
      variableValues: params.variables,
    });
  }

  async function destroy() {
    await db.close();
  }

  const engine: Engine = {
    db,
    schema,
    resolvedPreset,
    withPgClient,
    rebuild,
    fetcher,
    destroy,
  };

  return engine;
}
