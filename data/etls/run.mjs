/**
 * CLI: loads the price workbook into the database.
 *
 *   npm run etl                         default workbook → default target (MySQL)
 *   npm run etl -- path/to/file.xlsx    another workbook
 *   npm run etl -- --dry-run            validate and report only, write nothing
 *   npm run etl -- --recreate           drop and rebuild the ETL tables first
 *   npm run etl -- --target memory      any registered adapter
 *
 * The balcony directions CSV (ETL_BALCONIES, default data/files/balcony_directions.csv) is merged
 * into the apartments when the file exists; so is the air directions CSV (ETL_AIR_DIRECTIONS,
 * default data/files/almogim_2181_air_directions_v.csv), and the ramp workbook
 * (ETL_RAMP, default data/files/almogim_ramp.xlsx) adds the read-only "מעל רמפה" notes. The sold
 * CSV (ETL_SOLD, default data/files/דירות_נמכרו.csv) resets every "נמכר" note to לא and marks
 * the apartments it lists as sold. The parking CSV (ETL_PARKING, default
 * data/files/parking/parking_info.csv) sets each apartment's spots and parking level.
 *
 * Exit code 0 on success, 1 on a validation or load error (the database is left unchanged).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { adapterNames, createTarget } from '../layer/adapters/index.mjs';
import { loadConfig } from './config.mjs';
import { runEtl } from './core/pipeline.mjs';
import { ValidationError } from './core/transform.mjs';
import { ABOVE_RAMP_CODE, ABOVE_RAMP_VALUES } from './core/aboveRamp.mjs';
import { AIR_DIRECTIONS_CODE } from './core/airDirections.mjs';
import { BUILDING_HEIGHT_CODE } from './core/buildingHeight.mjs';
import { GARDEN_APARTMENT_CODE, GARDEN_APARTMENT_VALUES } from './core/gardenApartment.mjs';
import { SOLD_CODE, SOLD_VALUES } from './core/sold.mjs';
import { VIEW_TYPE_CODE } from './core/viewType.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'dry-run': { type: 'boolean', default: false },
    recreate: { type: 'boolean', default: false },
    target: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

if (values.help) {
  console.log(
    `Usage: npm run etl -- [workbook.xlsx] [--dry-run] [--recreate] [--target ${adapterNames().join('|')}]`,
  );
  process.exit(0);
}

const config = loadConfig();
const file = resolve(positionals[0] ?? config.workbook);
const targetName = values.target ?? config.target;
const balconyFile =
  config.balconies && existsSync(config.balconies) ? resolve(config.balconies) : undefined;
const airFile =
  config.airDirections && existsSync(config.airDirections)
    ? resolve(config.airDirections)
    : undefined;
const rampFile = config.ramp && existsSync(config.ramp) ? resolve(config.ramp) : undefined;
const soldFile = config.sold && existsSync(config.sold) ? resolve(config.sold) : undefined;
const parkingFile =
  config.parking && existsSync(config.parking) ? resolve(config.parking) : undefined;
const started = performance.now();
let target;

try {
  if (!values['dry-run']) target = await createTarget(targetName, config.adapters[targetName]);
  const { set, runId } = await runEtl({
    file,
    balconyFile,
    airFile,
    rampFile,
    soldFile,
    parkingFile,
    target,
    dryRun: values['dry-run'],
    recreate: values.recreate,
  });
  const p = set.project;
  const targets = set.apartments.filter((a) => a.is_target_price).length;
  console.log(`Workbook  ${file}`);
  console.log(`Project   lottery ${p.lottery_no}, ${p.developer}${p.city ? `, ${p.city}` : ''}`);
  console.log(
    `Rows      ${set.buildings.length} buildings, ${set.apartments.length} apartments (${targets} target-price)`,
  );
  const heights = new Map();
  for (const r of set.computedNotes?.rows ?? [])
    if (r.note_code === BUILDING_HEIGHT_CODE) heights.set(r.value, (heights.get(r.value) ?? 0) + 1);
  console.log(
    `Height    ${[...heights].map(([v, n]) => `${n} ${v}`).join(', ')} (read-only notes)`,
  );
  const gardens = (set.computedNotes?.rows ?? []).filter(
    (r) => r.note_code === GARDEN_APARTMENT_CODE && r.value === GARDEN_APARTMENT_VALUES.yes,
  ).length;
  console.log(`Garden    ${gardens} garden apartments (read-only notes)`);
  if (balconyFile) {
    const known = set.apartments.filter((a) => a.balcony_direction).length;
    console.log(`Balconies ${balconyFile}: ${known} of ${set.apartments.length} apartments`);
    const views = new Map();
    for (const r of set.computedNotes?.rows ?? [])
      if (r.note_code === VIEW_TYPE_CODE) views.set(r.value, (views.get(r.value) ?? 0) + 1);
    console.log(
      `View type ${[...views].map(([v, n]) => `${n} ${v}`).join(', ')} (read-only notes)`,
    );
  }
  if (airFile) {
    const known = set.apartments.filter((a) => a.air_directions != null).length;
    const air = (set.computedNotes?.rows ?? []).filter((r) => r.note_code === AIR_DIRECTIONS_CODE);
    const types = new Set(air.map((r) => r.plan_type));
    const uniform = new Set(air.filter((r) => r.applies_to_plan_type).map((r) => r.plan_type));
    console.log(`Air       ${airFile}: ${known} of ${set.apartments.length} apartments`);
    console.log(
      `Air note  ${air.length} read-only notes; same count in ${uniform.size} of ${types.size} plan types`,
    );
  }
  if (rampFile) {
    const ramp = (set.computedNotes?.rows ?? []).filter((r) => r.note_code === ABOVE_RAMP_CODE);
    const above = ramp.filter((r) => r.value === ABOVE_RAMP_VALUES.yes).length;
    console.log(
      `Ramp      ${rampFile}: ${ramp.length} of ${set.apartments.length} apartments, ${above} above the ramp (read-only notes)`,
    );
  }
  if (soldFile) {
    const sold = (set.computedNotes?.rows ?? []).filter((r) => r.note_code === SOLD_CODE);
    const yes = sold.filter((r) => r.value === SOLD_VALUES.yes).length;
    console.log(
      `Sold      ${soldFile}: ${yes} sold, ${sold.length - yes} not sold (read-only notes)`,
    );
  }
  if (parkingFile) {
    const known = set.apartments.filter((a) => a.parking_1 != null).length;
    const mixed = set.apartments.filter((a) => String(a.parking_floor ?? '').includes(',')).length;
    console.log(
      `Parking   ${parkingFile}: ${known} of ${set.apartments.length} apartments with spots (${mixed} on two levels)`,
    );
  }
  for (const w of set.warnings) console.log(`Warning   ${w}`);
  const where =
    targetName === 'mysql' ? `${targetName}:${config.adapters.mysql.database}` : targetName;
  console.log(
    values['dry-run']
      ? 'Dry run   nothing was written'
      : `Loaded    into ${where} (etl_run #${runId}) in ${Math.round(performance.now() - started)} ms`,
  );
} catch (e) {
  if (e instanceof ValidationError) console.error(`${e.message}\nNothing was written.`);
  else console.error(`ETL failed: ${e?.message ?? e}\nThe previous data is unchanged.`);
  process.exitCode = 1;
} finally {
  await target?.close();
}
