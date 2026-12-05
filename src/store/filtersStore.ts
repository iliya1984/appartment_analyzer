import { create } from 'zustand';
import {
  DEFAULT_FILTERS,
  type CategoryFilter,
  type Filters,
  type FlagFilter,
  type RoomsFilter,
  parseBudgetInput,
  parseFloorInput,
  pickSingleBuilding,
  toggleIn,
} from '@/domain/filters';
import { parseTypeQuery } from '@/domain/search';
import type { BalconyDirection } from '@/domain/types';
import {
  addSortLevel,
  moveSortLevel,
  promoteSortField,
  removeSortLevel,
  SORT_PRESETS,
  type SortField,
  type SortKey,
  setSortLevelField,
  toggleSortLevelDir,
} from '@/domain/sort';
import { usePreferredViewsStore } from './preferredViewsStore';

/** Cards shown initially and added by each "show more". */
export const PAGE_SIZE = 40;

/** Raw text of the number inputs (kept so partially typed values are not lost). */
export interface FilterInputs {
  budgetMin: string;
  budgetMax: string;
  floorMin: string;
  floorMax: string;
}

const EMPTY_INPUTS: FilterInputs = { budgetMin: '', budgetMax: '', floorMin: '', floorMax: '' };

interface FiltersState {
  filters: Filters;
  inputs: FilterInputs;
  /** Raw text of the apartment-type search field. */
  typeQueryText: string;
  visibleCount: number;
  setInput: (field: keyof FilterInputs, text: string) => void;
  setTypeQuery: (text: string) => void;
  toggleRoom: (rooms: RoomsFilter) => void;
  toggleBuilding: (building: string) => void;
  /** Map behaviour: select only this building, or clear it if it is the only one selected. */
  pickBuilding: (building: string) => void;
  setCategory: (category: CategoryFilter) => void;
  toggleFlag: (flag: FlagFilter) => void;
  toggleStorageFloor: (floor: string) => void;
  toggleBalconyDirection: (direction: BalconyDirection) => void;
  /** Adds or removes one accepted value of a note filter. */
  toggleNoteFilter: (code: string, value: string) => void;
  /** Replaces all sort levels with a quick-sort preset. */
  setSortPreset: (key: SortKey) => void;
  addSortLevel: () => void;
  removeSortLevel: (index: number) => void;
  setSortField: (index: number, field: SortField) => void;
  toggleSortDir: (index: number) => void;
  moveSortLevel: (index: number, delta: -1 | 1) => void;
  /** Table header click: the field becomes the first sort level, or its direction flips. */
  sortByField: (field: SortField) => void;
  showMore: () => void;
  reset: () => void;
  /** Replaces every filter and the sort with a preferred-apartments view (config/preferred-views.json). */
  applyPreferred: (id: string) => void;
}

export const useFiltersStore = create<FiltersState>()((set) => {
  /** Every filter change starts again from the first page. */
  const update = (fn: (f: Filters) => Partial<Filters>) =>
    set((s) => ({ filters: { ...s.filters, ...fn(s.filters) }, visibleCount: PAGE_SIZE }));

  return {
    filters: DEFAULT_FILTERS,
    inputs: EMPTY_INPUTS,
    typeQueryText: '',
    visibleCount: PAGE_SIZE,
    setInput: (field, text) =>
      set((s) => {
        const value =
          field === 'budgetMin' || field === 'budgetMax'
            ? parseBudgetInput(text)
            : parseFloorInput(text);
        return {
          inputs: { ...s.inputs, [field]: text },
          filters: { ...s.filters, [field]: value },
          visibleCount: PAGE_SIZE,
        };
      }),
    setTypeQuery: (text) =>
      set((s) => ({
        typeQueryText: text,
        filters: { ...s.filters, typeQuery: parseTypeQuery(text) },
        visibleCount: PAGE_SIZE,
      })),
    toggleRoom: (rooms) => update((f) => ({ rooms: toggleIn(f.rooms, rooms) })),
    toggleBuilding: (b) => update((f) => ({ buildings: toggleIn(f.buildings, b) })),
    pickBuilding: (b) => update((f) => ({ buildings: pickSingleBuilding(f.buildings, b) })),
    setCategory: (category) => update(() => ({ category })),
    toggleFlag: (flag) => update((f) => ({ flags: toggleIn(f.flags, flag) })),
    toggleStorageFloor: (floor) =>
      update((f) => ({ storageFloors: toggleIn(f.storageFloors, floor) })),
    toggleBalconyDirection: (d) =>
      update((f) => ({ balconyDirections: toggleIn(f.balconyDirections, d) })),
    toggleNoteFilter: (code, value) =>
      update((f) => ({ notes: { ...f.notes, [code]: toggleIn(f.notes[code] ?? [], value) } })),
    setSortPreset: (key) => update(() => ({ sort: SORT_PRESETS[key] })),
    addSortLevel: () => update((f) => ({ sort: addSortLevel(f.sort) })),
    removeSortLevel: (i) => update((f) => ({ sort: removeSortLevel(f.sort, i) })),
    setSortField: (i, field) => update((f) => ({ sort: setSortLevelField(f.sort, i, field) })),
    toggleSortDir: (i) => update((f) => ({ sort: toggleSortLevelDir(f.sort, i) })),
    moveSortLevel: (i, delta) => update((f) => ({ sort: moveSortLevel(f.sort, i, delta) })),
    sortByField: (field) => update((f) => ({ sort: promoteSortField(f.sort, field) })),
    showMore: () => set((s) => ({ visibleCount: s.visibleCount + PAGE_SIZE })),
    reset: () =>
      set({
        filters: DEFAULT_FILTERS,
        inputs: EMPTY_INPUTS,
        typeQueryText: '',
        visibleCount: PAGE_SIZE,
      }),
    applyPreferred: (id) => {
      const view = usePreferredViewsStore.getState().views.find((v) => v.id === id);
      if (!view) return;
      const { filters } = view;
      const text = (n: number | null, none: number | null) => (n === none ? '' : String(n));
      set({
        filters,
        inputs: {
          budgetMin: text(filters.budgetMin, 0),
          budgetMax: text(filters.budgetMax, 0),
          floorMin: text(filters.floorMin, null),
          floorMax: text(filters.floorMax, null),
        },
        typeQueryText: view.typeQueryText,
        visibleCount: PAGE_SIZE,
      });
    },
  };
});
