/**
 * @dataplan/pg adaptor for PGlite.
 *
 * `makePgService` returns a PgService whose `withPgClient` runs every Graphile
 * session inside `PGlite.transaction()`. PGlite has one connection that the
 * rest of the app (SQL editor, schema rebuilds) also uses; the transaction
 * holds PGlite's own lock, so no foreign statement lands inside a session.
 *
 * Session logic is Effect code (`PgliteDatabase`). Graphile's contracts are
 * Promise-based, so the Promise bridge sits at the bottom of this file.
 *
 * @entrypoint This module hosts Graphile's Promise callbacks. Effects run here
 * only with the context captured from the enclosing Effect, or on the runtime
 * that `makePgService` builds.
 */

import type { PgClient, PgClientQuery, PgClientResult, MakePgServiceOptions, PgAdaptor, WithPgClient } from "@dataplan/pg";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { Context, Effect, Exit, Layer, ManagedRuntime, Option, Schema, Semaphore } from "effect";

const ADAPTOR = "graphile-lite/pglite";

declare global {
  namespace GraphileConfig {
    interface PgAdaptors {
      [ADAPTOR]: {
        adaptorSettings: PgliteAdaptorSettings;
        makePgServiceOptions: PgliteMakePgServiceOptions;
        client: PgliteClient;
      };
    }
  }
  namespace Grafast {
    interface Context {
      pgSettings: Record<string, string | undefined> | null;
      withPgClient: WithPgClient<PgliteClient>;
    }
  }
}

/** The client Graphile receives inside `withPgClient`; `rawClient` is the open PGlite transaction. */
export interface PgliteClient extends PgClient {
  readonly rawClient: Transaction;
}

export interface PgliteAdaptorSettings {
  readonly runtime: PgliteRuntime;
}

export interface PgliteMakePgServiceOptions
  extends Pick<MakePgServiceOptions, "name" | "schemas" | "pgSettings" | "pgSettingsForIntrospection"> {
  readonly pglite: PGlite;
}

export type PgliteRuntime = ManagedRuntime.ManagedRuntime<PgliteDatabase, never>;

/**
 * Wraps whatever PGlite or a Graphile callback threw. `cause` keeps the
 * original value: Graphile reads fields such as `code` off Postgres errors, so
 * the bridge rejects with `cause`, never with this wrapper.
 */
export class PgliteError extends Schema.TaggedError<PgliteError>()("PgliteError", {
  cause: Schema.Defect(),
}) {}

const decodeSeverity = Schema.decodeUnknownOption(Schema.Literals(["DEBUG", "LOG", "INFO", "NOTICE", "WARNING"]));

type PgSettings = Record<string, string | undefined> | null;
type PgNotices = NonNullable<PgClientResult<never>["notices"]>;

export class PgliteDatabase extends Context.Service<PgliteDatabase>()("graphile-lite/pgliteAdapter/PgliteDatabase", {
  make: (db: PGlite) =>
    Effect.sync(() => {
      /**
       * One client per transaction level. Postgres runs one statement at a time per
       * connection, so the semaphore queues the client's queries; `withTransaction`
       * holds it for the whole savepoint, so outer queries wait for it to finish.
       */
      const makeClient = Effect.fnUntraced(function* (tx: Transaction, level: number): Effect.fn.Return<PgliteClient> {
        const lock = yield* Semaphore.make(1);
        const run = Effect.runPromiseWith(yield* Effect.context<never>());

        const client: PgliteClient = {
          rawClient: tx,
          query: <TData>(opts: PgClientQuery) =>
            run(lock.withPermits(1)(runQuery<TData>(tx, opts)).pipe(failWithOriginalError)),
          withTransaction: <T>(callback: (client: PgliteClient) => Promise<T>) =>
            run(
              lock
                .withPermits(1)(
                  Effect.gen(function* () {
                    const savepoint = `graphile_tx${level}`;
                    yield* execute(tx, `savepoint ${savepoint}`);
                    const inner = yield* makeClient(tx, level + 1);
                    return yield* Effect.tryPromise({
                      try: () => callback(inner),
                      catch: (cause) => new PgliteError({ cause }),
                    }).pipe(
                      Effect.onExit((exit) =>
                        Exit.isSuccess(exit)
                          ? execute(tx, `release savepoint ${savepoint}`)
                          : execute(tx, `rollback to savepoint ${savepoint}`).pipe(
                              Effect.andThen(execute(tx, `release savepoint ${savepoint}`)),
                            ),
                      ),
                    );
                  }),
                )
                .pipe(failWithOriginalError),
            ),
        };
        return client;
      });

      const withPgClient = Effect.fnUntraced(function* <T>(
        pgSettings: PgSettings,
        callback: (client: PgliteClient) => T | PromiseLike<T>,
      ) {
        const run = Effect.runPromiseWith(yield* Effect.context<never>());
        return yield* Effect.tryPromise({
          try: (signal) =>
            db.transaction((tx) =>
              run(
                Effect.gen(function* () {
                  yield* applyPgSettings(tx, pgSettings);
                  const client = yield* makeClient(tx, 0);
                  return yield* Effect.tryPromise({
                    try: () => Promise.resolve(callback(client)),
                    catch: (cause) => new PgliteError({ cause }),
                  });
                }).pipe(failWithOriginalError),
                { signal },
              ),
            ),
          catch: (cause) => new PgliteError({ cause }),
        });
      });
      return { withPgClient };
    }),
}) {
  /** Parameterised by the PGlite instance, so it is a `layer<Variant>`, not a plain `layer`. */
  static readonly layerFrom = (db: PGlite) => Layer.effect(this, this.make(db));
}

