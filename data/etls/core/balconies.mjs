/**
 * Balcony directions: a second, optional ETL source (data/files/balcony_directions.csv) that adds
 * apartment.balcony_direction to the workbook's apartments.
 *
 * The CSV has a header row and three columns: building, unit number and direction
 * ("שם בניין,מספר דירה,כיוון מרפסת"). Directions are stored as compass codes (N / E / S / W); the
 * site shows them in Hebrew (src/i18n/he.ts). Like transform(), any error fails the whole run
 * before the database is touched.
 */
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { ValidationError, normLabel } from './transform.mjs';

/** Accepted spellings → the stored code. */
const DIRECTIONS = new Map([
  ['צפון', 'N'],
  ['מזרח', 'E'],
  ['דרום', 'S'],
  ['מערב', 'W'],
  ['n', 'N'],
  ['e', 'E'],
  ['s', 'S'],
  ['w', 'W'],
  ['north', 'N'],
  ['east', 'E'],
  ['south', 'S'],
  ['west', 'W'],
]);

/** The header labels, in column order. */
export const BALCONY_HEADERS = ['שם בניין', 'מספר דירה', 'כיוון מרפסת'];

/** Drops a leading UTF-8 byte-order mark (U+FEFF), as Excel writes one. */
export const stripBom = (text) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

/** Splits one CSV line (quoted fields with "" escapes are supported). */
export function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/**
 * @typedef {{ fileName: string, directions: Map<string, 'N' | 'E' | 'S' | 'W'> }} BalconySource
 *   directions is keyed "building-unit" (e.g. "A1-7").
 */

/**
 * @param {string} text  the CSV (UTF-8, with or without a BOM; CRLF or LF)
 * @param {string} fileName
 * @returns {BalconySource}
 * @throws {ValidationError}
 */
export function parseBalconyCsv(text, fileName) {
  const errors = [];
  const lines = stripBom(text).split(/\r?\n/);
  const header = splitCsvLine(lines[0] ?? '').map(normLabel);
  if (header.length < 3 || BALCONY_HEADERS.some((h, i) => header[i] !== h))
    errors.push(
      `${fileName}: the header must be "${BALCONY_HEADERS.join(',')}", found "${header.join(',')}"`,
    );

  /** @type {Map<string, 'N' | 'E' | 'S' | 'W'>} */
  const directions = new Map();
  const firstLine = new Map();
  if (!errors.length) {
    lines.slice(1).forEach((line, i) => {
      const lineNo = i + 2;
      if (line.trim() === '') return;
      const [building = '', unit = '', dir = ''] = splitCsvLine(line).map(normLabel);
      const where = `${fileName} line ${lineNo}`;
      if (!/^[A-Za-z]\d{1,3}$/.test(building))
        return errors.push(`${where}: "${building}" is not a building code`);
      if (!/^\d+$/.test(unit)) return errors.push(`${where}: "${unit}" is not a unit number`);
      const code = DIRECTIONS.get(dir.toLowerCase());
      if (!code)
        return errors.push(`${where}: "${dir}" is not a direction (צפון / מזרח / דרום / מערב)`);
      const key = `${building.toUpperCase()}-${Number(unit)}`;
      const prev = firstLine.get(key);
      if (prev !== undefined)
        return errors.push(
          `${fileName}: apartment ${key} appears twice (lines ${prev} and ${lineNo})`,
        );
      firstLine.set(key, lineNo);
      directions.set(key, code);
    });
    if (!errors.length && directions.size === 0) errors.push(`${fileName}: no rows`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { fileName, directions };
}

/** @param {string} path */
export async function readBalconyFile(path) {
  return parseBalconyCsv(await readFile(path, 'utf8'), basename(path));
}

/** At most this many apartment ids are listed in a warning. */
const LIST_MAX = 10;
const list = (ids) =>
  ids.slice(0, LIST_MAX).join(', ') + (ids.length > LIST_MAX ? `, … (${ids.length})` : '');

/**
 * Sets balcony_direction on the load set's apartments (in place) and reports, as warnings, the
 * apartments the CSV has no direction for and the CSV rows that match no apartment.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {BalconySource} source
 * @returns {{ matched: number }}
 */
export function applyBalconyDirections(set, source) {
  const used = new Set();
  const missing = [];
  for (const a of set.apartments) {
    const key = `${a.building_code}-${a.unit_no}`;
    const dir = source.directions.get(key);
    a.balcony_direction = dir ?? null;
    if (dir) used.add(key);
    else missing.push(key);
  }
  const unknown = [...source.directions.keys()].filter((k) => !used.has(k));
  if (missing.length)
    set.warnings.push(
      `${source.fileName}: no balcony direction for ${missing.length} apartment(s): ${list(missing)}`,
    );
  if (unknown.length)
    set.warnings.push(
      `${source.fileName}: ${unknown.length} row(s) match no apartment (ignored): ${list(unknown)}`,
    );
  return { matched: used.size };
}
