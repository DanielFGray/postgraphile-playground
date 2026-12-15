import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { createEngine } from "./engine";

const authorSql = `
  create table author (id serial primary key, name text not null);
  insert into author (name) values ('Alice'), ('Bob');
`;

// Rebuilding drops the tables and builds a new schema on the same PGlite and the same pg service.
const thingSql = `
  create table thing (id serial primary key, label text not null);
  insert into thing (label) values ('first');
`;

const engine = (initialSql: string) =>
  Effect.acquireRelease(
    Effect.promise(() => createEngine(initialSql)),
    (engine) => Effect.promise(() => engine.destroy()),
  );

it.effect("serves queries, then serves a rebuilt schema", () =>
  Effect.gen(function* () {
    const { fetcher, rebuild } = yield* engine(authorSql);

    const authors = yield* Effect.promise(() => fetcher({ query: "{ allAuthors { nodes { name } } }" }));
    assert.deepStrictEqual(authors.data, { allAuthors: { nodes: [{ name: "Alice" }, { name: "Bob" }] } });

    const rebuilt = yield* Effect.promise(() => rebuild(thingSql));
    assert.isUndefined(rebuilt.error);

    const things = yield* Effect.promise(() => fetcher({ query: "{ allThings { nodes { label } } }" }));
    assert.deepStrictEqual(things.data, { allThings: { nodes: [{ label: "first" }] } });
  }),
);

it.effect("runs a mutation through withTransaction", () =>
  Effect.gen(function* () {
    const { fetcher } = yield* engine(authorSql);

    const created = yield* Effect.promise(() =>
      fetcher({ query: `mutation { createAuthor(input: { author: { name: "Carol" } }) { author { name } } }` }),
    );
    assert.deepStrictEqual(created.data, { createAuthor: { author: { name: "Carol" } } });

    const authors = yield* Effect.promise(() => fetcher({ query: "{ allAuthors { nodes { name } } }" }));
    assert.deepStrictEqual(authors.data, { allAuthors: { nodes: [{ name: "Alice" }, { name: "Bob" }, { name: "Carol" }] } });
  }),
);
