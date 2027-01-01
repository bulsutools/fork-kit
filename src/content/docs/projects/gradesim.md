---
title: Fork GradeSim
description: Stand up GradeSim for your campus — grades, GWA, Latin honors, and a course planner.
---

GradeSim is two pieces: a browser extension that reads grades from your campus
portal, and a web app that computes GWA, simulates Latin honors, and plans your
remaining courses. Upstream it is [uplbtools/gradesim](https://github.com/uplbtools/gradesim)
(the extension) and [uplbtools/gradesim-website](https://github.com/uplbtools/gradesim-website)
(the web app).

## Live instances

| University & campus | Web app | Repos |
| --- | --- | --- |
| UPLB (Los Baños) | [gradesim.uplb.tools](https://gradesim.uplb.tools) | [uplbtools/gradesim](https://github.com/uplbtools/gradesim), [uplbtools/gradesim-website](https://github.com/uplbtools/gradesim-website) |
| BulSU (Malolos) | [gradesim.bulsu.tools](https://gradesim.bulsu.tools) | [bulsutools/alab-gradesim](https://github.com/bulsutools/alab-gradesim), [bulsutools/gradesim-website](https://github.com/bulsutools/gradesim-website) |

## What you keep vs. what you replace

**Keep (the engine):** GWA/Latin honors math, planner and scheduler,
importers, Wrapped, offline service worker, extension build script and tests.

**Replace (campus-specific):**

| Thing | Where |
| --- | --- |
| Portal adapter (reads grades/classes) | Extension content/background scripts and API client (`extension/src/`) |
| Program catalog and curricula | `src/lib/data/programs*.json`, `catalog*.json`, `PROGRAMS`/`COLLEGES` in `src/lib/curriculum.ts` |
| Branding, copy, legal pages | `src/lib/components/`, `src/routes/{about,install,privacy,terms}/`, extension name/icons/manifests |
| Deploy config | Cloudflare Pages project, workflow secrets, custom domain |
| Checklist-fix endpoint | `functions/api/fix.ts` + `GRADESIM_FIX_TOKEN` env var |

## Prerequisites

- GitHub org (see [Stand up a campus org](/guides/new-campus-org/))
- Node 22 + npm, and a browser to load the unpacked extension
- A Cloudflare Pages account for the web app (or another static host)
- Access to your campus portal so you can adapt the extension's adapter

## Steps

**Web app:**

```sh
gh repo fork uplbtools/gradesim-website --org <your-org>
git clone git@github.com:<your-org>/gradesim-website.git
cd gradesim-website
npm install
npm run dev
```

**Extension:**

```sh
gh repo fork uplbtools/gradesim --org <your-org>
git clone git@github.com:<your-org>/gradesim.git
cd gradesim
bash extension/build.sh all       # chrome, firefox, opera
for t in extension/*.test.js; do node "$t"; done
```

Load `extension/dist/<browser>/` as an unpacked extension in developer mode.

1. **Portal adapter.** Replace the UPLB AMIS adapter with one for your portal
   (the BulSU fork uses ALAB SMS: `extension/src/alab-content.js`,
   `alab-curriculum.js`). Keep credentials and grade data in the browser.
2. **Program data.** Add your campus programs and curricula (next section).
   Until a curriculum is verified, show the program as coming soon.
3. **Branding and tests.** Update names, icons, copy, legal pages, and store
   listings; run `npm run check && npm run lint && npm test && npm run build`.
4. **Deploy.** Cloudflare Pages: connect the repo, build `npm run build`,
   output `build/`, add the deploy workflow with `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID`, attach `gradesim.<your-domain>`. Set
   `GRADESIM_FIX_TOKEN` if you want the checklist-fix endpoint enabled;
   otherwise it falls back to a prefilled GitHub issue.

## Speed up gathering program and curriculum data

You need two datasets: the **program catalog** (every program, college, campus)
and each program's **curriculum** (subjects by year/term with units,
prerequisites, corequisites). Don't click through the portal screen by screen —
reuse the JSON endpoints it calls.

:::note
Use your own logged-in session. Never commit tokens, grades, or other
students' data. Keep raw captures local and sanitize anything turned into a
fixture.
:::

1. **Capture once.** Open DevTools → Network on the portal, save a HAR of the
   flow, and replay the endpoints from a script with your session token.
2. **Fetch the whole catalog in one request.** For ALAB SMS,
   `GET https://alabsms-server.bulsu.edu.ph/api/v1/academic/programs` returns
   every program with `id`, `code`, `name`, `college`, `campus_id`, `years`,
   and `classification` (optional params: `campus_id`, `active`). Use it to
   build the picker catalog and verify provisional codes.
3. **Fetch a curriculum.** ALAB SMS returns it in
   `GET /api/v1/enrollment/me`: `registration.curriculum` plus `curriculum`
   blocks by `{ year_level, term_number }` with `subjects[]` (code, title,
   units, prerequisites, corequisites, status). The BulSU extension already
   shapes this: `slimCurriculum` in `extension/src/alab-content.js` and
   `alabCourses`/`alabProgram` in `extension/src/alab-curriculum.js`.
4. **Cache raw, transform offline.** Save raw responses locally (gitignored),
   fetch with a small concurrency cap and one refreshed session, then transform
   the saved files into `programs-*.json` without hitting the network again.
5. **Regenerate and test.**

   ```sh
   node scripts/build-program-courses.mjs
   npx vitest run src/lib/curriculum-bulsu.test.ts
   ```

Only mark a program available once its curriculum is verified. Raw captures,
tokens, and grades stay out of git.
