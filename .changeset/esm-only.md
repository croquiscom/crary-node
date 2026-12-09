---
'@croquiscom/crary-express': major
'@croquiscom/crary-graphql': major
'@croquiscom/crary-util': major
---

Publish as ES modules only and require Node.js 22.15 or later.

- The packages now have `"type": "module"` and an `exports` map. Only the package root can be imported.
- CommonJS code can still load them with `require()`, which Node.js supports for ES modules.
