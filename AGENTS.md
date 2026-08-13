# AGENTS.md

> **Agent-Focused Documentation for brandbot-frontend**  
> This document provides agents with essential context about repository structure, branch protection, workflows, and conventions.

## Table of Contents

- [Repository Overview](#repository-overview)
- [Branch Protection & Git Workflow](#branch-protection--git-workflow)
- [Directory Structure](#directory-structure)
- [Development Workflow](#development-workflow)
- [CI/CD Pipeline](#cicd-pipeline)
- [Testing Strategy](#testing-strategy)
- [Code Style & Conventions](#code-style--conventions)
- [Environment Configuration](#environment-configuration)
- [Deployment Process](#deployment-process)

---

## Repository Overview

**Repository:** `BrandyBots/brandbot-frontend`  
**Type:** Vue.js 3 Single Page Application (SPA)  
**Build Tool:** Vite  
**Package Manager:** npm (lockfile: `package-lock.json`)  
**Node Version:** Managed via `.nvmrc` (see `engines` field in `package.json`)

### Key Technologies
- **Framework:** Vue 3 with TypeScript
- **State Management:** Vuex (see `src/store/`)
- **Routing:** Vue Router (see `src/router/`)
- **UI Components:** Element Plus
- **API Client:** Axios (see `src/api/`)
- **Feature Flags:** ConfigCat
- **Error Tracking:** Sentry
- **Testing:** Jest (unit), Cypress (e2e)

---

## Branch Protection & Git Workflow

### Protected Branches

The **`main`** branch is the primary protected branch and serves as the source of truth for production deployments.

#### Branch Protection Rules (Recommended Configuration)

While branch protection details cannot be directly verified from automated environments, the following policies should be enforced on the `main` branch based on the repository's workflow patterns:

1. **Require Pull Request Reviews**
   - Minimum 1 approval required before merging
   - Dismiss stale reviews when new commits are pushed

2. **Require Status Checks to Pass**
   - Required CI checks before merge:
     - Build validation (`build.yml`)
     - Linting checks (`linting.yml`, `pr-lint.yml`)
     - Unit tests (`test.yml`)

3. **Require Branches to be Up-to-Date**
   - Branches must be current with `main` before merging

4. **Restrict Direct Pushes**
   - No direct commits to `main`
   - All changes must go through pull requests

5. **Require Linear History**
   - Enforce merge commits or squash merging
   - Prevent force pushes and branch deletion

### Branch Naming Conventions

Feature branches follow the pattern: `XG-####-descriptive-name`

- `XG-####` = Jira ticket identifier
- `descriptive-name` = Short kebab-case description of the change

**Examples:**
- `XG-1234-add-login-validation`
- `XG-5678-fix-api-timeout`

### Git Workflow

1. Create a feature branch from `main` following naming conventions
2. Make changes with clear, atomic commits
3. Push branch and open a PR using the template (`.github/pull_request_template.md`)
4. Ensure all CI checks pass (build, lint, test)
5. Address Cursorbot review comments
6. Request review in [#bb-review-qa](https://xplor-cats.slack.com/archives/C05NCLZJCUU) Slack channel
7. Obtain required approvals
8. Merge to `main` (triggers automatic deployment)

---

## Directory Structure

```
brandbot-frontend/
├── .github/              # GitHub configuration
│   ├── ISSUE_TEMPLATE/   # Issue templates
│   ├── workflows/        # GitHub Actions CI/CD workflows
│   └── pull_request_template.md
├── cypress/              # End-to-end tests
├── public/               # Static assets
├── scripts/              # Build and validation scripts
├── src/                  # Application source code
│   ├── api/              # API client modules (Axios-based)
│   ├── assets/           # Images, fonts, static resources
│   ├── auth/             # Authentication logic
│   ├── components/       # Vue components (31 subdirectories)
│   ├── data/             # Static data and constants
│   ├── mixins/           # Vue mixins
│   ├── router/           # Vue Router configuration
│   ├── store/            # Vuex store modules
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   ├── values/           # Configuration values
│   ├── App.vue           # Root Vue component
│   └── main.js           # Application entry point
├── .env.local.example    # Environment variable template
├── .nvmrc                # Node version specification
├── package.json          # Dependencies and scripts
├── package-lock.json     # Lockfile (commit this!)
├── vite.config.js        # Vite build configuration
├── jest.config.js        # Jest test configuration
├── tsconfig.json         # TypeScript configuration
├── .eslintrc.js          # ESLint rules
├── .prettierrc.json      # Prettier formatting rules
├── README.md             # Setup and build instructions
├── CONTRIBUTING.md       # PR and contribution guidelines
└── AGENTS.md             # This file (agent-focused docs)
```

### Code Organization

- **Components:** Organized by feature/domain in `src/components/`
- **API Layer:** Centralized API calls in `src/api/`
- **State Management:** Modular Vuex store in `src/store/`
- **Routing:** Route definitions in `src/router/`
- **Types:** Shared TypeScript types in `src/types/`
- **Utils:** Pure utility functions in `src/utils/`

### File Size Guidelines

- **Target:** Keep files under 300 lines when possible
- **Hard Limit:** Avoid files over 1000 lines
- **Current State:** ~24% of files exceed 300 lines (gradual improvement ongoing)

---

## Development Workflow

### Initial Setup

```bash
# Use Node Version Manager
nvm install
nvm use

# Install dependencies
npm install

# Configure local environment
cp .env.local.example .env.local
# Edit .env.local with values from Keeper (see README)

# Start dev server (localhost:8080)
npm run dev
```

### Before Opening a PR

1. **Run Tests** (if behavior is affected):
   ```bash
   npm run test:unit
   ```

2. **Run Linter**:
   ```bash
   npm run lint
   # Auto-fix issues:
   npm run lint-fix
   ```

3. **Run Formatter**:
   ```bash
   npm run format
   # Or check only:
   npx prettier ./src --check
   ```

4. **Type Check** (if TypeScript changes):
   ```bash
   npm run typecheck
   ```

5. **Validate Element Plus Tags** (if UI changes):
   ```bash
   npm run validate-no-deprecated-el-tags
   ```

---

## CI/CD Pipeline

### Automated Workflows

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `build.yml` | PR, Push | Validate build succeeds |
| `linting.yml` | PR, Push | ESLint and Prettier checks |
| `pr-lint.yml` | PR | PR title/description validation |
| `test.yml` | PR, Push | Run Jest unit tests |
| `deploy-dev.yml` | PR | Deploy feature branch to test environment |
| `new-deploy.yml` | Push to `main` | Deploy to staging → production |
| `feature_branch_deploy.yml` | Manual | Feature branch deployment |
| `cleanup.yml` | Branch deletion | Clean up deployed feature branches |
| `pr-to-teams.yml` | PR opened | Notify Teams channel |

### Deployment Pipeline (main branch)

```
Push to main
    ↓
publish-dev (build staging)
    ↓
deploy-staging
    ↓
publish-prod (build production)
    ↓
deploy-prod
    ↓
[JSM Change Request tracking]
    ↓
[Slack & Teams notifications]
```

### Feature Branch Deployments

- **Trigger:** Opening a PR or `repository_dispatch` event
- **Environment:** `test` (temporary deployment)
- **URL Pattern:** `https://{safe-branch-name}.test.brandbot.cloud`
- **Branch Name Sanitization:** `/[\/._]/` → `-`, lowercase
- **Cleanup:** Automatic on branch deletion

### Environment Protection

GitHub environments with protection rules:
- **test:** Feature branch deployments
- **staging:** Pre-production validation
- **production:** Live application (requires approval gates)

---

## Testing Strategy

### Unit Tests (Jest)

**Location:** Colocated with source files (`.spec.js` or `.spec.ts`)  
**Coverage:** 368 suites, 3491 tests (as of recent runs)  
**Command:** `npm run test:unit`  
**CI:** Runs on every PR and push  
**Configuration:** `jest.config.js`

**Aliases:** `npm test` is equivalent to `npm run test:unit` (runs Jest only, not Cypress).

**Runtime & Timeouts:** The full unit suite completes in ~20 seconds and finishes well within a 15-minute CI/agent timeout. No custom timeout configuration is required for `build`, `test:unit`, or `install`.

**Best Practices:**
- Write tests for new logic (especially TypeScript)
- Maintain existing test coverage
- Tests should run in ~20 seconds
- Use UTC timezone (`TZ=UTC` in test scripts)

### End-to-End Tests (Cypress)

**Location:** `cypress/` directory  
**Command (Interactive):** `npm run test:e2e`  
**Command (CI):** `npm run test:e2e:ci`  
**Enabled:** Controlled by `ENABLE_E2E_TESTS` environment variable  
**Runs Against:** Deployed feature branch URLs in CI

### Coverage Reports

```bash
# Generate and open coverage report
npm run test:coverage:open
```

---

## Code Style & Conventions

### Linting & Formatting

- **ESLint:** Vue 3 + JavaScript/TypeScript rules
- **Prettier:** Configured via `.prettierrc.json`
- **Auto-fix Available:** `npm run lint-fix`

### Code Style Rules

1. **New Logic:** Write in TypeScript (not JavaScript)
2. **Imports:** Match patterns used in nearby code
3. **Naming:** Follow Vue 3 and Element Plus conventions
4. **Components:** Use Composition API for new components
5. **Commits:** Small, focused, with clear messages

### Pull Request Guidelines

- **Size:** Target <500 lines changed (median is ~95 lines)
- **Description:** Use PR template; explain what changed and why
- **QA Steps:** Document how reviewers can verify changes
- **Screenshots:** Include for UI changes
- **Ticket Links:** Reference Jira tickets (XG-####)
- **Cursorbot:** Address or resolve bot comments before human review
- **Review Process:** Post in [#bb-review-qa](https://xplor-cats.slack.com/archives/C05NCLZJCUU) when ready

---

## Environment Configuration

### Environment Files

- **Local Development:** `.env.local` (NOT committed; copy from `.env.local.example`)
- **Secrets Management:** Keeper Security (credentials path in README)
- **CI/CD Variables:** GitHub Actions secrets and repository variables

### Required Environment Variables

See `.env.local.example` and workflow files for complete list. Key variables:

- `VUE_APP_API_URL` - Backend API endpoint
- `VUE_APP_AUTH_CLIENT_ID` - OAuth client ID
- `VUE_APP_CONFIG_CAT_SDK` - Feature flag SDK key
- `VUE_APP_SENTRY_DSN` - Error tracking
- `VUE_APP_INTERCOM_APP_ID` - Customer support widget
- Various OAuth, reCAPTCHA, and integration secrets

### Build Modes

- **Development:** `npm run dev` (hot reload)
- **Staging:** `npm run build:staging` (uses staging mode)
- **Production:** `npm run build` (minified, optimized)

---

## Deployment Process

### Manual Deployments

Deployments are primarily automated via CI/CD. Manual workflow dispatch available for:
- Maintenance mode toggle
- Emergency deployments
- JSM graceful exit (ignore JSM errors)

### Deployment Targets

| Environment | Trigger | URL/Location |
|-------------|---------|--------------|
| Local | `npm run dev` | `http://localhost:8080` |
| Test (Feature) | PR opened | `https://{branch}.test.brandbot.cloud` |
| Staging | Push to `main` | AWS S3 + SSM deploy |
| Production | After staging success | AWS S3 + SSM deploy |

### Deployment Artifacts

- **Build Output:** `dist/` directory (gitignored)
- **Artifact Storage:** AWS S3 buckets
- **Deployment Method:** AWS SSM (Systems Manager) commands
- **Maintenance Mode:** `public/maintenance.html` can replace `index.html`

### Rollback Strategy

- **Staging:** Revert commit on `main`, push, triggers redeploy
- **Production:** Manual intervention required (contact DevOps)
- **Feature Branches:** Delete and recreate from known good commit

### Change Management

- **JSM Integration:** Jira Service Management change requests
- **Approval Gates:** Required for production environment
- **Notifications:** Slack (#bb-review-qa), Teams (XG Frontend Reviews)
- **Metrics:** LinearB deployment tracking

---

## Additional Resources

- **Full Setup Guide:** [BrandBot Local Development Wiki](https://xplortechnologies.atlassian.net/wiki/spaces/XCS/pages/451707015/BrandBot+Local+Development)
- **Slack Channels:**
  - `#bb-review-qa` - PR reviews and QA
  - `#bb-only-dev` - Development questions
- **Teams Channel:** [XG Frontend Reviews](https://teams.microsoft.com/l/channel/19%3A140094462cc446beb3702c40287c3913%40thread.tacv2/XG%20Frontend%20Reviews?groupId=e4f30204-af31-40a1-acca-04b3f51582b0&tenantId=60ae198f-5c79-4366-b9bc-144b9d52c178)
- **Keeper Security:** Core Services Engineering > Brandbot > BrandBot FrontEnd Local Env

---

## Quick Reference for Agents

### When Making Changes

1. ✅ Create feature branch: `XG-####-description`
2. ✅ Run `npm install` if dependencies changed
3. ✅ Run `npm run lint` and `npm run test:unit` before committing
4. ✅ Write clear commit messages
5. ✅ Open PR with filled template
6. ✅ Ensure CI passes (build, lint, test)
7. ✅ Request review in Slack when ready

### When Reviewing Code

1. ✅ Verify PR follows size guidelines (<500 lines preferred)
2. ✅ Check that new logic is in TypeScript
3. ✅ Ensure tests are included/updated
4. ✅ Validate lint and format rules are followed
5. ✅ Test changes in deployed feature branch environment
6. ✅ Verify QA steps in PR description are accurate

### Common Commands

```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Production build
npm run build:staging          # Staging build

# Testing
npm run test:unit              # Run unit tests
npm run test:e2e               # Run e2e tests (interactive)
npm run test:coverage:open     # View coverage report

# Code Quality
npm run lint                   # Check linting
npm run lint-fix               # Auto-fix lint issues
npm run format                 # Format code with Prettier
npm run typecheck              # TypeScript type checking
npm run validate-no-deprecated-el-tags  # Element Plus validation
```

---

**Last Updated:** June 2026  
**Maintained By:** Core Services Engineering Team  
**Questions?** Post in [#bb-only-dev](https://xplor-cats.slack.com/archives/C049DE1FH0R)
