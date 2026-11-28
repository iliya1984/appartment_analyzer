/**
 * The read API on the real MySQL database, as the read-only user from server/.env.
 * Runs only with ETL_TEST_MYSQL=1 (`npm run etl:test:mysql`). It only reads.
 */
import mysql from 'mysql2/promise';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTarget } from '../../data/layer/adapters/index.mjs';
import { createApp } from '../app.mjs';
import { loadConfig } from '../config.mjs';
import { createRepository } from '../repository.mjs';

const enabled = process.env.ETL_TEST_MYSQL === '1';
// {} instead of process.env: the ETL tests may have loaded the ETL's (write) user into process.env.
const config = loadConfig({});

describe.runIf(enabled)('read API on MySQL (read-only user)', () => {
  let repository;
  let app;

  beforeAll(async () => {
    const adapter = await createTarget('mysql', config.adapters.mysql);
    repository = createRepository(adapter, { defaultLottery: config.lottery });
    app = createApp({ repository, log: () => {} });
  });
  afterAll(() => repository.close());

  it('serves the loaded project from the database', async () => {
    const res = await app.request('/api/dataset');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.meta.lottery).toBe(config.lottery);
    expect(body.rows.length).toBeGreaterThan(0);
    expect(body.rows[0]).toHaveLength(15);
    expect((await app.request('/api/health')).status).toBe(200);
  });

  it('connects as a user that cannot change data', async () => {
    const conn = await mysql.createConnection({
      ...config.adapters.mysql,
    });
    try {
      await expect(conn.query('DELETE FROM etl_run WHERE id = -1')).rejects.toMatchObject({
        code: 'ER_TABLEACCESS_DENIED_ERROR',
      });
      await expect(
        conn.query("INSERT INTO schema_info (name, value) VALUES ('x', 'y')"),
      ).rejects.toMatchObject({ code: 'ER_TABLEACCESS_DENIED_ERROR' });
      await expect(conn.query('CREATE TABLE t_probe (id INT)')).rejects.toMatchObject({
        code: 'ER_TABLEACCESS_DENIED_ERROR',
      });
    } finally {
      await conn.end();
    }
  });

  it('reports a database without the ETL schema clearly', async () => {
    const adapter = await createTarget('mysql', {
      ...config.adapters.mysql,
      database: 'aa_does_not_exist',
    });
    await expect(adapter.open()).rejects.toThrow(/no ETL schema|denied/);
    await adapter.close();
  });
});

describe.skipIf(enabled)('read API on MySQL', () => {
  it.skip('runs with `npm run etl:test:mysql` (needs the MySQL server)', () => {});
});
