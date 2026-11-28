/**
 * `npm run etl:test:mysql`: runs the server-side tests (ETL, data layer, read API) including the
 * ones that need MySQL (cross-platform way to set ETL_TEST_MYSQL=1). Needs the server from
 * data/etls/.env, and the read-only user from server/.env.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const vitest = fileURLToPath(new URL('../../node_modules/vitest/vitest.mjs', import.meta.url));
const { status } = spawnSync(process.execPath, [vitest, 'run', '--project', 'node'], {
  stdio: 'inherit',
  env: { ...process.env, ETL_TEST_MYSQL: '1' },
});
process.exit(status ?? 1);
