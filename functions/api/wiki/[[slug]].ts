import {
  json,
  jsonError,
  loadGuides,
  preflight,
  summarizeGuide,
  type Env,
} from "../../_lib/wiki";

// GET /api/wiki — list every wiki page (metadata only).
// GET /api/wiki/:slug — full wiki page (metadata + markdown). Slugs are
// path-style and may contain slashes, e.g. /api/wiki/guides/room-tba.
export async function onRequestGet(context: {
  request: Request;
  env: Env;
  params: { slug?: string | string[] };
}): Promise<Response> {
  const raw = context.params.slug ?? [];
  const segments = (Array.isArray(raw) ? raw : [raw]).filter(Boolean);
  const slug = segments.join("/").replace(/^\/+|\/+$/g, "");
  const guides = await loadGuides(context.env, new URL(context.request.url));

  if (!slug) {
    return json({ docs: guides.map(summarizeGuide) });
  }

  const guide = guides.find((g) => g.slug === slug);
  if (!guide) {
    return jsonError(
      404,
      `Doc '${slug}' not found. GET /api/wiki lists available slugs.`,
    );
  }
  return json(guide);
}

export function onRequestOptions(): Response {
  return preflight();
}
