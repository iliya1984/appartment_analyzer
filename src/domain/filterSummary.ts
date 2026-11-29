import { he } from '@/i18n/he';
import type { Filters } from './filters';
import { EMPTY_NOTES, NOTE_NO, NOTE_YES, noteHasValues, type NotesSnapshot } from './notes';
import { noteCodeOf, type SortDir, type SortField, type SortLevel, type SortSpec } from './sort';

const T = he.filters;
const R = he.resultsSheet;

/** The label of a note kind (its code when the notes are not loaded). */
const noteLabel = (notes: NotesSnapshot, code: string): string =>
  notes.kinds.find((k) => k.code === code)?.label ?? code;

/** "קומה", or the note's description for a note field. */
export function sortFieldLabel(field: SortField, notes: NotesSnapshot = EMPTY_NOTES): string {
  const code = noteCodeOf(field);
  if (code != null) return noteLabel(notes, code);
  return T.sortFields[field as keyof typeof T.sortFields];
}

/** "מהגבוהה לנמוכה"; for a note, by whether it has text. */
export function sortDirLabel(
  field: SortField,
  dir: SortDir,
  notes: NotesSnapshot = EMPTY_NOTES,
): string {
  const code = noteCodeOf(field);
  if (code != null) return T.noteSortDirs[noteHasValues(notes, code) ? 'value' : 'flag'][dir];
  return T.sortDirs[field as keyof typeof T.sortDirs][dir];
}

/** "קומה (מהגבוהה לנמוכה)". */
export const describeSortLevel = (l: SortLevel, notes: NotesSnapshot = EMPTY_NOTES): string =>
  `${sortFieldLabel(l.field, notes)} (${sortDirLabel(l.field, l.dir, notes)})`;

/** "חדרים (מהמעט להרבה), ואז קומה (מהגבוהה לנמוכה)". */
export const describeSort = (spec: SortSpec, notes: NotesSnapshot = EMPTY_NOTES): string =>
  spec.map((l) => describeSortLevel(l, notes)).join(T.sortThen);

/** A note filter value as shown: כן / לא (ללא for a note with text), or the text itself. */
export function noteOptionLabel(value: string, hasValues: boolean): string {
  if (value === NOTE_YES) return he.notes.yes;
  if (value === NOTE_NO) return hasValues ? he.notes.noValue : he.notes.no;
  return value;
}

const STORAGE_LABELS: Readonly<Record<string, string>> = {
  קרקע: T.storageOptions.ground,
  '-1': T.storageOptions.minus1,
  '-2': T.storageOptions.minus2,
};

/**
 * The active filters as [label, value] pairs, in panel order, followed by the sort order.
 * Inactive filters are left out; with none active the first pair says so.
 */
export function describeFilters(
  f: Filters,
  notes: NotesSnapshot = EMPTY_NOTES,
): [string, string][] {
  const out: [string, string][] = [];
  if (f.typeQuery.length) out.push([R.search, f.typeQuery.join(', ')]);
  if (f.budgetMin) out.push([R.budgetMin, String(f.budgetMin)]);
  if (f.budgetMax) out.push([R.budgetMax, String(f.budgetMax)]);
  if (f.rooms.length) out.push([R.rooms, f.rooms.map((r) => T.roomOptions[r]).join(', ')]);
  if (f.floorMin != null) out.push([R.floorMin, String(f.floorMin)]);
  if (f.floorMax != null) out.push([R.floorMax, String(f.floorMax)]);
  if (f.buildings.length) out.push([R.building, f.buildings.join(', ')]);
  if (f.category !== 'all')
    out.push([R.category, f.category === 'target' ? he.common.target : he.common.free]);
  if (f.flags.length) out.push([R.flags, f.flags.map((x) => T.flagOptions[x]).join(', ')]);
  if (f.storageFloors.length)
    out.push([R.storage, f.storageFloors.map((s) => STORAGE_LABELS[s] ?? s).join(', ')]);
  if (f.balconyDirections.length)
    out.push([R.balcony, f.balconyDirections.map((d) => he.balconyDirections[d]).join(', ')]);
  for (const [code, values] of Object.entries(f.notes)) {
    if (!values.length) continue;
    const hasValues = noteHasValues(notes, code);
    out.push([noteLabel(notes, code), values.map((v) => noteOptionLabel(v, hasValues)).join(', ')]);
  }
  if (!out.length) out.push([R.noFilters, '']);
  out.push([R.sort, describeSort(f.sort, notes)]);
  return out;
}
