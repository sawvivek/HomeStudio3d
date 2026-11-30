import { execSync } from 'node:child_process';

function run(command, extraEnv = {}) {
  execSync(command, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

run('npx prisma generate');

const dbUrl =
  process.env.DATABASE_URL ??
  process.env.POSTGRES_PRISMA_URL ??
  process.env.POSTGRES_URL ??
  process.env.STORAGE_DATABASE_URL ??
  process.env.STORAGE_URL ??
  '';
const directUrl =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.STORAGE_DATABASE_URL_UNPOOLED ??
  dbUrl;

const isValidCloudUrl =
  (dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://')) &&
  !dbUrl.includes('localhost') &&
  !dbUrl.includes('127.0.0.1') &&
  !dbUrl.includes('PASTE_') &&
  !dbUrl.includes('REPLACE_');

if (isValidCloudUrl) {
  console.log('Cloud PostgreSQL detected — applying Prisma migrations and idempotent seed...');
  run('npx prisma migrate deploy', { DATABASE_URL: directUrl });
  run('npx tsx prisma/seed.ts', { DATABASE_URL: dbUrl });
} else {
  console.log('Skipping remote migrate/seed (no cloud DATABASE_URL detected in build environment).');
}
