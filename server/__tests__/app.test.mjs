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
  FIXTURE_BALCONIES,
  FIXTURE_WORKBOOK,
  realSheets,
  workbookBuffer,
} from '../../data/etls/__tests__/helpers.mjs';
import { runEtl } from '../../data/etls/core/pipeline.mjs';
import { APARTMENTS_SHEET } from '../../data/etls/core/transform.mjs';
import { createTarget } from '../../data/layer/adapters/index.mjs';
import { NoteReadOnlyError } from '../../data/layer/notes.mjs';
import { createApp } from '../app.mjs';
import { loadConfig } from '../config.mjs';
import { createRepository } from '../repository.mjs';

const quiet = () => {};

/** @param {{ balconies?: boolean }} [options] without balconies the ETL computes no view_type notes */
async function loadedMemory({ balconies = true } = {}) {
  const adapter = await createTarget('memory');
  await runEtl({
    file: FIXTURE_WORKBOOK,
    balconyFile: balconies ? FIXTURE_BALCONIES : undefined,
    target: adapter,
  });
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
    // The workbook columns, plus the balcony direction from the CSV (16th, null when unknown).
    expect(body.rows.map((r) => r.slice(0, 15))).toEqual(RAW);
    const dir = new Map(body.rows.map((r) => [`${r[0]}-${r[2]}`, r[15]]));
    expect([dir.get('A1-1'), dir.get('A1-2'), dir.get('A1-4'), dir.get('D15-1')]).toEqual([
      'N',
      'W',
      'S',
      null,
    ]);
    expect(body.rows.filter((r) => r[15] !== null)).toHaveLength(392);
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

describe('notes API (memory adapter)', () => {
  /** @type {import('hono').Hono} */
  let app;
  // D15 has the T-T5C apartments (12 in the fixture).
  const t5c = RAW.filter((r) => r[3] === 'T-T5C');
  const [first, second] = t5c;
  if (!first || !second) throw new Error('fixture has no T-T5C apartments');
  const url = (r, code = 'garbage_chute') =>
    `/api/projects/2181/apartments/${r[0]}/${r[2]}/notes/${code}`;
  const put = (path, body, headers = { 'Content-Type': 'application/json' }) =>
    app.request(path, { method: 'PUT', headers, body: JSON.stringify(body) });
  /** Every load computes the read-only building height and garden notes; these tests look at the others. */
  const COMPUTED = ['building_height', 'garden_apartment'];
  const userNotes = (notes) => notes.filter((n) => !COMPUTED.includes(n.code));
  const getNotes = async (a = app) =>
    userNotes((await (await a.request('/api/notes')).json()).notes);

  beforeAll(async () => {
    app = createApp({
      repository: createRepository(await loadedMemory({ balconies: false }), {
        defaultLottery: 2181,
      }),
      log: quiet,
    });
  });

  it('lists the note kinds and starts with no notes, uncached', async () => {
    const res = await app.request('/api/notes');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.kinds).toEqual([
      { code: 'garbage_chute', label: 'פיר אשפה צמוד לדירה' },
      { code: 'view_type', label: 'סוג נוף' },
      { code: 'air_directions', label: 'מספר כיווני אוויר' },
      { code: 'building_height', label: 'גובה בניין' },
      { code: 'garden_apartment', label: 'דירת גן' },
      { code: 'above_ramp', label: 'מעל רמפה' },
      { code: 'sold', label: 'נמכר' },
    ]);
    expect(userNotes(body.notes)).toEqual([]);
    expect((await app.request('/api/projects/2181/notes')).status).toBe(200);
    expect((await app.request('/api/projects/abc/notes')).status).toBe(400);
  });

  it('saves a note on one apartment and serves it back', async () => {
    const res = await put(url(first, 'view_type'), { checked: true, appliesToPlanType: false });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      planType: 'T-T5C',
      notes: [
        {
          building: first[0],
          unit: first[2],
          code: 'view_type',
          appliesToPlanType: false,
          readOnly: false,
          value: null,
        },
      ],
    });
    const notes = await getNotes();
    expect(notes).toEqual([
      {
        building: first[0],
        unit: first[2],
        code: 'view_type',
        appliesToPlanType: false,
        readOnly: false,
        value: null,
      },
    ]);
    await put(url(first, 'view_type'), { checked: false, appliesToPlanType: false });
    expect(await getNotes()).toEqual([]);
  });

  it('a type-wide change answers with every apartment of the type', async () => {
    const on = await (await put(url(second), { checked: true, appliesToPlanType: true })).json();
    expect(on.planType).toBe('T-T5C');
    expect(on.notes).toHaveLength(t5c.length);
    expect(on.notes.every((n) => n.appliesToPlanType)).toBe(true);
    const notes = await getNotes();
    expect(notes).toHaveLength(t5c.length);

    // Unchecking the type box on `first` keeps the note there only.
    const own = await (await put(url(first), { checked: true, appliesToPlanType: false })).json();
    expect(own.notes).toEqual([
      {
        building: first[0],
        unit: first[2],
        code: 'garbage_chute',
        appliesToPlanType: false,
        readOnly: false,
        value: null,
      },
    ]);
    await put(url(first), { checked: false, appliesToPlanType: false });
  });

  it('rejects bad input', async () => {
    const ok = { checked: true, appliesToPlanType: false };
    expect((await put(url(first), ok, { 'Content-Type': 'text/plain' })).status).toBe(415);
    expect((await put(url(first), ok, {})).status).toBe(415);
    expect(
      (
        await app.request(url(first), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: '{not json',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await app.request(url(first), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...ok, pad: 'x'.repeat(2000) }),
        })
      ).status,
    ).toBe(413);
    expect((await put(url(first), { checked: false, appliesToPlanType: true })).status).toBe(400);
    expect((await put(url(first), { checked: 1, appliesToPlanType: false })).status).toBe(400);
    expect((await put(url(first, 'Bad-Code'), ok)).status).toBe(400);
    expect((await put('/api/projects/2181/apartments/D15/0/notes/view_type', ok)).status).toBe(400);
    expect((await put('/api/projects/2181/apartments/D15/999/notes/view_type', ok)).status).toBe(
      404,
    );
    expect((await put(url(first, 'no_such_note'), ok)).status).toBe(404);
    expect((await put('/api/projects/999/apartments/D15/1/notes/view_type', ok)).status).toBe(404);
    expect(await getNotes()).toEqual([]);
  });

  it('answers 409 when the change would touch a read-only note', async () => {
    const repository = createRepository(await loadedMemory({ balconies: false }), {
      defaultLottery: 2181,
    });
    repository.changeNote = async () => {
      throw new NoteReadOnlyError('Note "view_type" is read-only on D15-1');
    };
    const locked = createApp({ repository, log: quiet });
    const res = await locked.request(url(first, 'view_type'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked: false, appliesToPlanType: false }),
    });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'Note "view_type" is read-only on D15-1' });
  });

  it('keeps the notes over an ETL rerun', async () => {
    const adapter = await loadedMemory({ balconies: false });
    const own = createApp({
      repository: createRepository(adapter, { defaultLottery: 2181 }),
      log: quiet,
    });
    await own.request(url(first), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked: true, appliesToPlanType: true }),
    });
    await runEtl({ file: FIXTURE_WORKBOOK, target: adapter });
    const notes = await getNotes(own);
    expect(notes).toHaveLength(t5c.length);
  });

  it('serves the view type the ETL computed: one read-only note per apartment, with its value', async () => {
    const computed = createApp({
      repository: createRepository(await loadedMemory(), { defaultLottery: 2181 }),
      log: quiet,
    });
    const notes = await getNotes(computed);
    expect(notes).toHaveLength(RAW.length);
    expect(notes.every((n) => n.code === 'view_type' && n.readOnly)).toBe(true);
    const value = new Map(notes.map((n) => [`${n.building}-${n.unit}`, n.value]));
    expect(new Set(value.values())).toEqual(new Set(['נוף פתוח', 'נוף לים', 'נוף רגיל']));
    expect(value.get('D15-1')).toBe('נוף רגיל');
    // The site cannot change them.
    const res = await computed.request('/api/projects/2181/apartments/D15/1/notes/view_type', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked: false, appliesToPlanType: false }),
    });
    expect(res.status).toBe(409);
  });

  it('serves the building height: read-only, high in A1 / A7 and low elsewhere', async () => {
    const { notes } = await (await app.request('/api/notes')).json();
    const heights = notes.filter((n) => n.code === 'building_height');
    expect(heights).toHaveLength(RAW.length);
    expect(heights.every((n) => n.readOnly && !n.appliesToPlanType)).toBe(true);
    for (const n of heights)
      expect(n.value).toBe(['A1', 'A7'].includes(n.building) ? 'בניין גבוה' : 'בניין נמוך');
    const res = await put(url(first, 'building_height'), {
      checked: false,
      appliesToPlanType: false,
    });
    expect(res.status).toBe(409);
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
    expect((await app.request('/api/notes')).status).toBe(503);
    expect(
      (
        await app.request('/api/projects/2181/apartments/D15/1/notes/view_type', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ checked: true, appliesToPlanType: false }),
        })
      ).status,
    ).toBe(503);
    const health = await app.request('/api/health');
    expect(health.status).toBe(503);
    expect((await health.json()).error).toMatch(/ECONNREFUSED/);
    expect(log).toHaveBeenCalled();

    bringUp();
    expect((await app.request('/api/health')).status).toBe(200);
    expect((await app.request('/api/dataset')).status).toBe(404); // reachable, no such project
    expect(adapter.open).toHaveBeenCalledTimes(5); // retried after each failure, then kept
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
    expect(loadConfig({}, join(tmpdir(), 'missing.env')).adapters.mysql.user).toBe('aa_api');
  });
});

