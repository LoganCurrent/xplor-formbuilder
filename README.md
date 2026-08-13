# brandbot-frontend

> BrandBot's SPA.

## Full Instructions to setup BrandBot Local Development here

[BrandBot Local Development](https://xplortechnologies.atlassian.net/wiki/spaces/XCS/pages/451707015/BrandBot+Local+Development)

## Build Setup

Use **Node.js** and **npm** versions that satisfy the `engines` field in [`package.json`](./package.json). Simplest way is to use nvm. These commands are meant to be run from the root of the repo.

```bash
# use NVM (will install & use nodejs version set in .nvmrc)
nvm install
nvm use

# install dependencies
npm install

# serve with hot reload at localhost:8080
# (first, copy & modify your .env.local)
cp .env.local.example .env.local
(vi .env.local)

# Retrieve .env values for localost from Keeper
Copy and paste values for .env.local from [Keeper](https://keepersecurity.com/vault/) > Core Services Engineering > Brandbot > BrandBot FrontEnd Local Env

npm run dev

# build for staging
npm run build:staging

# build for production with minification
npm run build

# build for production and view the bundle analyzer report
npm run build --report

# run unit tests with coverage (Jest, ~20s; alias: `npm test`)
npm run test:unit

# run unit tests and open coverage report
npm run test:coverage:open

# run e2e tests (Cypress, interactive)
npm run test:e2e
```

> **Note:** `npm test` is an alias for `npm run test:unit` and only runs the
> Jest unit suite (not Cypress e2e). The unit suite completes in roughly 20
> seconds and does not require a custom timeout.

For detailed explanation on how things work, checkout the [guide](http://vuejs-templates.github.io/webpack/) and [docs for vue-loader](http://vuejs.github.io/vue-loader).
