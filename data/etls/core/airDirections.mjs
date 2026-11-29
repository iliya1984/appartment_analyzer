/**
 * Air directions: an optional ETL source (data/files/almogim_2181_air_directions_v.csv) that adds
 * five columns to the workbook's apartments, and the read-only "מספר כיווני אוויר" note.
 *
 * The CSV has a header row and nine columns:
 *   בניין, קומה, מס' דירה, טיפוס דירה,
 *   כיוון אוויר מזרח, כיוון אוויר מערב, כיוון אוויר צפון, כיוון אוויר דרום   (כן / לא)
 *   מספר כיווני אוויר                                                          (0–4)
 * The key is building + unit number. Floor and plan type are only checked against the workbook
 * (a mismatch is a warning). Stored as apartment.air_east / air_west / air_north / air_south
 * (boolean) and apartment.air_directions (the count); all null when the CSV has no row.
 *
 * The note: one read-only row per apartment with a count, value = the count. When every
 * apartment of a plan type has the same count, the rows of that type are written type-wide
 * (applies_to_plan_type), so the notes table records that the type is uniform. Every run
 * replaces all the rows of this note (they are not the user's data).
 *
 * Like transform(), any error fails the whole run before the database is touched.
 */
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { splitCsvLine, stripBom } from './balconies.mjs';
import { setComputedNotes } from './computedNotes.mjs';
import { ValidationError, normLabel } from './transform.mjs';

export const AIR_DIRECTIONS_CODE = 'air_directions';

/** The header labels, in column order. */
export const AIR_HEADERS = [
  'בניין',
  'קומה',
  "מס' דירה",
  'טיפוס דירה',
  'כיוון אוויר מזרח',
  'כיוון אוויר מערב',
  'כיוון אוויר צפון',
  'כיוון אוויר דרום',
  'מספר כיווני אוויר',
];

/** The apartment columns of the four directions, in CSV order. */
export const AIR_COLUMNS = /** @type {const} */ ([
  'air_east',
  'air_west',
  'air_north',
  'air_south',
]);

const YES_NO = new Map([
  ['כן', true],
  ['לא', false],
  ['yes', true],
  ['no', false],
  ['1', true],
  ['0', false],
]);

/**
 * @typedef {{ floor: number, planType: string, air_east: boolean, air_west: boolean, air_north: boolean, air_south: boolean, air_directions: number }} AirRow
 * @typedef {{ fileName: string, rows: Map<string, AirRow> }} AirSource  rows keyed "building-unit"
 */

/**
 * @param {string} text  the CSV (UTF-8, with or without a BOM; CRLF or LF)
 * @param {string} fileName
 * @returns {AirSource}
 * @throws {ValidationError}
 */
