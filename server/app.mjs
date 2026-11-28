/**
 * The HTTP app: the read API under /api and, when staticDir is given, the built SPA.
 *
 *   GET /api/health                         database reachable + the latest ETL run (503 if down)
 *   GET /api/dataset                        the default project's dataset
 *   GET /api/projects/:lottery/dataset      { meta, rows: RawRow[], source } for one lottery
 *
 * The dataset has the shape of the old apartments.data.ts (META + RAW), so the site builds it
 * with the same buildDataset(). It carries an ETag; with Cache-Control: no-cache the browser
 * revalidates on every load, so an ETL rerun shows up on the next page load.
 */
import { relative } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';

/** @param {unknown} e */
const message = (e) => (e instanceof Error ? e.message : String(e));

/** @param {import('../data/layer/rawRows.mjs').DatasetPayload} payload */
export const etagOf = (payload) =>
  `"${payload.source.sourceSha256.slice(0, 16)}-${Date.parse(payload.source.loadedAt).toString(36)}"`;

/**
 * @param {{ repository: import('./repository.mjs').ApartmentRepository, staticDir?: string | null, log?: (msg: string) => void }} options
 */
export function createApp({ repository, staticDir = null, log = console.error }) {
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
