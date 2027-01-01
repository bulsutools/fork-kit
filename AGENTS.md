# Fork Kit agent guide

## Preview deploys

Every pull request to `main` deploys a Cloudflare Pages preview at
`https://pr-<number>.fork-kit.pages.dev`, and the workflow updates a comment on
the PR with that URL.

Before asking the user to merge:

1. Push the branch and wait for the `deploy` check to pass.
2. Verify the preview URL returns 200 and the changed pages/endpoints work.
3. Include the preview URL in your report so the user can inspect the change
   before merging.

Do not merge the PR yourself.
