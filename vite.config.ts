import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths so the build also runs from a file:// or a mobile WebView (Capacitor later).
  base: './',
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
