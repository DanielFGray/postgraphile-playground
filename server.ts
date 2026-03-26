/**
 * Production server: serves the Vite build + proxies GitHub OAuth endpoints.
 *
 * Usage:
 *   bun run build && VITE_GITHUB_CLIENT_ID=xxx bun server.ts
 */

const PORT = Number(process.env.PORT ?? 3000);

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // ── GitHub OAuth proxy ───────────────────────────────────────
    if (url.pathname.startsWith("/api/github/")) {
      const githubPath = url.pathname.replace(/^\/api\/github/, "");
      const githubUrl = `https://github.com${githubPath}`;

      const proxyRes = await fetch(githubUrl, {
        method: req.method,
        headers: {
          "Content-Type": req.headers.get("Content-Type") ?? "application/json",
          Accept: req.headers.get("Accept") ?? "application/json",
        },
        body: req.method !== "GET" ? await req.text() : undefined,
      });

      return new Response(proxyRes.body, {
        status: proxyRes.status,
        headers: {
          "Content-Type": proxyRes.headers.get("Content-Type") ?? "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    // ── CORS preflight for /api/* ────────────────────────────────
    if (req.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Accept",
        },
      });
    }

    // ── Static files from dist/ ──────────────────────────────────
    let filePath = `dist${url.pathname}`;
    if (url.pathname === "/" || !url.pathname.includes(".")) {
      filePath = "dist/index.html";
    }

    const file = Bun.file(filePath);
    if (await file.exists()) {
      const headers: Record<string, string> = {};
      // Required for PGlite WASM (SharedArrayBuffer)
      if (filePath === "dist/index.html") {
        headers["Cross-Origin-Opener-Policy"] = "same-origin";
        headers["Cross-Origin-Embedder-Policy"] = "require-corp";
      }
      return new Response(file, { headers });
    }

    // SPA fallback
    return new Response(Bun.file("dist/index.html"), {
      headers: {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
    });
  },
});

console.log(`Server running on http://localhost:${PORT}`);
