/**
 * The HTTP app: the read API under /api and, when staticDir is given, the built SPA.
 *
 *   GET /api/health                         database reachable + the latest ETL run (503 if down)
 *   GET /api/dataset                        the default project's dataset
 *   GET /api/projects/:lottery/dataset      { meta, rows: RawRow[], source } for one lottery
 *   GET /api/notes, /api/projects/:lottery/notes
 *                                           { kinds: [{ code, label }],
 *                                             notes: [{ building, unit, code, appliesToPlanType, readOnly, value }] }
 *   GET /api/preferred-views                config/preferred-views.json as-is (re-read every request;
 *                                           500 when missing or not JSON; the SPA validates it)
 *   PUT /api/projects/:lottery/apartments/:building/:unit/notes/:code
 *                                           body { checked, appliesToPlanType } →
 *                                           { planType, notes } (that note on the whole plan type)
 *                                           404 unknown apartment or note, 409 the change would
 *                                           touch a locked note (apartment_note.is_read_only)
 *
 * The notes are the only data the API writes (see data/layer/notes.mjs for the rules).
 *
 * The dataset has the shape of the old apartments.data.ts (META + RAW), so the site builds it
 * with the same buildDataset(). It carries an ETag; with Cache-Control: no-cache the browser
 * revalidates on every load, so an ETL rerun shows up on the next page load.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, relative } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { NoteNotFoundError, NoteReadOnlyError, validateNoteChange } from '../data/layer/notes.mjs';

/** A note change is two booleans; anything much larger is not one. */
const MAX_NOTE_BODY = 1024;

/** A leading byte-order mark (e.g. saved by Notepad), which is not JSON. */
const BOM = new RegExp(`^${String.fromCharCode(0xfeff)}`);

/** @param {unknown} e */
const message = (e) => (e instanceof Error ? e.message : String(e));

/**
 * A hash of the whole response, so the browser refetches after an ETL rerun and also after a
 * code change that alters the payload (e.g. a new RawRow element) with the same data loaded.
 *
 * @param {import('../data/layer/rawRows.mjs').DatasetPayload} payload
 */
export const etagOf = (payload) =>
  `"${createHash('sha256').update(JSON.stringify(payload)).digest('base64url').slice(0, 27)}"`;

/**
 * @param {{ repository: import('./repository.mjs').ApartmentRepository, staticDir?: string | null, preferredViewsFile?: string | null, log?: (msg: string) => void }} options
 */
export function createApp({
  repository,
  staticDir = null,
  preferredViewsFile = null,
  log = console.error,
}) {
  const app = new Hono();

  app.get('/api/health', async (c) => {
    try {
      const { lastRun } = await repository.health();
      return c.json({ status: 'ok', source: repository.source, lastRun });
    } catch (e) {
      log(`health: ${message(e)}`);
      return c.json({ status: 'error', source: repository.source, error: message(e) }, 503);
    }
  });

  /**
   * @param {import('hono').Context} c
   * @param {number} lottery
   */
  async function dataset(c, lottery) {
    if (!Number.isInteger(lottery) || lottery <= 0)
      return c.json({ error: 'Invalid lottery number' }, 400);
    let payload;
    try {
      payload = await repository.getDataset(lottery);
    } catch (e) {
      log(`dataset ${lottery}: ${message(e)}`);
      return c.json({ error: 'The database is unavailable' }, 503);
    }
    if (!payload) return c.json({ error: `No project with lottery ${lottery}` }, 404);
    const etag = etagOf(payload);
    c.header('ETag', etag);
    c.header('Cache-Control', 'no-cache');
    if (c.req.header('If-None-Match') === etag) return c.body(null, 304);
    return c.json(payload);
  }

  app.get('/api/dataset', (c) => dataset(c, repository.defaultLottery));
  app.get('/api/projects/:lottery/dataset', (c) => dataset(c, Number(c.req.param('lottery'))));

  /**
   * @param {import('hono').Context} c
   * @param {number} lottery
   */
  async function notes(c, lottery) {
    if (!Number.isInteger(lottery) || lottery <= 0)
      return c.json({ error: 'Invalid lottery number' }, 400);
    c.header('Cache-Control', 'no-store');
    try {
      return c.json(await repository.getNotes(lottery));
    } catch (e) {
      log(`notes ${lottery}: ${message(e)}`);
      return c.json({ error: 'The notes are unavailable' }, 503);
    }
  }

  app.get('/api/notes', (c) => notes(c, repository.defaultLottery));
  app.get('/api/projects/:lottery/notes', (c) => notes(c, Number(c.req.param('lottery'))));

  const noteBodyLimit = bodyLimit({
    maxSize: MAX_NOTE_BODY,
    onError: (c) => c.json({ error: 'The body is too large' }, 413),
  });
  app.put(
    '/api/projects/:lottery/apartments/:building/:unit/notes/:code',
    noteBodyLimit,
    async (c) => {
      c.header('Cache-Control', 'no-store');
      // JSON only: this also rejects plain cross-site form posts, which cannot send it.
      if (!/^application\/json\b/i.test(c.req.header('Content-Type') ?? ''))
        return c.json({ error: 'Send the body as application/json' }, 415);
      const text = await c.req.text();
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        return c.json({ error: 'The body is not valid JSON' }, 400);
      }
      const checked = validateNoteChange(
        {
          lottery: c.req.param('lottery'),
          building: c.req.param('building'),
          unit: c.req.param('unit'),
          code: c.req.param('code'),
        },
        body,
      );
      if (!checked.ok) return c.json({ error: checked.error }, 400);
      try {
        return c.json(await repository.changeNote(checked.change));
      } catch (e) {
        if (e instanceof NoteNotFoundError) return c.json({ error: e.message }, 404);
        if (e instanceof NoteReadOnlyError) return c.json({ error: e.message }, 409);
        log(`note change: ${message(e)}`);
        return c.json({ error: 'The note was not saved: the database is unavailable' }, 503);
      }
    },
  );
  // Read on every request, so an edit of the file shows up on the next page load.
  app.get('/api/preferred-views', async (c) => {
    c.header('Cache-Control', 'no-store');
    if (!preferredViewsFile) return c.json({ error: 'No preferred-views file is configured' }, 404);
    let text;
    try {
      text = await readFile(preferredViewsFile, 'utf8');
    } catch (e) {
      log(`preferred views: ${message(e)}`);
      return c.json({ error: `Cannot read ${basename(preferredViewsFile)}` }, 500);
    }
    try {
      // A BOM (e.g. saved by Notepad) is not JSON.
      return c.json(JSON.parse(text.replace(BOM, '')));
    } catch (e) {
      return c.json(
        { error: `${basename(preferredViewsFile)} is not valid JSON: ${message(e)}` },
        500,
      );
    }
  });

  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

  if (staticDir) {
    // serveStatic resolves `root` against the working directory.
    const root = relative(process.cwd(), staticDir) || '.';
    app.use('/*', serveStatic({ root }));
    // Client-side routes (/my-list, /data, …) get the SPA shell.
    app.get('*', serveStatic({ root, path: 'index.html' }));
  }
  return app;
}
