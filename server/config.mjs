/**
 * Read API settings: environment variables, falling back to server/.env (git-ignored; copy
 * .env.example). Variables set in the environment win over the file. The file is parsed into a
 * plain object, so process.env is never modified.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export const ENV_FILE = fileURLToPath(new URL('./.env', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** @param {Record<string, string | undefined>} [env] */
export function loadConfig(env = process.env, envFile = ENV_FILE) {
  const file = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
  /** @param {string} key */
  const get = (key) => env[key] ?? file[key];
  return {
    port: Number(get('API_PORT') ?? 8787),
    /** Data adapter to read from (data/layer/adapters): mysql, or memory for e2e/CI. */
    source: get('API_SOURCE') ?? 'mysql',
    /** The project served at /api/dataset. */
    lottery: Number(get('API_LOTTERY') ?? 2181),
    /** The memory source loads this workbook through the ETL at start-up. */
    seedWorkbook: resolve(ROOT, get('API_SEED_WORKBOOK') ?? 'fixtures/Almogim_Prices_rev1.xlsx'),
    /** …and merges these balcony directions into it (frozen copy of data/files/balcony_directions.csv). */
    seedBalconies: resolve(ROOT, get('API_SEED_BALCONIES') ?? 'fixtures/balcony_directions.csv'),
    /** …and these air directions (frozen copy of data/files/almogim_2181_air_directions_v.csv). */
    seedAirDirections: resolve(
      ROOT,
      get('API_SEED_AIR_DIRECTIONS') ?? 'fixtures/air_directions.csv',
    ),
    /** …and the ramp workbook (frozen copy of data/files/almogim_ramp.xlsx). */
    seedRamp: resolve(ROOT, get('API_SEED_RAMP') ?? 'fixtures/almogim_ramp.xlsx'),
    /** …and the parking spots (frozen copy of data/files/parking/parking_info.csv). */
    seedParking: resolve(ROOT, get('API_SEED_PARKING') ?? 'fixtures/parking_info.csv'),
    /** The preferred-apartments views, served at /api/preferred-views (read on every request). */
    preferredViews: resolve(ROOT, get('API_PREFERRED_VIEWS') ?? 'config/preferred-views.json'),
    /** The built SPA, served next to the API. */
    staticDir: resolve(ROOT, get('API_STATIC_DIR') ?? 'dist'),
    /** One block per adapter, passed to its factory as-is. */
    adapters: {
      mysql: {
        host: get('MYSQL_HOST') ?? '127.0.0.1',
        port: Number(get('MYSQL_PORT') ?? 3306),
        // aa_api: SELECT on everything, INSERT/UPDATE/DELETE on apartment_note only.
        user: get('MYSQL_USER') ?? 'aa_api',
        password: get('MYSQL_PASSWORD') ?? '',
        database: get('MYSQL_DATABASE') ?? 'appartment_analyzer',
      },
      memory: {},
    },
  };
}
