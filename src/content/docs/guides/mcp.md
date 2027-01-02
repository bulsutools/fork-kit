---
title: MCP server
description: Query the Campus Tools wiki from an AI agent over MCP.
---

The fork wiki is also served over the [Model Context Protocol](https://modelcontextprotocol.io)
(MCP), so agents can list, read, and search these guides programmatically.

- **Endpoint:** `https://fork.bulsu.tools/mcp`
- **Transport:** MCP Streamable HTTP (JSON responses)
- **Auth:** none; read-only

## Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `list_guides` | none | Every wiki page: `slug`, `title`, `description`, `path` |
| `get_guide` | `slug` (e.g. `projects/room-tba`) | The page's full markdown source |
| `search_docs` | `query` | Up to 10 matching pages, best matches first |

Slugs are the page paths without leading/trailing slashes:
`guides/new-campus-org`, `projects`, `projects/room-tba`,
`projects/website`, `projects/gradesim`, `guides/mcp`, `keep-in-sync`,
`instances`.

## Client config

Most MCP clients accept a URL-based server entry:

```json
{
  "mcpServers": {
    "fork-kit": {
      "url": "https://fork.bulsu.tools/mcp"
    }
  }
}
```

OpenCode uses a `remote` entry in `opencode.json`:

```json
{
  "mcp": {
    "fork-kit": {
      "type": "remote",
      "url": "https://fork.bulsu.tools/mcp",
      "enabled": true
    }
  }
}
```

## Try it with curl

```sh
curl -s https://fork.bulsu.tools/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_docs","arguments":{"query":"fork website"}}}'
```

`GET https://fork.bulsu.tools/mcp` returns `405 Method Not Allowed`:
the server does not expose a standalone SSE stream, so Streamable HTTP
clients should only use `POST` (clients that poll GET in a loop can exhaust
the shared Workers/Pages request quota).

## How it works

`functions/mcp.ts` is a zero-dependency Cloudflare Pages Function. It reads
`/mcp/resources.json`, which Astro generates at build time from the `docs`
content collection (`src/pages/mcp/resources.json.ts`). New pages added under
`src/content/docs/` appear in the tools automatically after deploy.

The same corpus backs the [REST API](/api/docs), so an agent can use whichever
transport its client supports.
