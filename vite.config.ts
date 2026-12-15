import { defineConfig } from "vite";
import { fileURLToPath } from "url";

const shim = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  server: {
    host: "0.0.0.0",
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
    proxy: {
      // Proxy GitHub OAuth endpoints (github.com doesn't support CORS)
      "/api/github": {
        target: "https://github.com",
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api\/github/, ""),
      },
    },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.GRAPHILE_ENV": JSON.stringify("production"),
    "process.env": JSON.stringify({}),
  },
  resolve: {
    alias: [
      // Polyfills still needed by grafast/postgraphile internals
      { find: /^util$/, replacement: shim("./node_modules/util/util.js") },
      { find: /^crypto$/, replacement: shim("./src/shims/crypto.ts") },
      // jsonwebtoken -> jws subclasses Node's Stream at import time.
      { find: /^stream$/, replacement: shim("./src/shims/stream.cjs") },
      {
        find: /^events$/,
        replacement: shim("./node_modules/events/events.js"),
      },
    ],
  },
  optimizeDeps: {
    include: [
      "@electric-sql/pglite",
      "graphql",
      "graphql-language-service",
      // CommonJS; imported by monaco-graphql's worker, which Vite does not pre-bundle on its own.
      "picomatch-browser",
      "grafast",
      "grafast/mermaid",
      // "@dataplan/pg",
      "pg-sql2",
      "postgraphile",
      "postgraphile/presets/amber",
      "postgraphile/utils",
      "postgraphile/grafast",
      "graphiql",
      "@graphiql/plugin-doc-explorer",
      "@graphiql/plugin-explorer",
      "@graphiql/plugin-history",
      "@graphiql/react",
      "@graphiql/toolkit",
      "mermaid",
      "react",
      "react-dom/client",
      "react-error-boundary",
      "prettier/standalone",
      "prettier/plugins/estree",
      "prettier/plugins/babel",
      "prettier/plugins/graphql",
    ],
  },
});
