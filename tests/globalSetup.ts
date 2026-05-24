import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { execSync } from 'child_process';

let container: PostgreSqlContainer | undefined;

export async function setup() {
  process.env.NODE_ENV = 'test';
  process.env.RATE_LIMIT_ENABLED = 'false';

  if (!process.env.DATABASE_URL) {
    container = await new PostgreSqlContainer('postgres:16-alpine').start();
    process.env.DATABASE_URL = container.getConnectionUri();
  }

  execSync('npx prisma migrate deploy', {
    env: { ...process.env },
    stdio: 'inherit',
  });
}

export async function teardown() {
  if (container) {
    await container.stop();
  }
}