const runQuery = <TData>(tx: Transaction, { text, values, arrayMode }: PgClientQuery) =>
  Effect.suspend(() => {
    const notices: PgNotices[number][] = [];
    return Effect.tryPromise({
      try: () =>
        tx.query<TData>(text, values, {
          rowMode: arrayMode ? "array" : "object",
          onNotice: (n) =>
            notices.push({
              severity: Option.getOrElse(decodeSeverity(n.severity), () => "NOTICE" as const),
              message: n.message ?? "",
              code: n.code,
              detail: n.detail,
              hint: n.hint,
              position: n.position === undefined ? undefined : parseInt(n.position, 10),
              internalPosition: n.internalPosition === undefined ? undefined : parseInt(n.internalPosition, 10),
              internalQuery: n.internalQuery,
              where: n.where,
              schema: n.schema,
              table: n.table,
              column: n.column,
              dataType: n.dataType,
              constraint: n.constraint,
              file: n.file,
              line: n.line === undefined ? undefined : parseInt(n.line, 10),
              routine: n.routine,
            }),
        }),
      catch: (cause) => new PgliteError({ cause }),
    }).pipe(
      Effect.map(({ rows, affectedRows }): PgClientResult<TData> => ({
        rows,
        // PGlite reports `affectedRows: 0` for SELECT, where `pg` reports the rows returned.
        rowCount: rows.length || (affectedRows ?? 0),
        notices,
      })),
    );
  });

const execute = (tx: Transaction, text: string) => runQuery<never>(tx, { text });

/** Same SQL as the `pg` adaptor; `is_local = true` scopes the settings to this transaction. */
const applyPgSettings = (tx: Transaction, pgSettings: PgSettings) => {
  const entries = Object.entries(pgSettings ?? {}).flatMap(([key, value]) => (value == null ? [] : [[key, `${value}`]]));
  return entries.length === 0
    ? Effect.void
    : runQuery<never>(tx, {
        text: "select set_config(key, value, true) from unnest($1::text[], $2::text[]) as settings(key, value)",
        values: [entries.map(([key]) => key), entries.map(([, value]) => value)],
      }).pipe(Effect.asVoid);
};

/** Turns a typed `PgliteError` into a defect carrying the original thrown value, so a Promise run rejects with it. */
const failWithOriginalError = <A, R>(effect: Effect.Effect<A, PgliteError, R>) =>
  effect.pipe(Effect.catchTag("PgliteError", (error) => Effect.die(error.cause)));

// ---------------------------------------------------------------------------
// Promise bridge: the contracts Graphile calls into.
// ---------------------------------------------------------------------------

const makeWithPgClient = (runtime: PgliteRuntime): WithPgClient<PgliteClient> => (pgSettings, callback) =>
  runtime.runPromise(
    Effect.gen(function* () {
      const database = yield* PgliteDatabase;
      return yield* database.withPgClient(pgSettings, callback);
    }).pipe(failWithOriginalError),
  );

export const adaptor = {
  createWithPgClient: ({ runtime }: PgliteAdaptorSettings) => makeWithPgClient(runtime),
  makePgService,
} satisfies PgAdaptor<typeof ADAPTOR>;

/** `release` is always present here, unlike on Graphile's `PgServiceConfiguration`. */
export function makePgService({
  pglite,
  name = "main",
  schemas,
  pgSettings,
  pgSettingsForIntrospection,
}: PgliteMakePgServiceOptions): Omit<GraphileConfig.PgServiceConfiguration<typeof ADAPTOR>, "release"> & {
  readonly release: () => Promise<void>;
} {
  const runtime = ManagedRuntime.make(PgliteDatabase.layerFrom(pglite));
  return {
    name,
    schemas: Array.isArray(schemas) ? schemas : [schemas ?? "public"],
    adaptor,
    adaptorSettings: { runtime },
    withPgClientKey: "withPgClient",
    pgSettingsKey: "pgSettings",
    pgSettings,
    pgSettingsForIntrospection,
    release: () => runtime.dispose(),
  };
}
