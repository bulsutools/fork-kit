// Shared data access + response helpers for the fork-kit Cloudflare Pages
// Functions (REST API under /api and the MCP server at /mcp). All data is read
// from build-time generated static assets via the Pages ASSETS binding, so
// there are zero runtime dependencies.

export interface Guide {
  slug: string;
  title: string;
  description: string;
  path: string;
  markdown: string;
}

export interface GuideSummary {
  slug: string;
  title: string;
  description: string;
  path: string;
}

export interface Instance {
  campus: string;
  tool: string;
  domain: string;
  repo: string;
  maintainer: string;
  maintainerUrl: string;
  status: string;
}

export interface Env {
  ASSETS: { fetch: typeof fetch };
}

const CORS_HEADERS = { "access-control-allow-origin": "*" };

let guidesPromise: Promise<Guide[]> | null = null;
let instancesPromise: Promise<Instance[]> | null = null;

export function loadGuides(env: Env, requestUrl: URL): Promise<Guide[]> {
  guidesPromise ??= (async () => {
    const res = await env.ASSETS.fetch(new URL("/mcp/resources.json", requestUrl));
    if (!res.ok) throw new Error(`resources.json fetch failed: ${res.status}`);
    const data = (await res.json()) as { guides: Guide[] };
    return data.guides;
  })().catch((err) => {
    guidesPromise = null;
    throw err;
  });
  return guidesPromise;
}

export function loadInstances(env: Env, requestUrl: URL): Promise<Instance[]> {
  instancesPromise ??= (async () => {
    const res = await env.ASSETS.fetch(new URL("/api/instances.json", requestUrl));
    if (!res.ok) throw new Error(`instances.json fetch failed: ${res.status}`);
    const data = (await res.json()) as { instances: Instance[] };
    return data.instances;
  })().catch((err) => {
    instancesPromise = null;
    throw err;
  });
  return instancesPromise;
}

export function summarizeGuide({ slug, title, description, path }: Guide): GuideSummary {
  return { slug, title, description, path };
}

export function searchGuides(guides: Guide[], rawQuery: string): GuideSummary[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  const terms = query.split(/\s+/).filter(Boolean);
  return guides
    .map((g) => {
      const haystack = `${g.title}\n${g.description}\n${g.markdown}`.toLowerCase();
      const score = terms.reduce((n, t) => n + (haystack.includes(t) ? 1 : 0), 0);
      return { g, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ g }) => summarizeGuide(g));
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("access-control-allow-origin", "*");
  return new Response(JSON.stringify(data, null, 2) + "\n", { ...init, headers });
}

export function jsonError(status: number, message: string): Response {
  return json({ error: message }, { status });
}

export function preflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    },
  });
}
