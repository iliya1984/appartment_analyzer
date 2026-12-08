/**
 * The API on the real MySQL database, as the user from server/.env (aa_api: reads everything,
 * writes apartment_note only). Runs only with ETL_TEST_MYSQL=1 (`npm run etl:test:mysql`).
 * It reads, and writes only a probe note for a lottery that does not exist (removed again).
 */
import mysql from 'mysql2/promise';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTarget } from '../../data/layer/adapters/index.mjs';
import { NOTE_KINDS } from '../../data/layer/noteKinds.mjs';
import { createApp } from '../app.mjs';
import { loadConfig } from '../config.mjs';
import { createRepository } from '../repository.mjs';

const enabled = process.env.ETL_TEST_MYSQL === '1';
// {} instead of process.env: the ETL tests may have loaded the ETL's (write) user into process.env.
const config = loadConfig({});

describe.runIf(enabled)('API on MySQL (aa_api user)', () => {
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
    // The workbook columns + balcony direction + number of air directions + the two parking
    // spots and their level.
    expect(body.rows[0]).toHaveLength(20);
    expect(body.rows.some((r) => ['N', 'E', 'S', 'W'].includes(r[15]))).toBe(true);
    expect(body.rows.some((r) => typeof r[16] === 'number')).toBe(true);
    expect(body.rows.some((r) => typeof r[17] === 'number' && /^-d/.test(r[19]))).toBe(true);
    expect((await app.request('/api/health')).status).toBe(200);
  });

  it('serves the notes, and answers 404 for a note on an unknown apartment', async () => {
    const res = await app.request('/api/notes');
    expect(res.status).toBe(200);
    const body = await res.json();
    // The catalogue as the last ETL run upserted it (run `npm run etl` after adding a kind).
    expect(body.kinds.map((k) => k.code)).toEqual(
      NOTE_KINDS.filter((k) => k.active).map((k) => k.code),
    );
    expect(Array.isArray(body.notes)).toBe(true);
    const put = await app.request(
      `/api/projects/${config.lottery}/apartments/ZZ9/9999/notes/view_type`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checked: true, appliesToPlanType: false }),
      },
    );
    expect(put.status).toBe(404);
  });

  it('may write apartment_note, and nothing else', async () => {
    const conn = await mysql.createConnection({ ...config.adapters.mysql });
    const probe =
      "lottery_no = 0 AND building_code = 'ZZ' AND unit_no = 0 AND note_code = 'view_type'";
    try {
      await conn.query(
        "INSERT INTO apartment_note (lottery_no, building_code, unit_no, note_code, applies_to_plan_type, plan_type, updated_at) VALUES (0, 'ZZ', 0, 'view_type', false, 'probe', NOW(3))",
      );
      await conn.query(`UPDATE apartment_note SET applies_to_plan_type = true WHERE ${probe}`);
      await conn.query(`DELETE FROM apartment_note WHERE ${probe}`);
      await expect(
        conn.query("UPDATE note_kind SET label = 'x' WHERE code = 'none'"),
      ).rejects.toMatchObject({ code: 'ER_TABLEACCESS_DENIED_ERROR' });
      await expect(conn.query('DELETE FROM apartment WHERE lottery_no = 0')).rejects.toMatchObject({
        code: 'ER_TABLEACCESS_DENIED_ERROR',
      });
    } finally {
      await conn.query(`DELETE FROM apartment_note WHERE ${probe}`).catch(() => {});
      await conn.end();
    }
  });

  it('cannot change the ETL data', async () => {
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
