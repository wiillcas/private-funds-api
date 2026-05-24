import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      RATE_LIMIT_ENABLED: 'false',
    },
    globalSetup: ['./tests/globalSetup.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
    pool: 'forks',
    poolOptions: {
      forks: { singleFork: true },
    },
    fileParallelism: false,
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
