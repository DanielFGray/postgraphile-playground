/**
 * Graphile-migrate template variable support.
 *
 * Template vars use the syntax `:UPPERCASE_NAME` (e.g. `:DATABASE_VISITOR`).
 * Pattern: colon followed by capital letter, then capitals/digits/underscores.
 */

const PLACEHOLDER_RE = /:[A-Z][A-Z0-9_]+/g;
const STORAGE_KEY = "postgraphile-playground:placeholders";

/** Extract unique placeholder names from SQL (including the leading colon). */
export function extractPlaceholders(sql: string): string[] {
  const matches = sql.match(PLACEHOLDER_RE);
  if (!matches) return [];
  return [...new Set(matches)];
}

/** Replace all placeholders in SQL with their values. */
export function substitutePlaceholders(
  sql: string,
  vars: Record<string, string>,
): string {
  return sql.replace(PLACEHOLDER_RE, (match) => vars[match] ?? match);
}

/** Load saved placeholder values from localStorage. */
export function loadSavedPlaceholders(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Save placeholder values to localStorage. */
export function savePlaceholders(vars: Record<string, string>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vars));
}
