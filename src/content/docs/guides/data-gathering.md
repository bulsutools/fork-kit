---
title: Speed up data gathering
description: Practical ways to collect campus data for a tool quickly — capture the API, cache raw payloads, and transform offline.
---

Most campus tools need a pile of data before they are useful: programs,
curricula, rooms, schedules, grades. Clicking through a portal screen by screen
is slow and error-prone. The pattern below makes gathering fast, repeatable,
and safe to hand to an agent.

## The pattern

1. **Use the API, not the DOM.** Every modern portal is driven by JSON
   endpoints. Open DevTools → Network, save one HAR capture of the flow you
   need, then replay the same endpoints from a script with your session token.
2. **Look for a bulk endpoint first.** One request that returns the whole
   catalog beats hundreds of per-item calls. Check the frontend's JS bundle or
   HAR for list endpoints and their query parameters.
3. **Fetch once, cache raw, transform offline.** Save raw responses to a local
   gitignored folder. Do parsing and reshaping in a separate script so you can
   rerun it without hitting the network again.
4. **Reuse the existing parser and schema.** Point the transform at the same
   helper functions and output files the app already uses; don't invent a
   second shape.
5. **Batch with a concurrency limit and one session.** Refresh the token once
   (`POST /auth/refresh` or equivalent) and run requests in parallel with a
   small cap instead of logging in for every item.
6. **Keep secrets out of git.** Tokens, cookies, grades, and personal data stay
   local. Sanitize anything that becomes a committed fixture.

## Examples

### GradeSim: BulSU programs and curricula from ALAB SMS

ALAB SMS calls a JSON API at `https://alabsms-server.bulsu.edu.ph/api/v1`.

- **Whole program catalog in one call** — `GET /api/v1/academic/programs`
  returns ~240 programs with `id`, `code`, `name`, `college`, `campus_id`,
  `years`, and `classification`. Optional params: `campus_id`, `active`. Use
  this to build the picker catalog and verify provisional program codes.
- **One program's curriculum** — `GET /api/v1/enrollment/me` returns
  `registration.curriculum` (`id`, `code`, `name`,
  `effective_academic_year`) and `curriculum` blocks by
  `{ year_level, term_number }` with `subjects[]` (code, title, units,
  prerequisites, corequisites, status).
- **Reuse the shaper** — `extension/src/alab-content.js` (`slimCurriculum`)
  flattens the response, and `extension/src/alab-curriculum.js` (`alabCourses`,
  `alabProgram`) turns it into the planner's checklist shape.
- **Regenerate and test** after transforming into `programs-bulsu.json`:

  ```sh
  node scripts/build-program-courses.mjs
  npx vitest run src/lib/curriculum-bulsu.test.ts
  ```

### Replay a HAR capture offline

```python
import json

har = json.load(open("capture.har"))
for entry in har["log"]["entries"]:
    url = entry["request"]["url"]
    if url.endswith("/api/v1/academic/programs"):
        data = json.loads(entry["response"]["content"]["text"])
        json.dump(data, open("programs.raw.json", "w"))
        print(len(data), "programs")
```

### Parallel fetch with a concurrency cap

```js
async function mapLimit(items, limit, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

// One session, N parallel requests, raw payloads saved locally.
const payloads = await mapLimit(programIds, 4, async (id) => {
  const res = await fetch(`${API}/enrollment/me?program=${id}`, { headers });
  return res.json();
});
```

### Hand the saved payloads to an agent

An agent given saved JSON files can process hundreds of records in one pass.
Give it the existing shaper functions, output file, and test command up front;
one script that fetches once, transforms once, and runs tests beats many small
manual capture rounds.

## Checklist before committing data

- Raw captures and tokens are not tracked (`git status` clean of them).
- Output matches the app's existing schema and loads in the app.
- Only entries you can verify are marked available/complete.
- Focused tests and build pass.
