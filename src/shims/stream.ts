// Minimal stream shim for the `pg` package.
// pg extends Stream at module level. PGlite uses stream/promises via a
// different import path that Vite handles separately.
import { EventEmitter } from "events";

class Stream extends EventEmitter {
  pipe<T extends NodeJS.WritableStream>(destination: T): T {
    return destination;
  }
}

// Re-export as both default and named to satisfy different import styles
export { Stream };
export default Stream;

// Also export Duplex/Transform/etc stubs in case anything references them
export class Readable extends Stream {}
export class Writable extends Stream {}
export class Duplex extends Stream {}
export class Transform extends Stream {}
export class PassThrough extends Stream {}
