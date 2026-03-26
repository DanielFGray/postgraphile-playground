/**
 * GitHub OAuth Device Flow + Gist API client.
 *
 * OAuth endpoints are proxied through /api/github/* (Vite proxy in dev,
 * Bun server in production) because github.com doesn't support CORS.
 * Gist API calls go directly to api.github.com (CORS-friendly).
 */

const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID ?? "";

// ── OAuth Device Flow ─────────────────────────────────────────────

export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
}

export async function requestDeviceCode(): Promise<DeviceCodeResponse> {
  const res = await fetch("/api/github/login/device/code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: GITHUB_CLIENT_ID,
      scope: "gist",
    }),
  });
  if (!res.ok) throw new Error(`Device code request failed: ${res.status}`);
  return res.json();
}

export async function pollForToken(
  deviceCode: string,
  interval: number,
  signal?: AbortSignal,
): Promise<TokenResponse> {
  const poll = async (): Promise<TokenResponse> => {
    const res = await fetch("/api/github/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        device_code: deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      }),
    });
    if (!res.ok) throw new Error(`Token poll failed: ${res.status}`);
    const body = await res.json();

    if (body.access_token) return body as TokenResponse;

    if (body.error === "authorization_pending") {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, interval * 1000);
        signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
      return poll();
    }

    if (body.error === "slow_down") {
      await new Promise((resolve) =>
        setTimeout(resolve, (interval + 5) * 1000),
      );
      return poll();
    }

    throw new Error(body.error_description ?? body.error ?? "Unknown error");
  };

  return poll();
}

// ── Gist API (direct to api.github.com — CORS-friendly) ──────────

export interface GistFile {
  filename: string;
  content: string;
}

export interface Gist {
  id: string;
  html_url: string;
  description: string;
  files: Record<string, { filename: string; content: string }>;
  owner?: { login: string; avatar_url: string };
}

export async function getGist(gistId: string): Promise<Gist> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`Failed to fetch gist: ${res.status}`);
  return res.json();
}

export async function createGist(
  token: string,
  description: string,
  files: Record<string, { content: string }>,
  isPublic = true,
): Promise<Gist> {
  const res = await fetch("https://api.github.com/gists", {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ description, public: isPublic, files }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to create gist (${res.status}): ${body}`);
  }
  return res.json();
}

export async function updateGist(
  token: string,
  gistId: string,
  description: string,
  files: Record<string, { content: string }>,
): Promise<Gist> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: "PATCH",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ description, files }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to update gist (${res.status}): ${body}`);
  }
  return res.json();
}

// ── GitHub User ───────────────────────────────────────────────────

export interface GitHubUser {
  login: string;
  avatar_url: string;
}

export async function getUser(token: string): Promise<GitHubUser> {
  const res = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`Failed to fetch user: ${res.status}`);
  return res.json();
}

// ── Helpers ───────────────────────────────────────────────────────

/** Extract gist ID from URL or raw ID */
export function parseGistId(input: string): string | null {
  const trimmed = input.trim();
  // Full URL: https://gist.github.com/user/abc123 or https://gist.github.com/abc123
  const urlMatch = trimmed.match(
    /gist\.github\.com\/(?:[^/]+\/)?([a-f0-9]+)/i,
  );
  if (urlMatch?.[1]) return urlMatch[1];
  // Raw hex ID
  if (/^[a-f0-9]+$/i.test(trimmed)) return trimmed;
  return null;
}

/** Pack current editor state into gist file map */
export function packGist(
  migration: string,
  preset: string,
  query: string,
): Record<string, { content: string }> {
  const files: Record<string, { content: string }> = {};
  if (migration) files["migration.sql"] = { content: migration };
  if (preset) files["preset.ts"] = { content: preset };
  if (query) files["query.graphql"] = { content: query };
  return files;
}

/** Unpack gist files into editor values */
export function unpackGist(gist: Gist): {
  migration?: string;
  preset?: string;
  query?: string;
} {
  const result: { migration?: string; preset?: string; query?: string } = {};
  for (const file of Object.values(gist.files)) {
    if (file.filename === "migration.sql") result.migration = file.content;
    else if (file.filename === "preset.ts") result.preset = file.content;
    else if (file.filename === "query.graphql") result.query = file.content;
  }
  return result;
}
