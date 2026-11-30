import type { ReactNode } from 'react';
import { categoryLabel, floorLabel, fmt, kindLabel, m2, money, pct } from '@/domain/format';
import { DELTA_THRESHOLD } from '@/domain/insights';
import { noteAnswer, noteValue, type NoteKind, type NotesSnapshot } from '@/domain/notes';
import { sortFieldOfNote, type SortField } from '@/domain/sort';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';

/*
 * ---- Configuration: the columns of the results table ----
 *
 * TABLE_COLUMNS lists the columns in display order (the first is on the right). Remove an id to
 * hide its column, or move it to reorder. 'notes' stands for one column per note kind (in the
 * database's order), minus the codes in TABLE_HIDDEN_NOTES.
 */
export const TABLE_COLUMNS: readonly TableColumnId[] = [
  'myList',
  'apartment',
  'plan',
  'floor',
  'rooms',
  'area',
  'outdoor',
  'price',
  'pricePerSqm',
  'delta',
  'planType',
  'saleType',
  'kind',
  'category',
  'balcony',
  'airDirections',
  'storageFloor',
  'storageArea',
  'parking',
  'notes',
];

/**
 * Note codes without a column of their own. air_directions has the same count as the built-in
 * 'airDirections' column.
 */
export const TABLE_HIDDEN_NOTES: readonly string[] = ['air_directions'];

// ---- Column definitions ----

export type TableColumnId =
  | 'myList'
  | 'apartment'
  | 'building'
  | 'number'
  | 'plan'
  | 'floor'
  | 'rooms'
  | 'area'
  | 'outdoor'
  | 'price'
  | 'pricePerSqm'
  | 'delta'
  | 'planType'
  | 'saleType'
  | 'kind'
  | 'category'
  | 'balcony'
  | 'airDirections'
  | 'storageFloor'
  | 'storageArea'
  | 'parking'
  | 'notes';

/** Columns drawn by the table itself (links and buttons), not by a `cell` function. */
export type SpecialCell = 'myList' | 'apartment' | 'plan';

export interface TableColumn {
  key: string;
  head: string;
  /** Header click sorts by this field; no sorting without one. */
  sort?: SortField;
  numeric?: boolean;
  /** Text tone of the cell (e.g. the peer delta). */
  tone?: (a: Apartment) => 'good' | 'bad' | undefined;
  special?: SpecialCell;
  cell: (a: Apartment) => ReactNode;
}

const C = he.list.columns;
const dash = '—';
const none = () => null;

const BASE: Readonly<Record<Exclude<TableColumnId, 'notes'>, TableColumn>> = {
  myList: { key: 'myList', head: C.myList, special: 'myList', cell: none },
  apartment: {
    key: 'apartment',
    head: C.apartment,
    sort: 'building',
    special: 'apartment',
    cell: none,
  },
  building: { key: 'building', head: C.building, sort: 'building', cell: (a) => a.building },
  number: { key: 'number', head: C.number, sort: 'number', numeric: true, cell: (a) => a.number },
  plan: { key: 'plan', head: C.plan, special: 'plan', cell: none },
  floor: {
    key: 'floor',
    head: C.floor,
    sort: 'floor',
    numeric: true,
    cell: (a) => floorLabel(a.floor),
  },
  rooms: { key: 'rooms', head: C.rooms, sort: 'rooms', numeric: true, cell: (a) => a.rooms },
  area: { key: 'area', head: C.area, sort: 'area', numeric: true, cell: (a) => m2(a.area) },
  outdoor: {
    key: 'outdoor',
    head: C.outdoor,
    sort: 'outdoor',
    numeric: true,
    cell: (a) => (a.outdoor ? m2(a.outdoor) : dash),
  },
  price: {
    key: 'price',
    head: C.price,
    sort: 'price',
    numeric: true,
    cell: (a) => (a.price != null ? money(a.price) : he.common.notPublished),
  },
  pricePerSqm: {
    key: 'pricePerSqm',
    head: C.pricePerSqm,
    sort: 'pricePerSqm',
    numeric: true,
    cell: (a) => (a.pricePerSqm != null ? fmt(a.pricePerSqm) : dash),
  },
  delta: {
    key: 'delta',
    head: C.delta,
    sort: 'delta',
    numeric: true,
    tone: (a) => {
      const d = a.comparison?.delta;
      if (d == null) return undefined;
      return d <= -DELTA_THRESHOLD ? 'good' : d >= DELTA_THRESHOLD ? 'bad' : undefined;
    },
    cell: (a) => (a.comparison ? pct(a.comparison.delta) : dash),
  },
  planType: { key: 'planType', head: C.planType, sort: 'planType', cell: (a) => a.planType },
  saleType: { key: 'saleType', head: C.saleType, cell: (a) => a.saleType },
  kind: { key: 'kind', head: C.kind, cell: (a) => kindLabel(a.kind) },
  category: { key: 'category', head: C.category, cell: (a) => categoryLabel(a.category) },
  balcony: {
    key: 'balcony',
    head: C.balcony,
    sort: 'balcony',
    cell: (a) => (a.balconyDirection ? he.balconyDirections[a.balconyDirection] : dash),
  },
  airDirections: {
    key: 'airDirections',
    head: C.airDirections,
    sort: 'airDirections',
    numeric: true,
    cell: (a) => a.airDirections ?? dash,
  },
  storageFloor: {
    key: 'storageFloor',
    head: C.storageFloor,
    cell: (a) => (a.storage.floor === 'קרקע' ? he.filters.storageOptions.ground : a.storage.floor),
  },
  storageArea: {
    key: 'storageArea',
    head: C.storageArea,
    sort: 'storageArea',
    numeric: true,
    cell: (a) => (a.storage.area ? m2(a.storage.area) : dash),
  },
  parking: { key: 'parking', head: C.parking, numeric: true, cell: (a) => a.parking },
};

/** A note column: its text, כן when checked, a dash otherwise. Sorted like the note. */
function noteColumn(kind: NoteKind, notes: NotesSnapshot): TableColumn {
  return {
    key: `note:${kind.code}`,
    head: kind.label,
    sort: sortFieldOfNote(kind.code),
    cell: (a) =>
      noteValue(notes, a.id, kind.code) ??
      (noteAnswer(notes, a.id, kind.code) ? he.notes.yes : dash),
  };
}

/** The table's columns from the configuration, with the note columns of the loaded kinds. */
export function tableColumns(
  notes: NotesSnapshot,
  config: readonly TableColumnId[] = TABLE_COLUMNS,
  hiddenNotes: readonly string[] = TABLE_HIDDEN_NOTES,
): TableColumn[] {
  return config.flatMap((id) =>
    id === 'notes'
      ? notes.kinds.filter((k) => !hiddenNotes.includes(k.code)).map((k) => noteColumn(k, notes))
      : [BASE[id]],
  );
}
