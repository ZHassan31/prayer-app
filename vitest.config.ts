import { defineConfig } from 'vitest/config';

/**
 * Node environment only: every test so far targets the pure helpers in
 * `src/lib`, which never touch the DOM. Component tests would need jsdom.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});