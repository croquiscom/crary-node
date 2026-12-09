![test](https://github.com/croquiscom/crary-node/workflows/test/badge.svg)

# Croquis's common libraries for Node.js

| Package                                       |                   |
| --------------------------------------------- | ----------------- |
| [@croquiscom/crary-express](packages/express) | express extension |
| [@croquiscom/crary-graphql](packages/graphql) | graphql extension |
| [@croquiscom/crary-util](packages/util)       | utilities         |

The packages are ES modules and need Node.js 22.15 or later. CommonJS code can load them with `require()`.

## Development

This is a [pnpm workspace](https://pnpm.io/workspaces).

```
$ pnpm install
$ pnpm test
```

The session tests of crary-express need Redis at `127.0.0.1:6379` (or `REDIS_HOST` / `REDIS_PORT`).
Without it they are skipped locally, and fail on CI.

To release, run `pnpm changeset` at the repository root and pick the packages to bump.
When the changeset is merged into `main`, the release workflow opens a release pull request,
and merging that publishes the packages to npm and tags each as `<name>@<version>`.
