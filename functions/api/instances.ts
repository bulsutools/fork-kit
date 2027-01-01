import { json, loadInstances, preflight, type Env } from "../_lib/wiki";

const FILTERS = ["campus", "tool", "status"] as const;

// GET /api/instances — campus instances registry, optionally filtered with
// case-insensitive exact-match query params: campus, tool, status.
export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const url = new URL(context.request.url);
  const instances = await loadInstances(context.env, url);

  const active = FILTERS.map((key) => [key, url.searchParams.get(key)] as const).filter(
    (entry): entry is readonly [typeof FILTERS[number], string] =>
      Boolean(entry[1]?.trim()),
  );

  const filtered = instances.filter((instance) =>
    active.every(
      ([key, value]) => instance[key].toLowerCase() === value.trim().toLowerCase(),
    ),
  );

  return json({ instances: filtered });
}

export function onRequestOptions(): Response {
  return preflight();
}
