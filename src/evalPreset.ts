/**
 * Evaluates user-written PostGraphile plugin code in the browser.
 *
 * The user writes JS that uses `import … from "…"` syntax.
 * We transform the imports to use a module shim, then evaluate with `new Function`.
 * The code should `export default` a preset or an array of plugins.
 */

import * as postgraphile from "postgraphile";
import * as postgraphileUtils from "postgraphile/utils";
import * as grafast from "grafast";
import * as graphql from "graphql";

const moduleMap: Record<string, unknown> = {
  postgraphile,
  "postgraphile/utils": postgraphileUtils,
  grafast,
  graphql,
};

interface EvalResult {
  preset?: any;
  error?: string;
}

/**
 * Transform ES module syntax into executable function body:
 * - `import { X, Y } from "mod"` → `const { X, Y } = __require("mod")`
 * - `import X from "mod"` → `const X = __require("mod").default ?? __require("mod")`
 * - `import * as X from "mod"` → `const X = __require("mod")`
 * - `export default X` → `__export = X`
 */
function transformImports(code: string): string {
  let result = code;

  // Named imports: import { A, B } from "mod"
  result = result.replace(
    /import\s+\{([^}]+)\}\s+from\s+["']([^"']+)["'];?/g,
    (_match, names: string, mod: string) =>
      `const {${names}} = __require("${mod}");`,
  );

  // Default imports: import X from "mod"
  result = result.replace(
    /import\s+(\w+)\s+from\s+["']([^"']+)["'];?/g,
    (_match, name: string, mod: string) =>
      `const ${name} = (__require("${mod}").default ?? __require("${mod}"));`,
  );

  // Namespace imports: import * as X from "mod"
  result = result.replace(
    /import\s+\*\s+as\s+(\w+)\s+from\s+["']([^"']+)["'];?/g,
    (_match, name: string, mod: string) =>
      `const ${name} = __require("${mod}");`,
  );

  // export default ...
  result = result.replace(/export\s+default\s+/g, "__export = ");

  return result;
}

export async function evalPreset(code: string): Promise<EvalResult> {
  const __require = (mod: string) => {
    const m = moduleMap[mod];
    if (!m) {
      throw new Error(
        `Module "${mod}" is not available. Available modules: ${Object.keys(moduleMap).join(", ")}`,
      );
    }
    return m;
  };

  const transformed = transformImports(code);
  const wrappedCode = `
    "use strict";
    let __export = undefined;
    ${transformed}
    return __export;
  `;

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function("__require", wrappedCode);
    const result = fn(__require);

    if (result == null) {
      return { error: "No default export found. Use `export default { ... }` to export your preset." };
    }

    // Normalise: if the user exported an array, treat as plugins list
    if (Array.isArray(result)) {
      return { preset: { plugins: result } };
    }

    // If it has plugins or extends or schema, treat as a preset
    if (
      typeof result === "object" &&
      (result.plugins || result.extends || result.schema || result.grafast)
    ) {
      return { preset: result };
    }

    // If it looks like a single plugin (has a name and gather or schema), wrap it
    if (typeof result === "object" && (result.name || result.version)) {
      return { preset: { plugins: [result] } };
    }

    return { preset: result };
  } catch (e: any) {
    return { error: e.message };
  }
}
