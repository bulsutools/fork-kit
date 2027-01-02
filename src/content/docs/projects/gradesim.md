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
| Portal program-code mapping | `alabCode`/`alabProgramId` fields on catalog entries (BulSU maps 76/79 main-campus programs) |
| Honors, scholar-list and standing rules | Shared math/tests in `src/lib/grades.ts`, `src/lib/requirements.ts`; use your campus handbook |
| Branding, copy, legal pages | `src/lib/components/`, `src/routes/{about,install,privacy,terms}/`, extension name/icons/manifests |
| Deploy config | Cloudflare Pages project, workflow secrets, custom domain |
| Checklist-fix endpoint | Upstream `api/fix.ts` (Vercel Function); BulSU ports it to `functions/api/fix.ts` for Cloudflare Pages. Set `GRADESIM_FIX_TOKEN` and point the issue target at your repo |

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
   `alab-curriculum.js`, `schedule.js`). Keep credentials and grade data in
   the browser. The BulSU store-ready branch also removes the UPLB AMIS host
   permissions and dead `content.js`.
2. **Program data.** Add your campus programs and curricula (next section).
   Until a curriculum is verified, show the program as coming soon.
3. **Handbook rules.** Latin honors, scholar lists (President's/Dean's List vs
   University/College Scholar) and scholastic standing are campus-specific.
   The BulSU fork enforces the handbook's 2.00 minimum grade in every subject,
   15-unit and 75%-unit rules; update the shared math and tests for your campus.
4. **Branding and tests.** Update names, icons, copy, legal pages, and store
   listings; run `npm run check && npm run lint && npm test && npm run build`.
5. **Deploy.** Upstream's checklist-fix endpoint is a Vercel Function at
   `api/fix.ts`. The upstream handler only accepts requests from
   `https://gradesim.uplb.tools` and files issues in `uplbtools/gradesim`, and
   the client fallback in `src/lib/components/Planner.svelte` also opens issues
   in `uplbtools/gradesim`. For a campus fork, update the allowed-origin check
   in the handler to your deployed domain, point the handler's issue target at
   your campus repository, and update the fallback issue URL in
   `Planner.svelte` too; setting `GRADESIM_FIX_TOKEN` alone does not authorize
   your domain.

   **Vercel:** import the repo (framework preset Astro, build `npm run build`,
   output `build/`), update the origin/targets above, then add `GRADESIM_FIX_TOKEN`
   if you want the endpoint enabled; otherwise the app falls back to a
   prefilled GitHub issue.

   **Cloudflare Pages:** create a Pages project, connect the web app repo,
   build command `npm run build`, output directory `build/`, and add a deploy
   workflow with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (see
   `bulsutools/website`'s workflow). Pages does not serve `api/fix.ts`: port the
   handler to `functions/api/fix.ts` (the BulSU fork is an example), apply the
   same origin and issue-target updates, and set `GRADESIM_FIX_TOKEN` only
   after that. Attach `gradesim.<your-domain>`.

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
2. **Fetch the catalog per campus.** For ALAB SMS,
   `GET https://alabsms-server.bulsu.edu.ph/api/v1/academic/programs?campus_id=1`
   returns the active programs for one campus with `id`, `code`, `name`,
   `college`, `campus_id`, `years`, and `classification`. The real BulSU HAR
   capture returned 242 main-campus programs across 18 units; external campuses
   use `campus_id=2..6` and need their own capture. Store the portal code and id
   on each catalog entry (`alabCode`, `alabProgramId`) instead of guessing from
   names: BulSU maps 76/79 main-campus programs, leaving `BSBA-ECO`, `BSBA-FM`
   and `BIT-ELEC` unmapped because ALAB has no unambiguous code for them.
3. **Fetch a curriculum (one student at a time).** ALAB SMS returns only the
   logged-in student's curriculum in `GET /api/v1/enrollment/me`:
   `registration.curriculum` plus `curriculum` blocks by
   `{ year_level, term_number }` with `subjects[]` (code, title, units,
   prerequisites, corequisites, status). It is **not** a catalog of every
   program's curriculum — you need a student account (or registrar export) for
   each program/curriculum you want to publish. The BulSU capture only has
   `BSCpE (Revised 2024)` (program id 44, code `BSCPE`); the other 141 catalog
   entries remain `available: false`. The extension shapes this with
   `slimCurriculum` in `extension/src/alab-content.js` and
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
