/**
 * The "נמכר" (sold) note: an optional ETL source (data/files/דירות_נמכרו.csv) that says which
 * apartments are sold, written to apartment_note as a read-only note whose value is כן / לא.
 *
 * The CSV has a header row and three columns:
 *   מספר בית, מספר דירה, נמכר   (כן / לא)
 * The key is building + unit number.
 *
 * Every run with the file first resets every apartment to לא, then marks the apartments the file
 * says are sold as כן: an apartment missing from the file is לא (a warning lists them), and a
 * row that matches no apartment is ignored (a warning too). So an updated file is all it takes to
 * update the sold apartments. Without the file the stored notes are kept.
 *
 * Like transform(), any error fails the whole run before the database is touched.
 */
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { splitCsvLine, stripBom } from './balconies.mjs';
import { setComputedNotes } from './computedNotes.mjs';
import { ValidationError, normLabel } from './transform.mjs';

export const SOLD_CODE = 'sold';

/** The stored values (apartment_note.value), shown as they are on the site and in Excel. */
export const SOLD_VALUES = /** @type {const} */ ({
  yes: 'כן',
  no: 'לא',
});

/** The header labels, in column order. */
export const SOLD_HEADERS = ['מספר בית', 'מספר דירה', 'נמכר'];

const YES_NO = new Map([
  ['כן', true],
  ['לא', false],
  ['yes', true],
  ['no', false],
  ['1', true],
  ['0', false],
]);

/** @typedef {{ fileName: string, rows: Map<string, boolean> }} SoldSource  sold, keyed "building-unit" */

/**
 * @param {string} text  the CSV (UTF-8, with or without a BOM; CRLF or LF)
 * @param {string} fileName
 * @returns {SoldSource}
 * @throws {ValidationError}
 */
export function parseSoldCsv(text, fileName) {
  const errors = [];
  const lines = stripBom(text).split(/\r?\n/);
  const header = splitCsvLine(lines[0] ?? '').map(normLabel);
  if (header.length < SOLD_HEADERS.length || SOLD_HEADERS.some((h, i) => header[i] !== h))
    errors.push(
      `${fileName}: the header must be "${SOLD_HEADERS.join(',')}", found "${header.join(',')}"`,
    );

  /** @type {Map<string, boolean>} */
  const rows = new Map();
  const firstLine = new Map();
  if (!errors.length) {
    lines.slice(1).forEach((line, i) => {
      const lineNo = i + 2;
      if (line.trim() === '') return;
      const [building = '', unit = '', flag = ''] = splitCsvLine(line).map(normLabel);
      const where = `${fileName} line ${lineNo}`;
      if (!/^[A-Za-z]\d{1,3}$/.test(building))
        return errors.push(`${where}: "${building}" is not a building code`);
      if (!/^\d+$/.test(unit)) return errors.push(`${where}: "${unit}" is not a unit number`);
      const sold = YES_NO.get(flag.toLowerCase());
      if (sold === undefined)
        return errors.push(`${where}: "${flag}" is not כן / לא (${SOLD_HEADERS[2]})`);
      const key = `${building.toUpperCase()}-${Number(unit)}`;
      const prev = firstLine.get(key);
      if (prev !== undefined)
        return errors.push(
          `${fileName}: apartment ${key} appears twice (lines ${prev} and ${lineNo})`,
        );
      firstLine.set(key, lineNo);
      rows.set(key, sold);
    });
    if (!errors.length && rows.size === 0) errors.push(`${fileName}: no rows`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { fileName, rows };
}

/** @param {string} path */
export async function readSoldFile(path) {
  return parseSoldCsv(await readFile(path, 'utf8'), basename(path));
}

/** At most this many apartment ids are listed in a warning. */
const LIST_MAX = 10;
const list = (ids) =>
  ids.slice(0, LIST_MAX).join(', ') + (ids.length > LIST_MAX ? `, … (${ids.length})` : '');

/**
 * Sets the "sold" rows of set.computedNotes: one read-only row per apartment, לא unless the
 * source marks it sold. Warns about apartments without a row and rows that match no apartment.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {SoldSource} source
 * @param {Date} now
 * @returns {{ yes: number, no: number }} apartments per value
 */
export function applySoldNotes(set, source, now) {
  const counts = { yes: 0, no: 0 };
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  const used = new Set();
  const missing = [];
  for (const a of set.apartments) {
    const apt =
      /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string }} */ (
        a
      );
    const key = `${apt.building_code}-${apt.unit_no}`;
    const sold = source.rows.get(key);
    if (sold === undefined) missing.push(key);
    else used.add(key);
    const value = sold ? 'yes' : 'no';
    counts[value]++;
    rows.push({
      lottery_no: apt.lottery_no,
      building_code: apt.building_code,
      unit_no: apt.unit_no,
      note_code: SOLD_CODE,
      applies_to_plan_type: false,
      plan_type: apt.plan_type,
      is_read_only: true,
      value: SOLD_VALUES[value],
      updated_at: now,
    });
  }
  setComputedNotes(set, SOLD_CODE, rows);
  const unknown = [...source.rows.keys()].filter((k) => !used.has(k));
  const f = source.fileName;
  if (missing.length)
    set.warnings.push(
      `${f}: no row for ${missing.length} apartment(s), stored as not sold: ${list(missing)}`,
    );
  if (unknown.length)
    set.warnings.push(
      `${f}: ${unknown.length} row(s) match no apartment (ignored): ${list(unknown)}`,
    );
  return counts;
}
