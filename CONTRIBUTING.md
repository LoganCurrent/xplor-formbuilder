# Contributing to brandbot-frontend

Thanks for helping improve BrandBot’s frontend. **Environment setup, Node/npm, nvm, install, `.env.local`, and dev server** are documented in the [README](./README.md) (and the linked internal wiki). This file only covers what to do when preparing a change for review.

## Before you open a PR

Run unit tests when your change affects behavior they cover (`npm run test:unit` — see [README](./README.md)).

Run these from the repo root:

| Command | Purpose |
|--------|---------|
| `npm run lint` | ESLint on `src` (`.js`, `.vue`) |
| `npm run format` | Apply Prettier to `./src` (or `npx prettier ./src --check` to verify only) |

Optional, as needed:

- `npm run lint-fix` — auto-fix what ESLint can fix.
- `npm run test:e2e:ci` — headless Cypress run (README documents `npm run test:e2e` for interactive use).
- `npm run validate-no-deprecated-el-tags` — project-specific Element Plus tag check.

Fix any new lint or test failures introduced by your change.

## Code style

- **Prettier:** [`.prettierrc.json`](./.prettierrc.json)
- **ESLint:** Vue 3 and JavaScript; match imports, naming, and patterns used in nearby code.

## Pull requests

- Prefer **small, focused PRs** with a clear description of what changed and why.
- New logic should be written in TypeScript
- Link tickets or context (e.g. Jira) when your team uses them.
- If UI behavior changes, note how reviewers can verify it (screenshots or short steps help).
- Update the PR description and fill in the QA steps required, [Example PR](https://github.com/BrandyBots/brandbot-frontend/pull/2186) highlights how to do this well.
- Make sure that Cursorbot comments are addressed or resolved prior to asking peers to review.
- Once ready the PR can be posted in [#bb-review-qa](https://xplor-cats.slack.com/archives/C05NCLZJCUU) slack channel
- [XG Frontend Reviews](https://teams.microsoft.com/l/channel/19%3A140094462cc446beb3702c40287c3913%40thread.tacv2/XG%20Frontend%20Reviews?groupId=e4f30204-af31-40a1-acca-04b3f51582b0&tenantId=60ae198f-5c79-4366-b9bc-144b9d52c178) teams channel automatically posts any PRs opened on the repo

## Adding a new environment variable or secret

Client-side config must use the `VUE_APP_` prefix (or `VITE_APP_` where already used). Vite only exposes variables with those prefixes to the browser bundle.

When you introduce a new variable, update **all** of the following:

1. **[`.env.local.example`](./.env.local.example)** — add a documented placeholder (and a short comment if the value format is non-obvious). Developers copy this to `.env.local`; real local values come from Keeper (see [README](./README.md)).
2. **[`.github/workflows/deploy-dev.yml`](./.github/workflows/deploy-dev.yml)** — export it in the frontend build step so feature-branch / test deploys receive it.
3. **[`.github/workflows/new-deploy.yml`](./.github/workflows/new-deploy.yml)** — export it in **both** publish jobs (`publish-dev` / staging and `publish-prod`).
4. **[GitHub Actions secrets and variables](https://github.com/BrandyBots/brandbot-frontend/settings/secrets/actions)** — add the variable or secret for **each** environment the workflows use (`test`, staging, and `production`, as applicable). Use **Variables** for non-secrets and **Secrets** for sensitive values. Environment-scoped values override repository-level ones when the job sets `environment:`.

Wire the export the same way as neighboring variables:

| Kind | Workflow syntax | Where to set in GitHub |
|------|-----------------|------------------------|
| Non-secret (URLs, public IDs, DSNs) | `export VUE_APP_FOO=${{ vars.VUE_APP_FOO }}` | **Variables** tab → Environment variables for each env |
| Secret (client secrets, SDK keys, etc.) | `export VUE_APP_FOO=${{ secrets.VUE_APP_FOO }}` | **Secrets** tab → Environment secrets for each env |

Do not commit real secret values. A missing value builds with an empty string and can break the feature in that environment only.

## Questions
Setup and environment instructions can be found in [README](./README.md).
Questions can be posted in [#bb-only-dev](https://xplor-cats.slack.com/archives/C049DE1FH0R).
