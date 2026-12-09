import { registerHooks } from 'node:module';

// loadConfig() requires config files without an extension (`<dir>/default`), which finds compiled `.js` files.
// In tests the sample config files are TypeScript, so let Node.js also try `.ts` (it strips the types itself).
// The samples import each other as `./xxx.js`, which also maps to the `.ts` source.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith('/') || specifier.startsWith('.')) {
        return nextResolve(specifier.endsWith('.js') ? `${specifier.slice(0, -3)}.ts` : `${specifier}.ts`, context);
      }
      throw error;
    }
  },
});
