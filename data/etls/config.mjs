/**
 * ETL settings from environment variables, optionally loaded from data/etls/.env (git-ignored;
 * copy .env.example). Variables already set in the environment win over the file.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ENV_FILE = fileURLToPath(new URL('./.env', import.meta.url));
export const DEFAULT_WORKBOOK = fileURLToPath(
  new URL('../files/Almogim_Prices_rev1.xlsx', import.meta.url),
);
/** Balcony directions merged into the apartments (core/balconies.mjs); skipped if missing. */
export const DEFAULT_BALCONIES = fileURLToPath(
  new URL('../files/balcony_directions.csv', import.meta.url),
);

/** Air directions merged into the apartments (core/airDirections.mjs); skipped if missing. */
export const DEFAULT_AIR_DIRECTIONS = fileURLToPath(
  new URL('../files/almogim_2181_air_directions_v.csv', import.meta.url),
);

/** Apartments whose balcony is above the ramp (core/aboveRamp.mjs); skipped if missing. */
export const DEFAULT_RAMP = fileURLToPath(new URL('../files/almogim_ramp.xlsx', import.meta.url));

/** Sold apartments (core/sold.mjs); skipped if missing. */
export const DEFAULT_SOLD = fileURLToPath(new URL('../files/דירות_נמכרו.csv', import.meta.url));

/** Parking spots of every apartment (core/parking.mjs); skipped if missing. */
export const DEFAULT_PARKING = fileURLToPath(
  new URL('../files/parking/parking_info.csv', import.meta.url),
);

/** @param {NodeJS.ProcessEnv} [env] */
export function loadConfig(env = process.env) {
  if (env === process.env && existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
  return {
    target: env.ETL_TARGET ?? 'mysql',
    workbook: env.ETL_WORKBOOK ?? DEFAULT_WORKBOOK,
    /** Empty ETL_BALCONIES turns the CSV off. */
    balconies: env.ETL_BALCONIES ?? DEFAULT_BALCONIES,
    /** Empty ETL_AIR_DIRECTIONS turns the CSV off. */
    airDirections: env.ETL_AIR_DIRECTIONS ?? DEFAULT_AIR_DIRECTIONS,
    /** Empty ETL_RAMP turns the ramp workbook off. */
    ramp: env.ETL_RAMP ?? DEFAULT_RAMP,
    /** Empty ETL_SOLD turns the sold CSV off. */
    sold: env.ETL_SOLD ?? DEFAULT_SOLD,
    /** Empty ETL_PARKING turns the parking CSV off. */
    parking: env.ETL_PARKING ?? DEFAULT_PARKING,
    /** One block per adapter, passed to its factory as-is. */
    adapters: {
      mysql: {
        host: env.MYSQL_HOST ?? '127.0.0.1',
        port: Number(env.MYSQL_PORT ?? 3306),
        user: env.MYSQL_USER ?? 'root',
        password: env.MYSQL_PASSWORD ?? '',
        database: env.MYSQL_DATABASE ?? 'appartment_analyzer',
      },
      memory: {},
    },
  };
}
