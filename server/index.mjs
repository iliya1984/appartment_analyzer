/**
 * Starts the site: the read API (/api, from the database) and the built SPA (dist/).
 *
 *   npm run build && npm run serve      → http://localhost:8787
 *
 * API_SOURCE=memory loads API_SEED_WORKBOOK through the ETL into the in-memory adapter at
 * start-up (e2e and CI, where there is no MySQL). See server/.env.example.
 */
import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { runEtl } from '../data/etls/core/pipeline.mjs';
import { createTarget } from '../data/layer/adapters/index.mjs';
import { createApp } from './app.mjs';
import { loadConfig } from './config.mjs';
import { createRepository } from './repository.mjs';

const config = loadConfig();
const adapter = await createTarget(config.source, config.adapters[config.source]);
if (config.source === 'memory')
  await runEtl({
    file: config.seedWorkbook,
    balconyFile: config.seedBalconies,
    airFile: config.seedAirDirections,
    rampFile: config.seedRamp,
    parkingFile: config.seedParking,
    target: adapter,
  });

const repository = createRepository(adapter, { defaultLottery: config.lottery });
const staticDir = existsSync(config.staticDir) ? config.staticDir : null;
if (!staticDir) console.warn(`No build at ${config.staticDir}: serving the API only.`);

const server = serve(
  {
    fetch: createApp({ repository, staticDir, preferredViewsFile: config.preferredViews }).fetch,
    port: config.port,
  },
  () => {
    const where =
      config.source === 'mysql' ? `mysql:${config.adapters.mysql.database}` : config.source;
    console.log(`Site and API on http://localhost:${config.port} (data: ${where})`);
  },
);

const stop = () => {
  server.close();
  void repository.close().finally(() => process.exit(0));
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
