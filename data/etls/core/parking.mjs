/**
 * Parking spots: an optional ETL source (data/files/parking/parking_info.csv) that adds three
 * columns to the workbook's apartments: apartment.parking_1, parking_2 (the spot numbers) and
 * parking_floor (the parking level).
 *
 * The CSV has a header row and six columns:
 *   מספר/שם מבנה, מספר מגרש בתב"ע, מספר דירה, מספר חניות, חניות, קומת חניות
 * The key is building + unit number. "חניות" lists the spots joined by "+" ("46+47"); one spot
 * or none is fine too. "קומת חניות" is the level ("-1", "-2"; "1-" is read as -1). When the two
 * spots are on different levels it lists one level per spot, in spot order ("(-2),(-1)",
 * "-1 / -2", "(-2) + (-1)"); parking_floor then holds both, joined by a comma ("-2,-1").
 *
 * Spot numbers repeat across plots and levels: a spot is identified by the building's plot, the
 * level and the number (that is how the site finds it on the parking sheets, see
 * scripts/parking/build.mjs).
 *
 * Checks that only warn: a spot list joined by "-" instead of "+" ("115-120" is read as the two
 * spots 115 and 120, since the count says two), a plot or spot count that differs from the
 * workbook, apartments without a row, rows that match no apartment, and a spot given to two
 * apartments. Like transform(), any other error fails the whole run before the database is
 * touched.
 */
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { splitCsvLine, stripBom } from './balconies.mjs';
import { ValidationError, normLabel } from './transform.mjs';

/** The header labels, in column order. */
export const PARKING_HEADERS = [
  'מספר/שם מבנה',
  'מספר מגרש בתב"ע',
  'מספר דירה',
  'מספר חניות',
  'חניות',
  'קומת חניות',
];

/** An apartment has at most this many spots (the table has two spot columns). */
export const MAX_SPOTS = 2;

/**
 * @typedef {{ plot: number, count: number, spots: number[], floors: number[] }} ParkingRow
 *   floors: one per spot (the same level repeated when the file gives one)
 * @typedef {{ fileName: string, rows: Map<string, ParkingRow>, warnings: string[] }} ParkingSource
 *   rows keyed "building-unit"
 */

/**
 * Reads the levels of "קומת חניות": "-1", "1-", "(-2),(-1)", "-1 / -2", "(-2) + (-1)".
 * @param {string} text
 * @returns {number[] | null}  null when the text is not a list of levels
 */
export function parseParkingFloors(text) {
  const parts = text
    .split(/[,/+]/)
    .map((p) => p.replace(/[()\s]/g, ''))
    .filter(Boolean);
  if (!parts.length) return null;
  const floors = [];
  for (const p of parts) {
    const m = /^(?<lead>-?)(?<n>\d{1,2})(?<trail>-?)$/.exec(p);
    if (!m?.groups) return null;
    const { lead, n, trail } = m.groups;
    if (lead && trail) return null;
    floors.push(lead || trail ? -Number(n) : Number(n));
  }
  return floors;
}

/**
 * Reads "חניות": "46+47", "46", "" (no spot). "115-120" is two spots too (`dash` is then set).
 * @param {string} text
 * @returns {{ spots: number[], dash: boolean } | null}
 */
export function parseParkingSpots(text) {
  const t = text.replace(/\s/g, '');
  if (t === '') return { spots: [], dash: false };
  if (/^\d+(\+\d+)*$/.test(t)) return { spots: t.split('+').map(Number), dash: false };
  if (/^\d+-\d+$/.test(t)) return { spots: t.split('-').map(Number), dash: true };
  return null;
}

/**
 * @param {string} text  the CSV (UTF-8, with or without a BOM; CRLF or LF)
 * @param {string} fileName
 * @returns {ParkingSource}
 * @throws {ValidationError}
 */
