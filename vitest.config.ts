import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      RATE_LIMIT_ENABLED: 'false',
    },
    globalSetup: ['./tests/globalSetup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**', 'src/services/**', 'src/mappers/**'],
      thresholds: {
        lines: 75,
        functions: 75,
        branches: 70,
        statements: 75,
      },
    },
  },
});
