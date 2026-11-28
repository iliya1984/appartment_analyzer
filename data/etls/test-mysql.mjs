/**
 * `npm run etl:test:mysql`: runs the ETL tests including the MySQL adapter contract
 * (cross-platform way to set ETL_TEST_MYSQL=1). Needs the server from data/etls/.env.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const vitest = fileURLToPath(new URL('../../node_modules/vitest/vitest.mjs', import.meta.url));
const { status } = spawnSync(process.execPath, [vitest, 'run', 'data/etls'], {
  stdio: 'inherit',
  env: { ...process.env, ETL_TEST_MYSQL: '1' },
});
process.exit(status ?? 1);