export function parseParkingCsv(text, fileName) {
  const errors = [];
  const warnings = [];
  const lines = stripBom(text).split(/\r?\n/);
  const header = splitCsvLine(lines[0] ?? '').map(normLabel);
  if (header.length < PARKING_HEADERS.length || PARKING_HEADERS.some((h, i) => header[i] !== h))
    errors.push(
      `${fileName}: the header must be "${PARKING_HEADERS.join(',')}", found "${header.join(',')}"`,
    );

  /** @type {Map<string, ParkingRow>} */
  const rows = new Map();
  const firstLine = new Map();
  if (!errors.length) {
    lines.slice(1).forEach((line, i) => {
      const lineNo = i + 2;
      if (line.trim() === '') return;
      const [building = '', plot = '', unit = '', count = '', spotsText = '', floorText = ''] =
        splitCsvLine(line).map(normLabel);
      const where = `${fileName} line ${lineNo}`;
      if (!/^[A-Za-z]\d{1,3}$/.test(building))
        return errors.push(`${where}: "${building}" is not a building code`);
      if (!/^\d+$/.test(plot)) return errors.push(`${where}: "${plot}" is not a plot number`);
      if (!/^\d+$/.test(unit)) return errors.push(`${where}: "${unit}" is not a unit number`);
      if (!/^\d+$/.test(count)) return errors.push(`${where}: "${count}" is not a number of spots`);
      const parsed = parseParkingSpots(spotsText);
      if (!parsed) return errors.push(`${where}: "${spotsText}" is not a list of spots (46+47)`);
      const { spots, dash } = parsed;
      if (spots.length !== Number(count))
        return errors.push(
          `${where}: ${PARKING_HEADERS[3]} is ${count}, but "${spotsText}" lists ${spots.length} spot(s)`,
        );
      if (spots.length > MAX_SPOTS)
        return errors.push(`${where}: at most ${MAX_SPOTS} spots, found ${spots.length}`);
      if (new Set(spots).size !== spots.length)
        return errors.push(`${where}: "${spotsText}" lists a spot twice`);
      let floors = [];
      if (spots.length) {
        const f = parseParkingFloors(floorText);
        if (!f || f.some((v) => v >= 0))
          return errors.push(`${where}: "${floorText}" is not a parking level (-1, -2)`);
        if (f.length !== 1 && f.length !== spots.length)
          return errors.push(
            `${where}: "${floorText}" must give one level, or one per spot (${spots.length})`,
          );
        floors = spots.map((_, k) => f[f.length === 1 ? 0 : k] ?? 0);
      }
      const key = `${building.toUpperCase()}-${Number(unit)}`;
      const prev = firstLine.get(key);
      if (prev !== undefined)
        return errors.push(
          `${fileName}: apartment ${key} appears twice (lines ${prev} and ${lineNo})`,
        );
      firstLine.set(key, lineNo);
      if (dash)
        warnings.push(
          `${where}: "${spotsText}" is read as the spots ${spots.join(' and ')} (expected "+")`,
        );
      rows.set(key, { plot: Number(plot), count: Number(count), spots, floors });
    });
    if (!errors.length && rows.size === 0) errors.push(`${fileName}: no rows`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { fileName, rows, warnings };
}

/** @param {string} path */
export async function readParkingFile(path) {
  return parseParkingCsv(await readFile(path, 'utf8'), basename(path));
}

/**
 * The stored level text: one level ("-1"), or one per spot when they differ ("-2,-1").
 * @param {number[]} floors
 */
export function parkingFloorText(floors) {
  if (!floors.length) return null;
  return new Set(floors).size === 1 ? String(floors[0]) : floors.join(',');
}

/** At most this many apartment ids are listed in a warning. */
const LIST_MAX = 10;
const list = (ids) =>
  ids.slice(0, LIST_MAX).join(', ') + (ids.length > LIST_MAX ? `, … (${ids.length})` : '');

/**
 * Sets parking_1 / parking_2 / parking_floor on the load set's apartments (in place; null when
 * the CSV has no row or fewer spots) and reports the mismatches as warnings.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {ParkingSource} source
 * @returns {{ matched: number }}
 */
export function applyParking(set, source) {
  const plots = new Map(set.buildings.map((b) => [b.code, b.plot]));
  const used = new Set();
  const missing = [];
  const plotDiffers = [];
  const countDiffers = [];
  /** @type {Map<string, string[]>} "plot/level/spot" → apartments */
  const owners = new Map();
  for (const a of set.apartments) {
    const key = `${a.building_code}-${a.unit_no}`;
    const r = source.rows.get(key);
    a.parking_1 = r?.spots[0] ?? null;
    a.parking_2 = r?.spots[1] ?? null;
    a.parking_floor = r ? parkingFloorText(r.floors) : null;
    if (!r) {
      missing.push(key);
      continue;
    }
    used.add(key);
    if (r.plot !== plots.get(a.building_code)) plotDiffers.push(key);
    if (r.count !== a.parking) countDiffers.push(key);
    r.spots.forEach((s, k) => {
      const id = `${r.plot}/${r.floors[k]}/${s}`;
      owners.set(id, [...(owners.get(id) ?? []), key]);
    });
  }
  const unknown = [...source.rows.keys()].filter((k) => !used.has(k));
  const shared = [...owners]
    .filter(([, o]) => o.length > 1)
    .map(([s, o]) => `${s} (${o.join(' ')})`);
  const f = source.fileName;
  set.warnings.push(...source.warnings);
  if (missing.length)
    set.warnings.push(`${f}: no parking for ${missing.length} apartment(s): ${list(missing)}`);
  if (unknown.length)
    set.warnings.push(
      `${f}: ${unknown.length} row(s) match no apartment (ignored): ${list(unknown)}`,
    );
  if (plotDiffers.length)
    set.warnings.push(
      `${f}: the plot differs from the workbook for ${plotDiffers.length} apartment(s): ${list(plotDiffers)}`,
    );
  if (countDiffers.length)
    set.warnings.push(
      `${f}: the number of spots differs from the workbook for ${countDiffers.length} apartment(s): ${list(countDiffers)}`,
    );
  if (shared.length)
    set.warnings.push(
      `${f}: ${shared.length} spot(s) are given to more than one apartment: ${list(shared)}`,
    );
  return { matched: used.size };
}
