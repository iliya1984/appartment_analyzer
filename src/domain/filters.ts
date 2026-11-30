import { EMPTY_NOTES, NOTE_NO, noteFilterValue, type NotesSnapshot } from './notes';
import { he } from '@/i18n/he';
import { matchesTypeQuery } from './search';
import { DEFAULT_SORT, type SortSpec, sortApartments } from './sort';
import { type Apartment, BALCONY_DIRECTIONS, type BalconyDirection, type Dataset } from './types';

export type CategoryFilter = 'all' | 'target' | 'free';
export type FlagFilter = 'garden' | 'pent' | 'top';
/** 3 = fewer than 4 rooms, 6 = six or more; the others match the exact number of rooms. */
export type RoomsFilter = 3 | 4 | 4.5 | 5 | 5.5 | 6;

export const ROOM_FILTERS: readonly RoomsFilter[] = [3, 4, 4.5, 5, 5.5, 6];

/** Whether the apartment matches one rooms chip. */
export function matchesRooms(a: Apartment, r: RoomsFilter): boolean {
  if (r === 3) return a.rooms < 4;
  if (r === 6) return a.rooms >= 6;
  return a.rooms === r;
}
/** Flags offered in the panel; garden / pent still filter (golden master) but have no chip. */
export const FLAG_FILTERS: readonly FlagFilter[] = ['top'];
export const CATEGORY_FILTERS: readonly CategoryFilter[] = ['all', 'target', 'free'];
/** Storage levels offered in the filter (values match `StorageUnit.floor`). */
export const STORAGE_FILTERS = ['קרקע', '-1', '-2'] as const;
/** Balcony directions offered in the filter, in compass order. */
export const BALCONY_FILTERS: readonly BalconyDirection[] = BALCONY_DIRECTIONS;

export interface Filters {
  /** Thousands of ₪; 0 = no limit. */
  budgetMin: number;
  /** Thousands of ₪; 0 = no limit. */
  budgetMax: number;
  rooms: readonly RoomsFilter[];
  floorMin: number | null;
  floorMax: number | null;
  buildings: readonly string[];
  category: CategoryFilter;
  flags: readonly FlagFilter[];
  storageFloors: readonly string[];
  /** Balcony directions; apartments without a known direction never match a non-empty list. */
  balconyDirections: readonly BalconyDirection[];
  /** Normalised apartment-type tokens (see `parseTypeQuery`); empty = no restriction. */
  typeQuery: readonly string[];
  /**
   * Note filters: note code → the accepted filter values (see `noteFilterValue`: the note text,
   * or NOTE_YES / NOTE_NO). A code with no values does not filter.
   */
  notes: Readonly<Record<string, readonly string[]>>;
  /** Sort levels, most significant first. */
  sort: SortSpec;
}

export const DEFAULT_FILTERS: Filters = Object.freeze({
  budgetMin: 0,
  budgetMax: 0,
  rooms: [],
  floorMin: null,
  floorMax: null,
  buildings: [],
  category: 'all',
  flags: [],
  storageFloors: [],
  balconyDirections: [],
  typeQuery: [],
  notes: {},
  sort: DEFAULT_SORT,
});

/** The preferred-apartments views ("תצוגת דירות מועדפות" dropdown), in menu order. */
export const PREFERRED_VIEW_KEYS = ['rank1', 'rank2', 'rank3'] as const;
export type PreferredViewKey = (typeof PREFERRED_VIEW_KEYS)[number];

export const isPreferredViewKey = (v: string): v is PreferredViewKey =>
  (PREFERRED_VIEW_KEYS as readonly string[]).includes(v);

/** Rooms, view type, building height (the notes' numeric codes, best first), floor; all descending. */
const PREFERRED_SORT: SortSpec = [
  { field: 'rooms', dir: 'desc' },
  { field: 'note:view_type', dir: 'desc' },
  { field: 'note:building_height', dir: 'desc' },
  { field: 'floor', dir: 'desc' },
];

/**
 * Each view replaces every filter and the sort.
 * - rank1 ("דירוג 1") / rank2 ("דירוג 2"): target price, 5 / 5.5 rooms, no garbage chute, open
 *   view, and 3 or 4 (rank1) / 2 (rank2) air directions.
 * - rank3 ("דירוג 3"): rank1 with a regular view.
 */
