/**
 * The "מעל רמפה" (above the ramp) note: an optional ETL source (data/files/almogim_ramp.xlsx)
 * that says which apartments have their balcony above the parking ramp, written to apartment_note
 * as a read-only note whose value is כן / לא.
 *
 * The workbook's first sheet has a header row and four columns:
 *   שם בניין, מספר דירה, קומה, קרובה לרמפה   (כן / לא)
 * The key is building + unit number; the floor is only checked against the price workbook (a
 * mismatch is a warning). Apartments without a row get no note (a warning lists them).
 *
 * The value depends on the apartment's position, not on its plan type, so the rows are never
 * type-wide. Every run with the file replaces all the rows of this note (they are not user data).
 *
 * Like transform(), any error fails the whole run before the database is touched.
 */
import { extractFile, extractWorkbook } from './extract.mjs';
import { setComputedNotes } from './computedNotes.mjs';
import { ValidationError, normLabel } from './transform.mjs';

export const ABOVE_RAMP_CODE = 'above_ramp';

/** The stored values (apartment_note.value), shown as they are on the site and in Excel. */
export const ABOVE_RAMP_VALUES = /** @type {const} */ ({
  yes: 'כן',
  no: 'לא',
});

/** The header labels, in column order. */
export const RAMP_HEADERS = ['שם בניין', 'מספר דירה', 'קומה', 'קרובה לרמפה'];

const YES_NO = new Map([
  ['כן', true],
  ['לא', false],
  ['yes', true],
  ['no', false],
  ['1', true],
  ['0', false],
]);

/**
 * @typedef {{ floor: number, aboveRamp: boolean }} RampRow
 * @typedef {{ fileName: string, rows: Map<string, RampRow> }} RampSource  rows keyed "building-unit"
 */

const cell = (v) => normLabel(v == null ? '' : String(v));

/**
 * @param {import('./extract.mjs').Extracted} extracted  the ramp workbook
 * @returns {RampSource}
 * @throws {ValidationError}
 */
export function parseRampWorkbook(extracted) {
  const { fileName } = extracted;
  const errors = [];
  const sheet = Object.values(extracted.sheets)[0];
  const lines = sheet?.rows ?? [];
  const firstRow = sheet?.firstRow ?? 1;
  const header = (lines[0] ?? []).map(cell);
  if (RAMP_HEADERS.some((h, i) => header[i] !== h))
    errors.push(
      `${fileName}: the header must be "${RAMP_HEADERS.join(',')}", found "${header.join(',')}"`,
    );

  /** @type {Map<string, RampRow>} */
  const rows = new Map();
  const firstLine = new Map();
  if (!errors.length) {
    lines.slice(1).forEach((line, i) => {
      const rowNo = firstRow + i + 1;
      const [building = '', unit = '', floor = '', flag = ''] = (line ?? []).map(cell);
      if (!building && !unit && !floor && !flag) return;
      const where = `${fileName} row ${rowNo}`;
      if (!/^[A-Za-z]\d{1,3}$/.test(building))
        return errors.push(`${where}: "${building}" is not a building code`);
      if (!/^\d+$/.test(unit)) return errors.push(`${where}: "${unit}" is not a unit number`);
      if (!/^-?\d+$/.test(floor)) return errors.push(`${where}: "${floor}" is not a floor`);
      const above = YES_NO.get(flag.toLowerCase());
      if (above === undefined)
        return errors.push(`${where}: "${flag}" is not כן / לא (${RAMP_HEADERS[3]})`);
      const key = `${building.toUpperCase()}-${Number(unit)}`;
      const prev = firstLine.get(key);
      if (prev !== undefined)
        return errors.push(
          `${fileName}: apartment ${key} appears twice (rows ${prev} and ${rowNo})`,
        );
      firstLine.set(key, rowNo);
      rows.set(key, { floor: Number(floor), aboveRamp: above });
    });
    if (!errors.length && rows.size === 0) errors.push(`${fileName}: no rows`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { fileName, rows };
}

/** @param {string} path */
export async function readRampFile(path) {
  return parseRampWorkbook(await extractFile(path));
}

/**
 * @param {Uint8Array} buffer
 * @param {string} fileName
 */
export const parseRampBuffer = (buffer, fileName) =>
  parseRampWorkbook(extractWorkbook(buffer, fileName));

/** At most this many apartment ids are listed in a warning. */
const LIST_MAX = 10;
const list = (ids) =>
  ids.slice(0, LIST_MAX).join(', ') + (ids.length > LIST_MAX ? `, … (${ids.length})` : '');

/**
 * Sets the "above_ramp" rows of set.computedNotes: one read-only row per apartment found in the
 * source, and reports, as warnings, apartments without a row, rows that match no apartment, and
 * rows whose floor differs from the price workbook.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {RampSource} source
 * @param {Date} now
 * @returns {{ yes: number, no: number }} apartments per value
 */
export function applyAboveRampNotes(set, source, now) {
  const counts = { yes: 0, no: 0 };
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  const used = new Set();
  const missing = [];
  const differs = [];
  for (const a of set.apartments) {
    const apt =
      /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string, floor: number }} */ (
        a
      );
    const key = `${apt.building_code}-${apt.unit_no}`;
    const r = source.rows.get(key);
    if (!r) {
      missing.push(key);
      continue;
    }
    used.add(key);
    if (r.floor !== apt.floor) differs.push(key);
    const value = r.aboveRamp ? 'yes' : 'no';
    counts[value]++;
    rows.push({
      lottery_no: apt.lottery_no,
      building_code: apt.building_code,
      unit_no: apt.unit_no,
      note_code: ABOVE_RAMP_CODE,
      applies_to_plan_type: false,
      plan_type: apt.plan_type,
      is_read_only: true,
      value: ABOVE_RAMP_VALUES[value],
      updated_at: now,
    });
  }
  setComputedNotes(set, ABOVE_RAMP_CODE, rows);
  const unknown = [...source.rows.keys()].filter((k) => !used.has(k));
  const f = source.fileName;
  if (missing.length)
    set.warnings.push(`${f}: no ramp row for ${missing.length} apartment(s): ${list(missing)}`);
  if (unknown.length)
    set.warnings.push(
      `${f}: ${unknown.length} row(s) match no apartment (ignored): ${list(unknown)}`,
    );
  if (differs.length)
    set.warnings.push(
      `${f}: floor differs from the workbook for ${differs.length} apartment(s): ${list(differs)}`,
    );
  return counts;
}
