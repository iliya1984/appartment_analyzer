import type { Filters } from '@/domain/filters';
import { describeFilters } from '@/domain/filterSummary';
import type { NotesSnapshot } from '@/domain/notes';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';
import { hasBalconyDirections } from '@/domain/filters';
import { apartmentColumns, balconyColumns, noteColumns } from './exportColumns';
import {
  buildTable,
  type ExportColumn,
  type ExportedFile,
  type ExportSheet,
  type ExportTable,
  exportWorkbook,
} from './exportTable';
import type { XlsxModule } from './xlsx';

const R = he.resultsSheet;

/** `YYYY-MM-DD` in local time. */
export const isoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Results sheet: row number, the shared apartment columns, the balcony direction (when known),
 * an "in my list" mark, and one כן/לא
 * column per note (when the notes are loaded).
 */
export function buildResultsTable(
  list: readonly Apartment[],
  myListIds: ReadonlySet<string>,
  notes?: NotesSnapshot | null,
): ExportTable {
  const columns: ExportColumn<Apartment>[] = [
    { head: R.rowNo, value: (_, i) => i + 1, width: 6 },
    ...apartmentColumns<Apartment>((a) => a),
    ...balconyColumns<Apartment>(hasBalconyDirections(list), (a) => a),
    { head: R.inMyList, value: (a) => (myListIds.has(a.id) ? '✓' : ''), width: 12 },
    ...noteColumns<Apartment>(notes, (a) => a),
  ];
  return buildTable(columns, list, { autofilter: true });
}

/** Summary sheet: when the file was made, from which filters and sort, and how many rows. */
export function buildSummaryTable(
  filters: Filters,
  rowCount: number,
  now: Date,
  notes?: NotesSnapshot | null,
): ExportTable {
  return {
    head: R.summaryHead,
    rows: [
      [R.exportedAt, isoDate(now)],
      [R.rowCount, rowCount],
      ...describeFilters(filters, notes ?? undefined),
    ],
    widths: [24, 60],
  };
}

export interface ExportApartmentsInput {
  /** Matching apartments, already in display order. */
  list: readonly Apartment[];
  filters: Filters;
  myListIds: ReadonlySet<string>;
  /** The apartment notes; without them the file has no note columns. */
  notes?: NotesSnapshot | null;
  now?: Date;
}

/**
 * The current results as `almogim-apartments-YYYY-MM-DD.xlsx` (sheets "דירות" and "סינון"),
 * or a CSV of the results when SheetJS cannot load. Returns null when nothing matches.
 */
export async function exportApartments(
  { list, filters, myListIds, notes, now = new Date() }: ExportApartmentsInput,
  loadXlsx: () => Promise<XlsxModule>,
): Promise<ExportedFile | null> {
  if (!list.length) return null;
  const sheets: ExportSheet[] = [
    { name: R.sheetName, table: buildResultsTable(list, myListIds, notes) },
    { name: R.summarySheetName, table: buildSummaryTable(filters, list.length, now, notes) },
  ];
  return exportWorkbook(sheets, `${R.fileBase}-${isoDate(now)}`, loadXlsx);
}
