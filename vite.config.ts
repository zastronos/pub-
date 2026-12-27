import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the app from https://zastronos.github.io/pub-/.
  base: '/pub-/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // Unit tests never reach a database, but the client will not start without an address.
    env: { VITE_SUPABASE_URL: 'http://unit-tests.invalid', VITE_SUPABASE_KEY: 'unit-tests' },
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'data',
          include: ['src/data/**/*.test.ts', 'supabase/functions/**/*.test.ts'],
          setupFiles: ['src/test/setup.ts'],
        },
      },
      {
        // Everything else runs without src/data, which mockData.ts stands in for.
        extends: true,
        test: {
          name: 'screens',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/data/**'],
          setupFiles: ['src/test/setup.ts', 'src/test/mockData.ts'],
        },
      },
    ],
    coverage: {
      include: ['src/**/*.{ts,tsx}', 'supabase/functions/*/tell.ts'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'],
      thresholds: { statements: 90, branches: 85, functions: 90, lines: 90 },
    },
  },
});
