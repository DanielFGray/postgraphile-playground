declare var MonacoEnvironment: {
  getWorker(workerId: string, label: string): Worker;
} | undefined;

declare namespace Grafast {
  interface RequestContext {
    pgSettings: Record<string, string>;
    withPgClient: import("@dataplan/pg").WithPgClient;
  }
}
