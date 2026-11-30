import { beforeEach, describe, expect, it } from 'vitest';
import { FIXTURE_SOURCE, fixtureDataset, loadFixture } from '@/test/fixtures/dataset';
import { DEFAULT_FILTERS, PREFERRED_VIEWS, preferredViewOf } from '@/domain/filters';
import { NOTE_NO } from '@/domain/notes';
import { activateDataset, loadFromDatabase, loadWorkbookRows } from '@/store/actions';
import { EMPTY_DATASET, useDatasetStore } from '@/store/datasetStore';
import { PAGE_SIZE, useFiltersStore } from '@/store/filtersStore';
import { useMyListStore } from '@/store/myListStore';
import { isSheetTab, TOAST_MS, useUiStore } from '@/store/uiStore';
import { row } from '@/test/factories';

const filters = () => useFiltersStore.getState();

const DB_SOURCE = { kind: 'database', ...FIXTURE_SOURCE } as const;

beforeEach(() => {
  activateDataset(fixtureDataset, DB_SOURCE);
  useMyListStore.setState({ entries: [], orientation: {} });
});

describe('filtersStore', () => {
  it('starts from defaults', () => {
    expect(filters().filters).toEqual(DEFAULT_FILTERS);
    expect(filters().visibleCount).toBe(PAGE_SIZE);
  });

  it('parses number inputs and keeps the raw text', () => {
    filters().setInput('budgetMin', '1500');
    filters().setInput('floorMax', '-1');
    filters().setInput('budgetMax', 'abc');
    expect(filters().filters).toMatchObject({ budgetMin: 1500, floorMax: -1, budgetMax: 0 });
    expect(filters().inputs).toMatchObject({ budgetMin: '1500', floorMax: '-1', budgetMax: 'abc' });
  });

  it('toggles chips and picks buildings from the map', () => {
    filters().toggleRoom(4);
    filters().toggleRoom(5);
    filters().toggleRoom(4);
    filters().toggleFlag('garden');
    filters().toggleStorageFloor('-1');
    filters().setCategory('free');
    filters().setSortPreset('area');
    filters().toggleBuilding('A1');
    filters().toggleBuilding('B2');
    expect(filters().filters).toMatchObject({
      rooms: [5],
      flags: ['garden'],
      storageFloors: ['-1'],
      category: 'free',
      sort: [{ field: 'area', dir: 'desc' }],
      buildings: ['A1', 'B2'],
    });
    filters().pickBuilding('A1');
    expect(filters().filters.buildings).toEqual(['A1']);
    filters().pickBuilding('A1');
    expect(filters().filters.buildings).toEqual([]);
  });

  it('pages in steps of 40 and resets paging on any filter change', () => {
    filters().showMore();
    filters().showMore();
    expect(filters().visibleCount).toBe(3 * PAGE_SIZE);
    filters().toggleRoom(3);
    expect(filters().visibleCount).toBe(PAGE_SIZE);
    filters().showMore();
    filters().setInput('floorMin', '2');
    expect(filters().visibleCount).toBe(PAGE_SIZE);
  });

  it('keeps the raw search text and stores parsed tokens', () => {
    filters().showMore();
    filters().setTypeQuery('t5a, am');
    expect(filters().typeQueryText).toBe('t5a, am');
    expect(filters().filters.typeQuery).toEqual(['T5A', 'AM']);
    expect(filters().visibleCount).toBe(PAGE_SIZE);
  });

  it('edits sort levels and applies presets', () => {
    filters().setSortField(0, 'rooms');
    filters().addSortLevel();
    filters().setSortField(1, 'floor');
    filters().toggleSortDir(1);
    expect(filters().filters.sort).toEqual([
      { field: 'rooms', dir: 'asc' },
      { field: 'floor', dir: 'desc' },
    ]);
    filters().moveSortLevel(1, -1);
    expect(filters().filters.sort.map((l) => l.field)).toEqual(['floor', 'rooms']);
    filters().showMore();
    filters().removeSortLevel(0);
    expect(filters().filters.sort).toEqual([{ field: 'rooms', dir: 'asc' }]);
    expect(filters().visibleCount).toBe(PAGE_SIZE);
    filters().setSortPreset('id');
    expect(filters().filters.sort.map((l) => l.field)).toEqual(['building', 'number']);
  });

  it('resets everything', () => {
    filters().setInput('budgetMin', '900');
    filters().toggleRoom(6);
    filters().setTypeQuery('T5');
    filters().addSortLevel();
    filters().reset();
    expect(filters().filters).toEqual(DEFAULT_FILTERS);
    expect(filters().inputs.budgetMin).toBe('');
    expect(filters().typeQueryText).toBe('');
  });

  it('applies the preferred-apartments view in place of every filter', () => {
    filters().setInput('budgetMin', '900');
    filters().toggleBuilding('A1');
    filters().setTypeQuery('T5');
    expect(preferredViewOf(filters().filters)).toBeNull();
    filters().applyPreferred('rank1');
    expect(filters().filters).toBe(PREFERRED_VIEWS.rank1);
    expect(preferredViewOf(filters().filters)).toBe('rank1');
    expect(filters().filters).toMatchObject({
      category: 'target',
      rooms: [5, 5.5],
      buildings: [],
      budgetMin: 0,
      notes: {
        garbage_chute: [NOTE_NO],
        view_type: ['נוף פתוח'],
        air_directions: ['3', '4'],
      },
      sort: [
        { field: 'rooms', dir: 'desc' },
        { field: 'note:view_type', dir: 'desc' },
        { field: 'note:building_height', dir: 'desc' },
        { field: 'floor', dir: 'desc' },
      ],
    });
    expect(filters().inputs.budgetMin).toBe('');
    expect(filters().typeQueryText).toBe('');
  });

  it('rank2 is rank1 with 2 air directions', () => {
    filters().applyPreferred('rank2');
    expect(preferredViewOf(filters().filters)).toBe('rank2');
    const { notes, ...rest } = PREFERRED_VIEWS.rank2;
    const { notes: notes1, ...rest1 } = PREFERRED_VIEWS.rank1;
    expect(rest).toEqual(rest1);
    expect(notes).toEqual({ ...notes1, air_directions: ['2'] });
  });

  it('rank3 is rank1 with a regular view', () => {
    filters().applyPreferred('rank3');
    expect(preferredViewOf(filters().filters)).toBe('rank3');
    const { notes, ...rest } = PREFERRED_VIEWS.rank3;
    const { notes: notes1, ...rest1 } = PREFERRED_VIEWS.rank1;
    expect(rest).toEqual(rest1);
    expect(notes).toEqual({ ...notes1, view_type: ['נוף רגיל'] });
  });
});

