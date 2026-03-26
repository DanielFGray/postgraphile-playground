// Minimal browser shim for Node.js "crypto" module.
// grafast uses crypto.createHash("sha1") with a try/catch fallback.
// Use the Web Crypto API where possible, fall back to identity.

function createHash(_algorithm: string) {
  let data = "";
  return {
    update(str: string) {
      data += str;
      return this;
    },
    digest(_encoding: string) {
      // Simple non-cryptographic hash for query caching — just needs to be deterministic
      let hash = 0;
      for (let i = 0; i < data.length; i++) {
        const chr = data.charCodeAt(i);
        hash = ((hash << 5) - hash + chr) | 0;
      }
      return hash.toString(36);
    },
  };
}

export { createHash };
export default { createHash };
