import { getWithPgClientFromPgService } from "@dataplan/pg";
import type { WithPgClient } from "@dataplan/pg";
import { PGlite } from "@electric-sql/pglite";
import { assert, describe, layer } from "@effect/vitest";
import { Context, Effect, Fiber, Layer, Predicate, Schema } from "effect";
import { PgliteError, makePgService } from "./pgliteAdapter";
import type { PgliteClient } from "./pgliteAdapter";

class SessionFailure extends Schema.TaggedError<SessionFailure>()("SessionFailure", {
  cause: Schema.Defect(),
}) {}

/** A PGlite plus the Promise-facing `withPgClient` that Graphile receives, built through `makePgService`. */
class TestDb extends Context.Service<TestDb, {
  readonly db: PGlite;
  session<T>(
    pgSettings: Record<string, string | undefined> | null,
    callback: (client: PgliteClient) => Promise<T>,
  ): Effect.Effect<T, SessionFailure>;
}>()("graphile-lite/pgliteAdapter.test/TestDb") {
  static readonly layer = Layer.effect(
    TestDb,
    Effect.gen(function* () {
      const db = yield* Effect.acquireRelease(
        Effect.promise(() => PGlite.create()),
        (db) => Effect.promise(() => db.close()),
      );
      const service = yield* Effect.acquireRelease(
        Effect.sync(() => makePgService({ pglite: db })),
        (service) => Effect.promise(() => service.release()),
      );
      const withPgClient: WithPgClient<PgliteClient> = yield* Effect.promise(async () =>
        getWithPgClientFromPgService(service),
      );
      return TestDb.of({
        db,
        session: (pgSettings, callback) =>
          Effect.tryPromise({
            try: () => withPgClient(pgSettings, callback),
            catch: (cause) => new SessionFailure({ cause }),
          }),
      });
    }),
  );
}

const sql = (text: string, values?: unknown[]) => ({ text, values });

