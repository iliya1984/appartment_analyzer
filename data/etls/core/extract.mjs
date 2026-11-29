/**
 * Extract: reads the contractor's workbook into plain arrays of cell values, one per sheet.
 * No interpretation happens here (see transform.mjs).
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import XLSX from 'xlsx';

/**
 * @typedef {{ firstRow: number, rows: unknown[][] }} SheetData
 *   rows[i] is spreadsheet row `firstRow + i` (1-based); blank rows are kept so numbers line up.
 * @typedef {{ fileName: string, sha256: string, sheets: Record<string, SheetData> }} Extracted
 */

/**
 * @param {Uint8Array} buffer the .xlsx bytes
 * @param {string} fileName   recorded as the data source
 * @returns {Extracted}
 */
export function extractWorkbook(buffer, fileName) {
  // Formula cells keep the value Excel cached on save (e.g. the summary's COUNTIF counts).
  const wb = XLSX.read(buffer, { type: 'buffer' });
  /** @type {Record<string, SheetData>} */
  const sheets = {};
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const ref = ws?.['!ref'];
    if (!ws || !ref) {
      sheets[name] = { firstRow: 1, rows: [] };
      continue;
    }
    sheets[name] = {
      firstRow: XLSX.utils.decode_range(ref).s.r + 1,
      rows: XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true, blankrows: true }),
    };
  }
  return { fileName, sha256: createHash('sha256').update(buffer).digest('hex'), sheets };
}

/** @param {string} path */
export async function extractFile(path) {
  return extractWorkbook(await readFile(path), basename(path));
}