describe('GET /api/preferred-views', () => {
  /** @type {string} */
  let dir;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'aa-views-'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const appWith = async (/** @type {string | null} */ file) =>
    createApp({
      repository: createRepository(await createTarget('memory'), { defaultLottery: 2181 }),
      preferredViewsFile: file,
      log: quiet,
    });

  it('serves the file as-is, re-read on every request (BOM tolerated)', async () => {
    const file = join(dir, 'views.json');
    writeFileSync(file, JSON.stringify({ views: [{ id: 'a', label: 'A' }] }));
    const app = await appWith(file);
    const res = await app.request('/api/preferred-views');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ views: [{ id: 'a', label: 'A' }] });
    writeFileSync(file, `${String.fromCharCode(0xfeff)}${JSON.stringify({ views: [] })}`);
    expect(await (await app.request('/api/preferred-views')).json()).toEqual({ views: [] });
  });

  it('answers 500 for a missing file or invalid JSON, 404 when none is configured', async () => {
    const bad = join(dir, 'bad.json');
    writeFileSync(bad, '{ "views": [ ');
    const invalid = await (await appWith(bad)).request('/api/preferred-views');
    expect(invalid.status).toBe(500);
    expect((await invalid.json()).error).toMatch(/bad\.json is not valid JSON/);
    expect(
      (await (await appWith(join(dir, 'none.json'))).request('/api/preferred-views')).status,
    ).toBe(500);
    expect((await (await appWith(null)).request('/api/preferred-views')).status).toBe(404);
  });

  it('the default config points at config/preferred-views.json', () => {
    expect(loadConfig({}, join(dir, 'no.env')).preferredViews).toMatch(
      /config[/\\]preferred-views\.json$/,
    );
  });
});
