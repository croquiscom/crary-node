import { defineConfig } from 'vitest/config';

export default defineConfig({
  // resolve graphql like Node.js does (without the "development" condition),
  // so the tests and @graphql-tools share one graphql module instance
  ssr: {
    resolve: {
      conditions: ['module-sync', 'node', 'import', 'default'],
    },
  },
  test: {
    include: ['test/*/*.ts'],
  },
});