describe('dataset actions', () => {
  it('loads uploaded rows: new dataset, filters reset, missing list entries dropped', () => {
    useMyListStore.getState().toggle('A1-1');
    useMyListStore.getState().toggle('A1-2');
    filters().toggleRoom(3);
    const d = loadWorkbookRows(
      [row({ building: 'A1', unit: 2 }), row({ building: 'B2', unit: 1 })],
      'new.xlsx',
    );
    expect(useDatasetStore.getState().dataset).toBe(d);
    expect(useDatasetStore.getState().source).toEqual({ kind: 'file', fileName: 'new.xlsx' });
    expect(d.meta).toBe(fixtureDataset.meta);
    expect(filters().filters).toEqual(DEFAULT_FILTERS);
    expect(useMyListStore.getState().entries.map((e) => e.id)).toEqual(['A1-2']);
  });

  it('goes back to the database data after an upload', async () => {
    loadWorkbookRows([row()], 'x.xlsx');
    await loadFromDatabase(loadFixture);
    expect(useDatasetStore.getState().dataset).toBe(fixtureDataset);
    expect(useDatasetStore.getState().source).toEqual(DB_SOURCE);
    expect(useDatasetStore.getState().status).toBe('ready');
  });

  it('first load: idle → loading → ready, without touching saved list entries before', async () => {
    useDatasetStore.setState({ status: 'idle', dataset: EMPTY_DATASET, source: null });
    let resolve = (): void => undefined;
    const pending = loadFromDatabase(
      () =>
        new Promise(
          (r) => (resolve = () => r({ dataset: fixtureDataset, source: FIXTURE_SOURCE })),
        ),
    );
    expect(useDatasetStore.getState().status).toBe('loading');
    resolve();
    await pending;
    expect(useDatasetStore.getState()).toMatchObject({
      status: 'ready',
      error: null,
      source: DB_SOURCE,
    });
  });

  it('first load failure: status error with the message, retry recovers', async () => {
    useDatasetStore.setState({ status: 'idle', dataset: EMPTY_DATASET, source: null });
    await expect(loadFromDatabase(() => Promise.reject(new Error('503')))).rejects.toThrow('503');
    expect(useDatasetStore.getState()).toMatchObject({ status: 'error', error: '503' });
    await loadFromDatabase(loadFixture);
    expect(useDatasetStore.getState().status).toBe('ready');
  });

  it('a failed reload keeps the current data on screen', async () => {
    const d = loadWorkbookRows([row()], 'x.xlsx');
    await expect(loadFromDatabase(() => Promise.reject(new Error('down')))).rejects.toThrow();
    expect(useDatasetStore.getState()).toMatchObject({ status: 'ready', dataset: d });
  });

  it('shares one request between concurrent loads', async () => {
    let calls = 0;
    const load = () => {
      calls++;
      return loadFixture();
    };
    await Promise.all([loadFromDatabase(load), loadFromDatabase(load)]);
    expect(calls).toBe(1);
  });
});

describe('uiStore', () => {
  it('validates sheet tabs', () => {
    expect(isSheetTab('building')).toBe(true);
    expect(isSheetTab('3d')).toBe(false);
  });

  it('keeps one toast at a time and only clears the current one', () => {
    const ui = () => useUiStore.getState();
    ui().showToast('a');
    const first = ui().toast!.id;
    ui().showToast('b');
    ui().clearToast(first);
    expect(ui().toast?.message).toBe('b');
    ui().clearToast(ui().toast!.id);
    expect(ui().toast).toBeNull();
    expect(TOAST_MS).toBe(3200);
  });

  it('remembers the last sheet tab and the dismissed notice', () => {
    useUiStore.getState().setLastSheetTab('schematic');
    useUiStore.getState().dismissNotice();
    expect(useUiStore.getState()).toMatchObject({
      lastSheetTab: 'schematic',
      noticeDismissed: true,
    });
  });
});
