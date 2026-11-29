import { categoryLabel, kindLabel } from '@/domain/format';
import { noteAnswer, noteValue, type NotesSnapshot } from '@/domain/notes';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';
import type { Cell, ExportColumn, NumberFormat } from './exportTable';

type ApartmentValue = (a: Apartment) => Cell;

/** Values of the shared apartment columns, in `he.exportSheet.apartmentHead` order. */
const VALUES: readonly (readonly [ApartmentValue, NumberFormat?])[] = [
  [(a) => a.building],
  [(a) => a.number],
  [(a) => a.floor],
  [(a) => a.rooms],
  [(a) => a.area],
  [(a) => a.outdoor],
  [(a) => kindLabel(a.kind)],
  [(a) => a.planType],
  [(a) => a.saleType],
  [(a) => a.price ?? he.common.notPublished, '#,##0'],
  [(a) => (a.pricePerSqm != null ? Math.round(a.pricePerSqm) : '')],
  [(a) => (a.comparison ? +a.comparison.delta.toFixed(4) : ''), '0.0%'],
  [(a) => categoryLabel(a.category)],
  [(a) => a.storage.no],
  [(a) => a.storage.floor],
  [(a) => a.storage.area],
  [(a) => a.parking],
];

/**
 * The apartment columns shared by every export. `get` maps an export row to its apartment,
 * so the same columns work for list entries and for plain apartments.
 */
export function apartmentColumns<R>(get: (row: R) => Apartment): ExportColumn<R>[] {
  return he.exportSheet.apartmentHead.map((head, i) => {
    const [value, format] = VALUES[i] ?? [() => ''];
    return { head, value: (r: R) => value(get(r)), ...(format ? { format } : {}) };
  });
}

/**
 * One column per note kind, in display order, headed by the note's description, with the
 * values כן / לא, or the note's text when it has one (e.g. "סוג נוף": נוף לים). No columns
 * without a snapshot (the notes could not be loaded).
 */
export function noteColumns<R>(
  notes: NotesSnapshot | null | undefined,
  get: (row: R) => Apartment,
): ExportColumn<R>[] {
  if (!notes) return [];
  return notes.kinds.map((k) => ({
    head: k.label,
    value: (r: R) =>
      noteValue(notes, get(r).id, k.code) ??
      (noteAnswer(notes, get(r).id, k.code) ? he.notes.yes : he.notes.no),
    width: Math.max(10, k.label.length + 2),
  }));
}

/**
 * The balcony direction column, when the database had directions (`hasData`); none otherwise,
 * so a file made without them keeps the legacy columns. Unknown directions are left empty.
 */
export function balconyColumns<R>(hasData: boolean, get: (row: R) => Apartment): ExportColumn<R>[] {
  if (!hasData) return [];
  return [
    {
      head: he.balconyDirection,
      value: (r: R) => {
        const d = get(r).balconyDirection;
        return d ? he.balconyDirections[d] : '';
      },
      width: 12,
    },
  ];
}
