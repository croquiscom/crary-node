# @croquiscom/crary-graphql

## 3.0.1

### Patch Changes

- 7cb0ca6: Fix loading with graphql 16: `GraphQLError` and `Kind` are imported from `graphql` instead of `graphql/error` and `graphql/language`, which Node.js cannot resolve from an ES module with graphql 16.

## 3.0.0

### Major Changes

- 0d6db06: Publish as ES modules only and require Node.js 22.15 or later.
  
  - The packages now have `"type": "module"` and an `exports` map. Only the package root can be imported.
  - CommonJS code can still load them with `require()`, which Node.js supports for ES modules.
- 0d6db06: Update `@graphql-tools/delegate` to 13.

### Patch Changes

- 0d6db06: `check-deprecated` no longer prints trailing spaces after each query.

## 2.0.1

### Patch Changes

- dc2c0f1: Build with TypeScript 7 (target ES2023, still CommonJS). The published API is unchanged.

## 2.0.0

### Major Changes

- 448053a: support graphql 17

  BREAKING CHANGE: graphql is now a peer dependency (`^16.0.0 || ^17.0.0`). Install graphql in your project.

## 1.6.0

### Minor Changes

- 42c066c: update dependencies
