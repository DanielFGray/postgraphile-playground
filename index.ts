/**
 * Spike: PostGraphile V5 schema generation + execution against PGlite
 *
 * Step 1: Can makeSchema() work against PGlite in Bun? (not browser yet)
 * Step 2: Can we execute a GraphQL query via grafast against PGlite?
 * Step 3: Can we export the schema for browser use?
 */

import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@middle-management/pglite-pg-adapter";
import { makeSchema } from "postgraphile";
import { grafast } from "postgraphile/grafast";
import { makePgService } from "postgraphile/adaptors/pg";

async function main() {
  console.log("--- Step 1: Boot PGlite + seed data ---");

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

    INSERT INTO author (name, bio) VALUES
      ('Alice', 'Writes about databases'),
      ('Bob', 'Writes about GraphQL');

    INSERT INTO post (author_id, title, body) VALUES
      (1, 'PGlite is amazing', 'It runs Postgres in your browser!'),
      (1, 'Effect is great', 'Structured concurrency for TypeScript'),
      (2, 'GraphQL + Postgres', 'A natural combination');
  `);

  const result = await db.query("SELECT * FROM author");
  console.log("Authors:", result.rows);

  console.log("\n--- Step 2: Build GraphQL schema via PostGraphile ---");

  // Wrap PGlite with pg-compatible Pool
  const pool = new Pool({ pglite: db });

  try {
    const { schema, resolvedPreset } = await makeSchema({
      extends: [(await import("postgraphile/presets/amber")).default],
      pgServices: [
        makePgService({
          pool,
          schemas: ["public"],
        }),
      ],
    });

    console.log("Schema built successfully!");
    console.log(
      "Types:",
      Object.keys(schema.getTypeMap())
        .filter((t) => !t.startsWith("__"))
        .join(", ")
    );

    console.log("\n--- Step 3: Execute a GraphQL query ---");

    // Discover the actual field names PostGraphile generated
    const queryType = schema.getQueryType();
    if (queryType) {
      console.log("Query fields:", Object.keys(queryType.getFields()).join(", "));
    }
    const authorType = schema.getType("Author");
    if (authorType && "getFields" in authorType) {
      console.log("Author fields:", Object.keys((authorType as any).getFields()).join(", "));
    }

    // Check Post type fields too
    const postType = schema.getType("Post");
    if (postType && "getFields" in postType) {
      console.log("Post fields:", Object.keys((postType as any).getFields()).join(", "));
    }

    const gqlResult = await grafast({
      schema,
      resolvedPreset,
      requestContext: {},
      source: `{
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
      }`,
    });

    console.log("GraphQL result:");
    console.log(JSON.stringify(gqlResult, null, 2));
  } catch (err) {
    console.error("Failed:", err);
  }

  await pool.end();
  await db.close();
}

main().catch(console.error);
