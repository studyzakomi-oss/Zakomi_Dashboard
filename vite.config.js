import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(process.env.APP_VERSION || pkg.version) },
  build: { target: 'es2020', cssTarget: 'chrome87', assetsInlineLimit: 0, modulePreload: false },
  test: { include: ['tests/**/*.test.js'], environment: 'node' }
});
