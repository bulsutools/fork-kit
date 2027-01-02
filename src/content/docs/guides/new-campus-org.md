---
title: Stand up a campus org
description: Create the GitHub org and set up its infrastructure — profile, domain, and governance.
---

The org holds your forks, sites, and deploy setup. [bulsutools](https://github.com/bulsutools)
is the reference implementation. Once the org and its infrastructure exist,
fork the individual projects from the [Projects](/projects/) section.

## 1. Create the org

GitHub org creation is manual (can't be done via `gh`):

1. Go to <https://github.com/account/organizations/new>
2. Pick the free plan, name it consistently — all-lowercase is the convention
   (`bulsutools`, not `BulSUtools`)
3. Username will be `<org>`; your domain can be anything (`bulsu.tools`,
   `uplb.tools`) but domain.tools is preferred.

## 2. Org profile repo

Every org looks better with a profile README:

```sh
gh repo create <org>/.github --public
gh api repos/<org>/.github/contents/profile/README.md -X PUT \
  -f message="Add org profile" \
  -f content="$(base64 -w0 org-template/org-profile/profile/README.md)"
```

Or just clone, copy `org-template/org-profile/profile/README.md` from this
repo, edit the placeholders, and push. Fill in:

- Org display name and one-line description
- Links to your tools (added as you fork them)
- Contact/Discord/community links

## 3. Domain and deploy infrastructure

- **Domain:** buy a `you.tools`-style domain, or use `<org>.github.io` /
  `<project>.pages.dev` fallbacks while you bootstrap.
- **Cloudflare account:** one account for the org's Pages projects and Workers.
  Store deploy credentials as GitHub Actions secrets (`CLOUDFLARE_API_TOKEN`,
  `CLOUDFLARE_ACCOUNT_ID`) — never in the repo.
- **DNS plan:** decide subdomains up front, e.g. `room-tba.<domain>`,
  `gradesim.<domain>`, `fork.<domain>`. Attach each domain when its project is
  deployed.
- **Optional Workers:** upstream uses Cloudflare Worker subdomain redirects
  (e.g. `messenger.uplbtools.me`); the BulSU fork adds `workers/activity-digest`
  and `workers/org-mcp`. Copy the pattern for `app.<domain>`-style redirects or
  an activity digest if you need them.

## 4. Community and governance

- **Discord bot / community:** uplbtools has `discord-bot` and a Messenger
  integration. These are UPLB-specific but the pattern ports.
- **TEAM.md / governance:** decide who can merge, who owns data imports, who
  answers issues. bulsutools runs student-managed; document yours in the org
  profile.
- **Org settings:** keep member privileges minimal and review who has write
  access before adding repos.

## Next: fork the projects

Ready for the repos? Head to [Projects](/projects/) — each project guide covers
forking the repo, replacing campus data, and deploying it.