export const PREFERRED_VIEWS: Readonly<Record<PreferredViewKey, Filters>> = Object.freeze({
  rank1: target5Rooms(he.notes.computedValues.viewType.open, ['3', '4']),
  rank2: target5Rooms(he.notes.computedValues.viewType.open, ['2']),
  rank3: target5Rooms(he.notes.computedValues.viewType.regular, ['3', '4']),
});

/** Target price, 5 / 5.5 rooms, no garbage chute, with this view type and air-direction counts. */
function target5Rooms(viewType: string, airDirections: readonly string[]): Filters {
  return Object.freeze<Filters>({
    ...DEFAULT_FILTERS,
    category: 'target',
    rooms: [5, 5.5],
    notes: {
      garbage_chute: [NOTE_NO],
      view_type: [viewType],
      air_directions: airDirections,
    },
    sort: PREFERRED_SORT,
  });
}

/** The preferred view the filters are exactly (still unchanged), or null. */
export const preferredViewOf = (f: Filters): PreferredViewKey | null =>
  PREFERRED_VIEW_KEYS.find((k) => PREFERRED_VIEWS[k] === f) ?? null;

/**
 * True when the apartment passes every active filter (sort is ignored). `notes` is needed only
 * for note filters (without it every note is unchecked).
 */
export function matches(a: Apartment, f: Filters, notes: NotesSnapshot = EMPTY_NOTES): boolean {
  if (f.budgetMin && (a.price == null || a.price < f.budgetMin * 1000)) return false;
  if (f.budgetMax && (a.price == null || a.price > f.budgetMax * 1000)) return false;
  if (f.rooms.length && !f.rooms.some((r) => matchesRooms(a, r))) return false;
  if (f.floorMin != null && a.floor < f.floorMin) return false;
  if (f.floorMax != null && a.floor > f.floorMax) return false;
  if (f.buildings.length && !f.buildings.includes(a.building)) return false;
  if (f.category !== 'all' && a.category !== f.category) return false;
  if (f.flags.includes('garden') && a.kind !== 'G') return false;
  if (f.flags.includes('pent') && a.kind !== 'P') return false;
  if (f.flags.includes('top') && !a.isTopFloor) return false;
  if (f.storageFloors.length && !f.storageFloors.includes(a.storage.floor)) return false;
  if (
    f.balconyDirections.length &&
    (a.balconyDirection == null || !f.balconyDirections.includes(a.balconyDirection))
  )
    return false;
  if (f.typeQuery.length && !matchesTypeQuery(a, f.typeQuery)) return false;
  for (const [code, values] of Object.entries(f.notes))
    if (values.length && !values.includes(noteFilterValue(notes, a.id, code))) return false;
  return true;
}

/** Matching apartments in the selected sort order. */
export function applyFilters(
  dataset: Dataset,
  f: Filters,
  notes: NotesSnapshot = EMPTY_NOTES,
): Apartment[] {
  return sortApartments(
    dataset.apartments.filter((a) => matches(a, f, notes)),
    f.sort,
    dataset.buildings,
    notes,
  );
}

/** Budget input (thousands of ₪): empty / invalid / negative → 0 (no limit). */
export function parseBudgetInput(value: string): number {
  const v = value.trim();
  if (v === '') return 0;
  const n = Math.max(0, Number(v));
  return Number.isNaN(n) ? 0 : n;
}

/** Floor input: empty or invalid → null (no limit). Negative floors are allowed. */
export function parseFloorInput(value: string): number | null {
  const v = value.trim();
  if (v === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

/** Toggle a value in a readonly list, returning a new list. */
export function toggleIn<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

/** Map click: select only this building, or clear when it is already the single selection. */
export function pickSingleBuilding(current: readonly string[], building: string): string[] {
  return current.length === 1 && current[0] === building ? [] : [building];
}

/** True when at least one apartment has a balcony direction (the database had the data). */
export const hasBalconyDirections = (apartments: readonly Apartment[]): boolean =>
  apartments.some((a) => a.balconyDirection != null);

/** Number of matching apartments per building. */
export function countByBuilding(
  apartments: readonly Apartment[],
  f: Filters,
  notes: NotesSnapshot = EMPTY_NOTES,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const a of apartments) {
    if (matches(a, f, notes)) counts.set(a.building, (counts.get(a.building) ?? 0) + 1);
  }
  return counts;
}
