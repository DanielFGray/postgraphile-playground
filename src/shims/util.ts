// Minimal browser shim for Node.js "util" module.
// grafast uses util.inspect with a try/catch fallback — this provides just enough.

function inspect(obj: unknown, _opts?: unknown): string {
  try {
    return JSON.stringify(obj, null, 2) ?? String(obj);
  } catch {
    return String(obj);
  }
}

inspect.custom = Symbol.for("nodejs.util.inspect.custom");

export { inspect };
export default { inspect };
