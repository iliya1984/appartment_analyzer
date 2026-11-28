/**
 * The read API on the in-memory adapter, loaded through the real ETL pipeline from the frozen
 * workbook. Covers the response shape, caching, errors and the SPA fallback.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { META, RAW } from '../../src/test/fixtures/apartments.fixture';
import {
  FIXTURE_WORKBOOK,
  realSheets,
  workbookBuffer,
} from '../../data/etls/__tests__/helpers.mjs';
import { runEtl } from '../../data/etls/core/pipeline.mjs';
import { APARTMENTS_SHEET } from '../../data/etls/core/transform.mjs';
import { createTarget } from '../../data/layer/adapters/index.mjs';
import { createApp } from '../app.mjs';
import { loadConfig } from '../config.mjs';
import { createRepository } from '../repository.mjs';

const quiet = () => {};

async function loadedMemory() {
  const adapter = await createTarget('memory');
  await runEtl({ file: FIXTURE_WORKBOOK, target: adapter });
  return adapter;
}

describe('read API (memory adapter)', () => {
  /** @type {import('hono').Hono} */
  let app;
  let adapter;

  beforeAll(async () => {
    adapter = await loadedMemory();
    app = createApp({
      repository: createRepository(adapter, { defaultLottery: 2181 }),
      log: quiet,
    });
  });

  it('serves the dataset in the shape of the old apartments.data.ts, row for row', async () => {
    const res = await app.request('/api/dataset');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    const body = await res.json();
    expect(body.rows).toEqual(RAW);
    expect(body.meta).toEqual({ ...META, file: 'Almogim_Prices_rev1.xlsx' });
    expect(body.source).toMatchObject({
      city: 'חיפה',
      compoundNo: 73438,
      sourceFile: 'Almogim_Prices_rev1.xlsx',
    });
    expect(body.source.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('serves a lottery by number, 404 for an unknown one, 400 for a bad one', async () => {
    const ok = await app.request('/api/projects/2181/dataset');
    expect((await ok.json()).rows).toHaveLength(406);
    expect((await app.request('/api/projects/999/dataset')).status).toBe(404);
    expect((await app.request('/api/projects/abc/dataset')).status).toBe(400);
    expect((await app.request('/api/projects/-1/dataset')).status).toBe(400);
    expect((await app.request('/api/nothing')).status).toBe(404);
  });

  it('revalidates with an ETag: 304 while unchanged, a new ETag after an ETL rerun', async () => {
    const first = await app.request('/api/dataset');
    const etag = first.headers.get('etag');
    expect(etag).toBeTruthy();
    expect(first.headers.get('cache-control')).toBe('no-cache');
    const again = await app.request('/api/dataset', {
      headers: { 'If-None-Match': /** @type {string} */ (etag) },
    });
    expect(again.status).toBe(304);

    // Edit the workbook (a new price) and rerun the ETL into the same adapter.
    const sheets = realSheets();
    const header = sheets[APARTMENTS_SHEET][0];
    const priceCol = header.findIndex((h) => String(h).startsWith('מחיר דירה'));
    sheets[APARTMENTS_SHEET][1][priceCol] = 1_999_999;
    await runEtl({
      buffer: workbookBuffer(sheets),
      fileName: 'Almogim_Prices_rev2.xlsx',
      target: adapter,
    });

    const after = await app.request('/api/dataset', {
      headers: { 'If-None-Match': /** @type {string} */ (etag) },
    });
    expect(after.status).toBe(200);
    expect(after.headers.get('etag')).not.toBe(etag);
    const body = await after.json();
    expect(body.rows[0][12]).toBe(1_999_999);
    expect(body.meta.file).toBe('Almogim_Prices_rev2.xlsx');
  });

  it('reports health with the latest ETL run', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      status: 'ok',
      source: 'memory',
      lastRun: { status: 'success', apartments: 406 },
    });
  });
});

describe('read API when the database is down', () => {
  const failing = () => {
    let up = false;
    const adapter = {
      name: 'mysql',
      open: vi.fn(async () => {
        if (!up) throw new Error('connect ECONNREFUSED 127.0.0.1:3306');
      }),
      readProject: vi.fn(async () => null),
      listRuns: vi.fn(async () => []),
      close: vi.fn(async () => {}),
    };
    return { adapter, bringUp: () => (up = true) };
  };

  it('answers 503 and recovers once the database is back', async () => {
    const { adapter, bringUp } = failing();
    const log = vi.fn();
    const app = createApp({
      repository: createRepository(/** @type {any} */ (adapter), { defaultLottery: 2181 }),
      log,
    });
    expect((await app.request('/api/dataset')).status).toBe(503);
    const health = await app.request('/api/health');
    expect(health.status).toBe(503);
    expect((await health.json()).error).toMatch(/ECONNREFUSED/);
    expect(log).toHaveBeenCalled();

    bringUp();
    expect((await app.request('/api/health')).status).toBe(200);
    expect((await app.request('/api/dataset')).status).toBe(404); // reachable, no such project
    expect(adapter.open).toHaveBeenCalledTimes(3); // retried after each failure, then kept
  });
});

describe('serving the built site', () => {
  let dir;
  let app;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'aa-dist-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>shell</title>');
    writeFileSync(join(dir, 'assets', 'app.js'), 'console.log(1)');
    app = createApp({
      repository: createRepository(await loadedMemory(), { defaultLottery: 2181 }),
      staticDir: dir,
      log: quiet,
    });
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('serves files, the SPA shell for client routes, and still the API', async () => {
    expect(await (await app.request('/assets/app.js')).text()).toBe('console.log(1)');
    expect(await (await app.request('/')).text()).toContain('shell');
    expect(await (await app.request('/my-list')).text()).toContain('shell');
    expect((await app.request('/api/dataset')).headers.get('content-type')).toMatch(/json/);
  });
});

describe('server config', () => {
  it('reads defaults, the env file, and lets the environment win', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'aa-env-')), '.env');
    writeFileSync(file, 'API_PORT=9000\nMYSQL_USER=from_file\nMYSQL_PASSWORD=secret\n');
    const c = loadConfig({ MYSQL_USER: 'from_env' }, file);
    expect(c).toMatchObject({ port: 9000, source: 'mysql', lottery: 2181 });
    expect(c.adapters.mysql).toMatchObject({ user: 'from_env', password: 'secret' });
    expect(loadConfig({}, join(tmpdir(), 'missing.env')).adapters.mysql.user).toBe('aa_reader');
  });
});
