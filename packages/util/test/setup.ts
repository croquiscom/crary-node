import { registerHooks } from 'node:module';

// loadConfig() requires config files without an extension (`<dir>/default`), which finds compiled `.js` files.
// In tests the sample config files are TypeScript, so let Node.js also try `.ts` (it strips the types itself).
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith('/') || specifier.startsWith('.')) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});
