import type { APIRoute } from "astro";

const guideSummarySchema = {
  type: "object",
  required: ["slug", "title", "description", "path"],
  properties: {
    slug: { type: "string", example: "projects/room-tba" },
    title: { type: "string", example: "Fork Room TBA" },
    description: { type: "string", example: "Stand up Room TBA for your campus." },
    path: { type: "string", example: "/projects/room-tba/" },
  },
} as const;

const guideSchema = {
  type: "object",
  required: ["slug", "title", "description", "path", "markdown"],
  properties: {
    ...guideSummarySchema.properties,
    markdown: { type: "string", description: "Full markdown source of the page." },
  },
} as const;

const instanceSchema = {
  type: "object",
  required: ["campus", "tool", "domain", "repo", "maintainer", "maintainerUrl", "status"],
  properties: {
    campus: { type: "string", example: "BulSU (Malolos)" },
    tool: { type: "string", example: "Room TBA" },
    domain: { type: "string", example: "room-tba.bulsu.tools" },
    repo: { type: "string", example: "bulsutools/room-tba" },
    maintainer: { type: "string", example: "John Carlo Santos" },
    maintainerUrl: { type: "string", format: "uri", example: "https://github.com/kuyacarlo" },
    status: { type: "string", example: "live" },
  },
} as const;

const errorSchema = {
  type: "object",
  required: ["error"],
  properties: { error: { type: "string" } },
} as const;

const spec = {
  openapi: "3.1.0",
  info: {
    title: "Campus Tools API",
    version: "1.0.0",
    description:
      "Read-only JSON API for the Campus Tools fork wiki: guides, keyword search, and the campus instances registry. The same wiki corpus is also available over MCP at `/mcp`.",
  },
  servers: [{ url: "https://fork.bulsu.tools", description: "Production" }],
  tags: [
    { name: "Wiki", description: "Fork wiki pages" },
    { name: "Search", description: "Keyword search over the wiki corpus" },
    { name: "Instances", description: "Campus deployments registry" },
  ],
  paths: {
    "/api/wiki": {
      get: {
        operationId: "listWikiPages",
        tags: ["Wiki"],
        summary: "List wiki pages",
        description: "Returns metadata for every wiki page (no markdown body).",
        responses: {
          "200": {
            description: "All wiki pages.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["docs"],
                  properties: { docs: { type: "array", items: guideSummarySchema } },
                },
              },
            },
          },
        },
      },
    },
    "/api/wiki/{slug}": {
      get: {
        operationId: "getWikiPage",
        tags: ["Wiki"],
        summary: "Get one wiki page",
        description:
          "Returns one page including its full markdown source. Slugs are path-style and may contain slashes (e.g. `projects/room-tba`).",
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            allowReserved: true,
            description: "Doc slug, e.g. `projects/room-tba` or `keep-in-sync`.",
            schema: { type: "string" },
            example: "projects/room-tba",
          },
        ],
        responses: {
          "200": {
            description: "The wiki page.",
            content: { "application/json": { schema: guideSchema } },
          },
          "404": {
            description: "No page with that slug.",
            content: { "application/json": { schema: errorSchema } },
          },
        },
      },
    },
    "/api/search": {
      get: {
        operationId: "searchDocs",
        tags: ["Search"],
        summary: "Search the wiki",
        description:
          "Keyword search over page titles, descriptions, and markdown. Returns up to 10 matching pages, best matches first.",
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            description: "Search terms, e.g. `fork website`.",
            schema: { type: "string" },
            example: "fork website",
          },
        ],
        responses: {
          "200": {
            description: "Matching pages.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["query", "results"],
                  properties: {
                    query: { type: "string" },
                    results: { type: "array", items: guideSummarySchema },
                  },
                },
              },
            },
          },
          "400": {
            description: "Missing or empty `q` parameter.",
            content: { "application/json": { schema: errorSchema } },
          },
        },
      },
    },
    "/api/instances": {
      get: {
        operationId: "listInstances",
        tags: ["Instances"],
        summary: "List campus instances",
        description:
          "Returns the campus deployments registry. Optional filters match case-insensitively on exact values.",
        parameters: [
          {
            name: "campus",
            in: "query",
            required: false,
            schema: { type: "string" },
            example: "BulSU (Malolos)",
          },
          {
            name: "tool",
            in: "query",
            required: false,
            schema: { type: "string" },
            example: "Room TBA",
          },
          {
            name: "status",
            in: "query",
            required: false,
            schema: { type: "string" },
            example: "live",
          },
        ],
        responses: {
          "200": {
            description: "Matching instances (all instances when no filter is given).",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["instances"],
                  properties: { instances: { type: "array", items: instanceSchema } },
                },
              },
            },
          },
        },
      },
    },
    "/api/instances.json": {
      get: {
        operationId: "listInstancesJson",
        tags: ["Instances"],
        summary: "Registry JSON (unfiltered)",
        description:
          "Static copy of the full registry kept for backwards compatibility. Use `/api/instances` for filtering.",
        responses: {
          "200": {
            description: "All instances.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["instances"],
                  properties: { instances: { type: "array", items: instanceSchema } },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const GET: APIRoute = () =>
  new Response(JSON.stringify(spec, null, 2) + "\n", {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
