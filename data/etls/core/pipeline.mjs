/**
 * The ETL pipeline: extract → transform → load into any target adapter.
 *
 * Every run is a full refresh of the workbook's project: edit the Excel file, run again, and the
 * tables hold exactly what the file holds (rows deleted from Excel disappear too). The workbook
 * is validated before the target is touched, and the load itself is atomic, so a failed run
 * leaves the previous data in place.
 *
 * The balcony directions CSV (optional) is a second source: it is validated with the workbook and
 * merged into the apartment rows before anything is written (core/balconies.mjs). With it, the
 * run also computes the read-only "סוג נוף" note of every apartment (core/viewType.mjs) and
 * replaces those rows in apartment_note in the same transaction.
 *
 * The air directions CSV (optional) is a third source, merged the same way (five apartment
 * columns, core/airDirections.mjs); with it the run also replaces the read-only
 * "מספר כיווני אוויר" notes.
 *
 * The ramp workbook (optional, core/aboveRamp.mjs) adds the read-only "מעל רמפה" notes.
 *
 * The sold CSV (optional, core/sold.mjs) resets every apartment's read-only "נמכר" note to לא,
 * then marks the apartments it lists as sold.
 *
 * The parking CSV (optional, core/parking.mjs) sets the apartments' parking_1 / parking_2 /
 * parking_floor columns.
 *
 * Every run also replaces the read-only "גובה בניין" and "דירת גן" notes (core/buildingHeight.mjs,
 * core/gardenApartment.mjs), which need only the workbook.
 */
import {
  applyAirDirectionNotes,
  applyAirDirections,
  parseAirDirectionsCsv,
  readAirDirectionsFile,
} from './airDirections.mjs';
import { applyAboveRampNotes, parseRampBuffer, readRampFile } from './aboveRamp.mjs';
import { applyBalconyDirections, parseBalconyCsv, readBalconyFile } from './balconies.mjs';
import { applyBuildingHeightNotes } from './buildingHeight.mjs';
import { extractFile, extractWorkbook } from './extract.mjs';
import { applyGardenApartmentNotes } from './gardenApartment.mjs';
import { applyParking, parseParkingCsv, readParkingFile } from './parking.mjs';
import { applySoldNotes, parseSoldCsv, readSoldFile } from './sold.mjs';
import { transform } from './transform.mjs';
import { applyViewTypeNotes } from './viewType.mjs';

/**
 * @typedef {object} RunResult
 * @property {import('../../layer/model.mjs').LoadSet} set
 * @property {boolean} dryRun
 * @property {number|null} runId   etl_run id (null for a dry run)
 */

/**
 * @param {object} options
 * @param {string} [options.file]                path of the .xlsx (or pass buffer + fileName)
 * @param {Uint8Array} [options.buffer]
 * @param {string} [options.fileName]
 * @param {import('../../layer/adapters/index.mjs').TargetAdapter} [options.target]  required unless dryRun
 * @param {string} [options.balconyFile]         balcony directions CSV (core/balconies.mjs); optional
 * @param {{ text: string, fileName: string }} [options.balconyCsv]  the same, already read
 * @param {string} [options.airFile]             air directions CSV (core/airDirections.mjs); optional
 * @param {{ text: string, fileName: string }} [options.airCsv]  the same, already read
 * @param {string} [options.rampFile]            ramp workbook (core/aboveRamp.mjs); optional
 * @param {{ buffer: Uint8Array, fileName: string }} [options.rampXlsx]  the same, already read
 * @param {string} [options.soldFile]            sold apartments CSV (core/sold.mjs); optional
 * @param {{ text: string, fileName: string }} [options.soldCsv]  the same, already read
 * @param {string} [options.parkingFile]         parking spots CSV (core/parking.mjs); optional
 * @param {{ text: string, fileName: string }} [options.parkingCsv]  the same, already read
 * @param {boolean} [options.dryRun]             validate only, write nothing
 * @param {boolean} [options.recreate]           drop and recreate the ETL tables first
 * @param {() => Date} [options.now]
 * @returns {Promise<RunResult>}
 */
export async function runEtl({
  file,
  buffer,
  fileName,
  balconyFile,
  balconyCsv,
  airFile,
  airCsv,
  rampFile,
  rampXlsx,
  soldFile,
  soldCsv,
  parkingFile,
  parkingCsv,
  target,
  dryRun = false,
  recreate = false,
  now = () => new Date(),
}) {
  const extracted = buffer
    ? extractWorkbook(buffer, fileName ?? 'workbook.xlsx')
    : await extractFile(/** @type {string} */ (file));
  const set = transform(extracted, { loadedAt: now() }); // throws ValidationError
  applyBuildingHeightNotes(set, now());
  applyGardenApartmentNotes(set, now());
  const balconies = balconyCsv
    ? parseBalconyCsv(balconyCsv.text, balconyCsv.fileName)
    : balconyFile
      ? await readBalconyFile(balconyFile)
      : null;
  const air = airCsv
    ? parseAirDirectionsCsv(airCsv.text, airCsv.fileName)
    : airFile
      ? await readAirDirectionsFile(airFile)
      : null;
  if (air) {
    applyAirDirections(set, air);
    applyAirDirectionNotes(set, now());
  }
  const ramp = rampXlsx
    ? parseRampBuffer(rampXlsx.buffer, rampXlsx.fileName)
    : rampFile
      ? await readRampFile(rampFile)
      : null;
  if (ramp) applyAboveRampNotes(set, ramp, now());
  const sold = soldCsv
    ? parseSoldCsv(soldCsv.text, soldCsv.fileName)
    : soldFile
      ? await readSoldFile(soldFile)
      : null;
  if (sold) applySoldNotes(set, sold, now());
  const parking = parkingCsv
    ? parseParkingCsv(parkingCsv.text, parkingCsv.fileName)
    : parkingFile
      ? await readParkingFile(parkingFile)
      : null;
  if (parking) applyParking(set, parking);
  if (balconies) {
    applyBalconyDirections(set, balconies);
    // The view type needs the balcony directions; without them the stored notes are kept.
    applyViewTypeNotes(set, now());
  }
  if (dryRun) return { set, dryRun: true, runId: null };
  if (!target) throw new Error('runEtl: a target adapter is required unless dryRun is set');

  await target.ensureSchema({ recreate });
  const runId = await target.startRun({
    started_at: now(),
    source_file: extracted.fileName,
    source_sha256: extracted.sha256,
    target: target.name,
  });
  try {
    const counts = await target.replaceProject(set);
    await target.finishRun(runId, {
      finished_at: now(),
      status: 'success',
      lottery_no: set.project.lottery_no,
      buildings: counts.buildings,
      apartments: counts.apartments,
      message: set.warnings.length ? set.warnings.join('\n') : null,
    });
    return { set, dryRun: false, runId };
  } catch (e) {
    await target
      .finishRun(runId, { finished_at: now(), status: 'failed', message: String(e?.message ?? e) })
      .catch(() => {});
    throw e;
  }
}
