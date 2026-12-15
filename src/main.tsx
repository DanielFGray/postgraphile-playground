import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// Monaco worker setup - inline instead of @graphiql/react/setup-workers/vite
// which uses ?worker imports incompatible with Vite 8/rolldown.
// The paths are relative to this file: a bare package path would resolve under src/.
globalThis.MonacoEnvironment = {
  getWorker(_workerId: string, label: string) {
    switch (label) {
      case "json":
        return new Worker(
          new URL("../node_modules/monaco-editor/esm/vs/language/json/json.worker.js", import.meta.url),
          { type: "module" },
        );
      case "typescript":
      case "javascript":
        return new Worker(
          new URL("../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js", import.meta.url),
          { type: "module" },
        );
      case "graphql":
        return new Worker(
          new URL("../node_modules/monaco-graphql/esm/graphql.worker.js", import.meta.url),
          { type: "module" },
        );
    }
    return new Worker(
      new URL("../node_modules/monaco-editor/esm/vs/editor/editor.worker.js", import.meta.url),
      { type: "module" },
    );
  },
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
