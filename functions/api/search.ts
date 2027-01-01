import {
  json,
  jsonError,
  loadGuides,
  preflight,
  searchGuides,
  type Env,
} from "../_lib/wiki";

// GET /api/search?q=... — keyword search over the wiki corpus.
export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const url = new URL(context.request.url);
  const query = (url.searchParams.get("q") ?? "").trim();
  if (!query) {
    return jsonError(400, "Missing required query parameter: q");
  }

  const guides = await loadGuides(context.env, url);
  return json({ query, results: searchGuides(guides, query) });
}

export function onRequestOptions(): Response {
  return preflight();
}
