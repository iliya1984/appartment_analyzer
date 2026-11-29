import type { NotesSnapshot } from '@/domain/notes';
import type { Apartment, Dataset } from '@/domain/types';
import { he } from '@/i18n/he';
import { hasBalconyDirections } from '@/domain/filters';
import { apartmentColumns, balconyColumns, noteColumns } from './exportColumns';
import {
  buildTable,
  type ExportColumn,
  type ExportedFile,
  type ExportTable,
  exportWorkbook,
  toWorkbookBlob,
} from './exportTable';
import type { XlsxModule } from './xlsx';

export { toCsv, XLSX_MIME, type Cell, type ExportedFile, type ExportTable } from './exportTable';

export interface ListEntry {
  id: string;
  note: string;
}

interface ListRow {
  apartment: Apartment;
  note: string;
}

const PRIORITY: ExportColumn<ListRow> = { head: he.exportSheet.priority, value: (_, i) => i + 1 };
const NOTE: ExportColumn<ListRow> = { head: he.exportSheet.notes, value: (r) => r.note, width: 40 };
const apartmentOf = (r: ListRow) => r.apartment;

/**
 * One row per list entry, in priority order. Entries whose apartment no longer exists are skipped.
 * With balcony directions in the dataset, "כיוון מרפסת" follows the apartment columns; with notes,
 * one כן/לא column per note follows "הערות". Without either, the table is the legacy one
 * (domain/__tests__/golden.test.ts).
 */
export function buildExportTable(
  entries: readonly ListEntry[],
  dataset: Dataset,
  notes?: NotesSnapshot | null,
): ExportTable {
  const rows: ListRow[] = [];
  for (const e of entries) {
    const apartment = dataset.byId.get(e.id);
    if (apartment) rows.push({ apartment, note: e.note });
  }
  return buildTable(
    [
      PRIORITY,
      ...apartmentColumns<ListRow>(apartmentOf),
      ...balconyColumns<ListRow>(hasBalconyDirections(dataset.apartments), apartmentOf),
      NOTE,
      ...noteColumns<ListRow>(notes, apartmentOf),
    ],
    rows,
  );
}

/** Right-to-left workbook with column widths and number formats, as in the legacy export. */
export function toXlsxBlob(XLSX: XlsxModule, table: ExportTable): Blob {
  return toWorkbookBlob(XLSX, [{ name: he.exportSheet.sheetName, table }]);
}

/**
 * Builds the export file: xlsx when SheetJS loads, otherwise a CSV fallback.
 * Returns null for an empty list.
 */
export async function exportMyList(
  entries: readonly ListEntry[],
  dataset: Dataset,
  loadXlsx: () => Promise<XlsxModule>,
  notes?: NotesSnapshot | null,
): Promise<ExportedFile | null> {
  const table = buildExportTable(entries, dataset, notes);
  if (!table.rows.length) return null;
  return exportWorkbook(
    [{ name: he.exportSheet.sheetName, table }],
    he.exportSheet.fileBase,
    loadXlsx,
  );
}
