---
'@croquiscom/crary-graphql': patch
---

Fix loading with graphql 16: `GraphQLError` and `Kind` are imported from `graphql` instead of `graphql/error` and `graphql/language`, which Node.js cannot resolve from an ES module with graphql 16.
