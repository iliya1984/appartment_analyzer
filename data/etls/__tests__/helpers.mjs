import { readFileSync } from 'node:fs';
import XLSX from 'xlsx';
import { fileURLToPath } from 'node:url';
import { extractWorkbook } from '../core/extract.mjs';
import { transform } from '../core/transform.mjs';

/**
 * A frozen copy of the workbook (fixtures/), so editing the live file in data/files never breaks
 * the tests. It is the workbook the site's test fixture (src/test/fixtures) was generated from.
 */
export const FIXTURE_WORKBOOK = fileURLToPath(
  new URL('../../../fixtures/Almogim_Prices_rev1.xlsx', import.meta.url),
);

/** A frozen copy of data/files/balcony_directions.csv (D15 has only 4 of its 18 apartments). */
export const FIXTURE_BALCONIES = fileURLToPath(
  new URL('../../../fixtures/balcony_directions.csv', import.meta.url),
);

/** A frozen copy of data/files/almogim_2181_air_directions_v.csv (all 406 apartments). */
export const FIXTURE_AIR = fileURLToPath(
  new URL('../../../fixtures/air_directions.csv', import.meta.url),
);

/** A frozen copy of data/files/almogim_ramp.xlsx (all 406 apartments). */
export const FIXTURE_RAMP = fileURLToPath(
  new URL('../../../fixtures/almogim_ramp.xlsx', import.meta.url),
);

export const LOADED_AT = new Date('2026-01-02T03:04:05.678Z');

/** The real workbook's bytes. */
export const realWorkbookBuffer = () => readFileSync(FIXTURE_WORKBOOK);

/** The real workbook as { sheetName: rows[][] } (deep copy, safe to edit). */
export function realSheets() {
  const { sheets } = extractWorkbook(realWorkbookBuffer(), 'real.xlsx');
  return Object.fromEntries(Object.entries(sheets).map(([k, v]) => [k, structuredClone(v.rows)]));
}

/** An Extracted object built from arrays, for transform() tests. */
export const extractedFrom = (sheets, fileName = 'test.xlsx') => ({
  fileName,
  sha256: '0'.repeat(64),
  sheets: Object.fromEntries(Object.entries(sheets).map(([k, rows]) => [k, { firstRow: 1, rows }])),
});

/** An .xlsx file (bytes) built from arrays, for pipeline tests. */
export function workbookBuffer(sheets) {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets))
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/** The load set of the real workbook. */
export const realLoadSet = () =>
  transform(extractedFrom(realSheets(), 'real.xlsx'), { loadedAt: LOADED_AT });

/** What readProject() should return for a load set. */
export const expectedRead = (set) => ({
  project: set.project,
  buildings: set.buildings,
  apartments: set.apartments,
});