// One PGlite for the suite; every test works on its own table.
layer(TestDb.layer)("pgliteAdapter", (it) => {
  describe("query", () => {
    it.effect("returns object rows and a row count for selects and inserts", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const result = yield* session(null, async (client) => {
          await client.query(sql("create table q_rows (n int)"));
          const inserted = await client.query(sql("insert into q_rows values (1), (2), (3)"));
          const selected = await client.query<{ n: number }>(sql("select n from q_rows order by n"));
          return { inserted, selected };
        });
        assert.strictEqual(result.inserted.rowCount, 3);
        assert.strictEqual(result.selected.rowCount, 3);
        assert.deepStrictEqual(result.selected.rows, [{ n: 1 }, { n: 2 }, { n: 3 }]);
      }),
    );

    it.effect("returns array rows in arrayMode", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const result = yield* session(null, (client) =>
          client.query({ text: "select 1 as a, 'x' as b", arrayMode: true }),
        );
        assert.deepStrictEqual(result.rows, [[1, "x"]]);
      }),
    );

    it.effect("passes RAISE NOTICE through as a notice", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const result = yield* session(null, (client) =>
          client.query(sql("do $$ begin raise notice 'hello'; end $$")),
        );
        assert.deepStrictEqual(
          result.notices?.map((n) => [n.severity, n.message]),
          [["NOTICE", "hello"]],
        );
      }),
    );
  });

  describe("errors", () => {
    it.effect("rejects with the original Postgres error, not a wrapper", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const failure = yield* Effect.flip(session(null, (client) => client.query(sql("select * from no_such_table"))));
        assert.isFalse(failure.cause instanceof PgliteError);
        const code = Predicate.hasProperty(failure.cause, "code") ? failure.cause.code : undefined;
        assert.deepStrictEqual(code, "42P01");
      }),
    );

    it.effect("rejects with the value a callback throws", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const boom = new Error("boom");
        const failure = yield* Effect.flip(
          session(null, async () => {
            throw boom;
          }),
        );
        assert.strictEqual(failure.cause, boom);
      }),
    );
  });

  describe("pgSettings", () => {
    it.effect("applies settings inside the session and resets them afterwards", () =>
      Effect.gen(function* () {
        const { db, session } = yield* TestDb;
        const inside = yield* session({ "app.user": "alice" }, (client) =>
          client.query<{ v: string }>(sql("select current_setting('app.user') as v")),
        );
        assert.deepStrictEqual(inside.rows, [{ v: "alice" }]);
        const outside = yield* Effect.promise(() => db.query<{ v: string | null }>("select current_setting('app.user', true) as v"));
        assert.notStrictEqual(outside.rows[0]?.v, "alice");
      }),
    );

    it.effect("keeps concurrent sessions' settings apart", () =>
      Effect.gen(function* () {
        const { session } = yield* TestDb;
        const users = Array.from({ length: 12 }, (_, i) => `user${i}`);
        const seen = yield* Effect.forEach(
          users,
          (user) =>
            session({ "app.user": user }, async (client) => {
              await client.query(sql("select pg_sleep(0.005)"));
              const { rows } = await client.query<{ v: string }>(sql("select current_setting('app.user') as v"));
              return rows[0]?.v;
            }),
          { concurrency: "unbounded" },
        );
        assert.deepStrictEqual(seen, users);
      }),
    );
  });

  describe("withTransaction", () => {
    it.effect("keeps a successful nested transaction and rolls back a failed one", () =>
      Effect.gen(function* () {
        const { db, session } = yield* TestDb;
        yield* session(null, async (client) => {
          await client.query(sql("create table tx_demo (n int)"));
          await client.withTransaction((tx) => tx.query(sql("insert into tx_demo values (1)")));
          await client
            .withTransaction(async (tx) => {
              await tx.query(sql("insert into tx_demo values (2)"));
              throw new Error("abort");
            })
            .catch(() => undefined);
          await client.withTransaction(async (outer) => {
            await outer.query(sql("insert into tx_demo values (3)"));
            await outer
              .withTransaction(async (inner) => {
                await inner.query(sql("insert into tx_demo values (4)"));
                throw new Error("abort inner");
              })
              .catch(() => undefined);
          });
        });
        const { rows } = yield* Effect.promise(() => db.query<{ n: number }>("select n from tx_demo order by n"));
        assert.deepStrictEqual(rows, [{ n: 1 }, { n: 3 }]);
      }),
    );

    it.effect("rolls back the whole session when the callback fails", () =>
      Effect.gen(function* () {
        const { db, session } = yield* TestDb;
        yield* Effect.promise(() => db.exec("create table s_rollback (n int)"));
        yield* Effect.flip(
          session(null, async (client) => {
            await client.query(sql("insert into s_rollback values (1)"));
            throw new Error("abort session");
          }),
        );
        const { rows } = yield* Effect.promise(() => db.query<{ n: number }>("select n from s_rollback"));
        assert.deepStrictEqual(rows, []);
      }),
    );
  });

  describe("isolation", () => {
    // PGlite has one connection. A statement issued elsewhere (SQL editor, schema rebuild)
    // while a session is open must wait for it rather than run inside the session's transaction.
    it.effect("keeps statements from outside the session out of its transaction", () =>
      Effect.gen(function* () {
        const { db, session } = yield* TestDb;
        yield* Effect.promise(() => db.exec("create table iso_demo (n int)"));
        const inserted = Promise.withResolvers<void>();
        const finish = Promise.withResolvers<void>();
        const failingSession = yield* Effect.forkChild(
          Effect.flip(
            session(null, async (client) => {
              await client.query(sql("insert into iso_demo values (1)"));
              inserted.resolve();
              await finish.promise;
              throw new Error("abort");
            }),
          ),
        );
        yield* Effect.promise(() => inserted.promise);
        // Issued while the session holds its uncommitted insert; without PGlite's lock it would see the row.
        const outsideCount = db.query<{ n: number }>("select count(*)::int as n from iso_demo");
        finish.resolve();
        yield* Fiber.join(failingSession);
        const counted = yield* Effect.promise(() => outsideCount);
        assert.strictEqual(counted.rows[0]?.n, 0);
      }),
    );
  });
});
