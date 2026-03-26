/**
 * Build-time script (runs in Bun/Node, NOT browser)
 *
 * 1. Boots PGlite
 * 2. Seeds a sample schema
 * 3. Uses PostGraphile makeSchema() to introspect and build a GraphQL schema
 * 4. Exports the schema via graphile-export for browser consumption
 */

import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@middle-management/pglite-pg-adapter";
import { makeSchema } from "postgraphile";
import { makePgService } from "postgraphile/adaptors/pg";
import { exportSchemaAsString } from "graphile-export";
import { writeFileSync } from "fs";
import { printSchema } from "graphql";

async function main() {
  const db = new PGlite();

  await db.exec(`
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
  `);

  const pool = new Pool({ pglite: db });

  const preset = {
    extends: [(await import("postgraphile/presets/amber")).default],
    pgServices: [
      makePgService({
        pool,
        schemas: ["public"],
      }),
    ],
  };

  const { schema, resolvedPreset } = await makeSchema(preset);

  // Export as executable JS module
  const { code } = await exportSchemaAsString(schema, {
    mode: "graphql-js",
    modules: {
      graphql: "graphql",
      grafast: "grafast",
      "@dataplan/pg": "@dataplan/pg",
      "pg-sql2": "pg-sql2",
    },
  });

  writeFileSync("exported-schema.mjs", code);
  console.log("Wrote exported-schema.mjs");

  // Also export the SDL for reference
  writeFileSync("schema.graphql", printSchema(schema));
  console.log("Wrote schema.graphql");

  await pool.end();
  await db.close();
}

main().catch(console.error);
