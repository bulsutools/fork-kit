---
title: Speed up GradeSim data gathering
description: Collect BulSU programs and curricula for GradeSim from ALAB SMS JSON APIs instead of clicking through pages.
---

[GradeSim](https://gradesim.bulsu.tools) needs two kinds of data for BulSU: the
**program catalog** (every program, college, and campus) and each program's
**curriculum** (subjects by year/term with units, prerequisites, and
corequisites). The slow way is clicking through ALAB SMS one screen at a time.
The fast way is to reuse the JSON endpoints the portal itself calls.

:::note
Use your own logged-in ALAB SMS session. Never commit tokens, grades, or other
students' data. Keep raw captures local and sanitize anything turned into a
fixture.
:::

## 1. Hit the API, not the DOM

ALAB SMS calls a JSON API at `https://alabsms-server.bulsu.edu.ph/api/v1`.
Capture the request once from your browser (DevTools → Network → save as HAR),
then replay the same endpoints from a script with your session token. The
portal refreshes tokens through `POST /api/v1/auth/refresh`; keep one session
alive instead of logging in repeatedly.

## 2. Get the whole program catalog in one request

```http
GET https://alabsms-server.bulsu.edu.ph/api/v1/academic/programs
```

This returns every program in one payload (~240 records) with `id`, `code`,
`name`, `college` (`code`, `name`, `campus_id`), `campus_id`, `years`,
`classification`, and `status`. Use it to:

- fill in the program picker catalog (`src/lib/data/programs-bulsu.json` in
  `gradesim-website`);
- verify provisional program codes instead of guessing them;
- spot duplicate names across campuses (same degree, different `campus_id`).

Optional query params: `campus_id` and `active`.

## 3. Get a curriculum from the student's enrollment response

```http
GET https://alabsms-server.bulsu.edu.ph/api/v1/enrollment/me
```

The response contains everything needed for one program:

- `registration.curriculum` — `{ id, code, name, effective_academic_year }`
- `curriculum` — one block per `{ year_level, term_number }` with `subjects[]`;
  each subject has `subject.code`, `subject.title`, `subject.units`,
  `prerequisites`, `corequisites`, `is_elective`, and `status`.

Reuse the existing shaper in the extension instead of writing a new parser:
`extension/src/alab-content.js` (`slimCurriculum`) flattens the response, and
`extension/src/alab-curriculum.js` (`alabCourses`, `alabProgram`) turns it into
the planner's checklist and catalog shape.

## 4. Batch, cache, then transform

A practical pipeline for many programs:

1. Fetch `/api/v1/academic/programs` once and save it locally (gitignored).
2. Collect `/api/v1/enrollment/me` responses for the programs you have student
   access to. Run requests in parallel with a small concurrency limit and write
   each raw JSON response to a local scratch folder.
3. Transform the saved files into `programs-bulsu.json`; only mark a program
   `available: true` when you have a verified curriculum, and keep unverified
   entries flagged.
4. Regenerate the static index and run the focused tests:

   ```sh
   node scripts/build-program-courses.mjs
   npx vitest run src/lib/curriculum-bulsu.test.ts
   ```

Because the fetch and transform steps are separate, you can re-run the
transform offline as many times as needed without touching ALAB SMS again.

## 5. Keep it fast for agents

- Hand an agent the saved JSON payloads, not a browser session; it can process
  hundreds of programs in one pass.
- Point it at the existing shaper functions and test file first, so it does not
  reinvent parsing or the curriculum schema.
- One script that fetches once, transforms once, and runs tests beats many
  small manual capture rounds.