export function parseAirDirectionsCsv(text, fileName) {
  const errors = [];
  const lines = stripBom(text).split(/\r?\n/);
  const header = splitCsvLine(lines[0] ?? '').map(normLabel);
  if (header.length < AIR_HEADERS.length || AIR_HEADERS.some((h, i) => header[i] !== h))
    errors.push(
      `${fileName}: the header must be "${AIR_HEADERS.join(',')}", found "${header.join(',')}"`,
    );

  /** @type {Map<string, AirRow>} */
  const rows = new Map();
  const firstLine = new Map();
  if (!errors.length) {
    lines.slice(1).forEach((line, i) => {
      const lineNo = i + 2;
      if (line.trim() === '') return;
      const cells = splitCsvLine(line).map(normLabel);
      const [building = '', floor = '', unit = '', planType = ''] = cells;
      const where = `${fileName} line ${lineNo}`;
      if (!/^[A-Za-z]\d{1,3}$/.test(building))
        return errors.push(`${where}: "${building}" is not a building code`);
      if (!/^-?\d+$/.test(floor)) return errors.push(`${where}: "${floor}" is not a floor`);
      if (!/^\d+$/.test(unit)) return errors.push(`${where}: "${unit}" is not a unit number`);
      const flags = cells.slice(4, 8).map((v) => YES_NO.get(v.toLowerCase()));
      const bad = flags.findIndex((f) => f === undefined);
      if (bad >= 0)
        return errors.push(
          `${where}: "${cells[4 + bad] ?? ''}" is not כן / לא (${AIR_HEADERS[4 + bad]})`,
        );
      const count = cells[8] ?? '';
      if (!/^[0-4]$/.test(count))
        return errors.push(`${where}: "${count}" is not a number of air directions (0–4)`);
      const yes = flags.filter(Boolean).length;
      if (yes !== Number(count))
        return errors.push(
          `${where}: ${AIR_HEADERS[8]} is ${count}, but ${yes} direction(s) are marked כן`,
        );
      const key = `${building.toUpperCase()}-${Number(unit)}`;
      const prev = firstLine.get(key);
      if (prev !== undefined)
        return errors.push(
          `${fileName}: apartment ${key} appears twice (lines ${prev} and ${lineNo})`,
        );
      firstLine.set(key, lineNo);
      const [east, west, north, south] = /** @type {boolean[]} */ (flags);
      rows.set(key, {
        floor: Number(floor),
        planType,
        air_east: east === true,
        air_west: west === true,
        air_north: north === true,
        air_south: south === true,
        air_directions: Number(count),
      });
    });
    if (!errors.length && rows.size === 0) errors.push(`${fileName}: no rows`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { fileName, rows };
}

/** @param {string} path */
export async function readAirDirectionsFile(path) {
  return parseAirDirectionsCsv(await readFile(path, 'utf8'), basename(path));
}

/** At most this many apartment ids are listed in a warning. */
const LIST_MAX = 10;
const list = (ids) =>
  ids.slice(0, LIST_MAX).join(', ') + (ids.length > LIST_MAX ? `, … (${ids.length})` : '');

/**
 * Sets the five air-direction columns on the load set's apartments (in place) and reports, as
 * warnings, apartments without a CSV row, CSV rows that match no apartment, and rows whose floor
 * or plan type differs from the workbook.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {AirSource} source
 * @returns {{ matched: number }}
 */
export function applyAirDirections(set, source) {
  const used = new Set();
  const missing = [];
  const differs = [];
  for (const a of set.apartments) {
    const key = `${a.building_code}-${a.unit_no}`;
    const r = source.rows.get(key);
    for (const c of AIR_COLUMNS) a[c] = r ? r[c] : null;
    a.air_directions = r ? r.air_directions : null;
    if (!r) {
      missing.push(key);
      continue;
    }
    used.add(key);
    if (r.floor !== a.floor || r.planType !== a.plan_type) differs.push(key);
  }
  const unknown = [...source.rows.keys()].filter((k) => !used.has(k));
  const f = source.fileName;
  if (missing.length)
    set.warnings.push(
      `${f}: no air directions for ${missing.length} apartment(s): ${list(missing)}`,
    );
  if (unknown.length)
    set.warnings.push(
      `${f}: ${unknown.length} row(s) match no apartment (ignored): ${list(unknown)}`,
    );
  if (differs.length)
    set.warnings.push(
      `${f}: floor or plan type differs from the workbook for ${differs.length} apartment(s): ${list(differs)}`,
    );
  return { matched: used.size };
}

/**
 * Sets the "air_directions" rows of set.computedNotes: one read-only row per apartment with a
 * count (value = the count), type-wide when every apartment of the plan type has the same count.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set  apartments with applyAirDirections applied
 * @param {Date} now
 * @returns {{ notes: number, uniformTypes: string[], mixedTypes: string[] }}
 */
export function applyAirDirectionNotes(set, now) {
  const apartments =
    /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string, air_directions?: number | null }[]} */ (
      /** @type {unknown} */ (set.apartments)
    );
  /** @type {Map<string, Set<number | null>>} plan type → the counts of its apartments */
  const counts = new Map();
  for (const a of apartments) {
    const s = counts.get(a.plan_type) ?? new Set();
    s.add(a.air_directions ?? null);
    counts.set(a.plan_type, s);
  }
  // Uniform: one count, known for every apartment of the type.
  const uniform = new Set(
    [...counts].filter(([, s]) => s.size === 1 && !s.has(null)).map(([t]) => t),
  );
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  for (const a of apartments) {
    if (a.air_directions === null || a.air_directions === undefined) continue;
    rows.push({
      lottery_no: a.lottery_no,
      building_code: a.building_code,
      unit_no: a.unit_no,
      note_code: AIR_DIRECTIONS_CODE,
      applies_to_plan_type: uniform.has(a.plan_type),
      plan_type: a.plan_type,
      is_read_only: true,
      value: String(a.air_directions),
      updated_at: now,
    });
  }
  setComputedNotes(set, AIR_DIRECTIONS_CODE, rows);
  const types = [...counts.keys()].sort();
  return {
    notes: rows.length,
    uniformTypes: types.filter((t) => uniform.has(t)),
    mixedTypes: types.filter((t) => !uniform.has(t)),
  };
}
