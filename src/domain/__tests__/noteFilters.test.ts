import { describe, expect, it } from 'vitest';
import { buildDataset } from '@/domain/dataset';
import {
  applyFilters,
  countByBuilding,
  DEFAULT_FILTERS,
  type Filters,
  matches,
} from '@/domain/filters';
import {
  describeFilters,
  describeSort,
  noteOptionLabel,
  sortDirLabel,
} from '@/domain/filterSummary';
import {
  apartmentNoteDisplays,
  buildNotesSnapshot,
  NOTE_NO,
  NOTE_YES,
  noteFilterOptions,
  noteFilterValue,
  noteHasValues,
  noteSortValue,
  noteValueCode,
} from '@/domain/notes';
import {
  isSortField,
  MAX_SORT_LEVELS,
  noteCodeOf,
  noteSortField,
  promoteSortField,
  type SortSpec,
  sortApartments,
  sortFieldOfNote,
} from '@/domain/sort';
import { row, testMeta } from '@/test/factories';

const dataset = buildDataset(
  [row({ unit: 1 }), row({ unit: 2 }), row({ unit: 3 }), row({ unit: 4, building: 'B1' })],
  testMeta,
);
const ids = (list: readonly { id: string }[]) => list.map((a) => a.id);

/** chute: yes/no on A1-2 and B1-4. view: text on A1-1..3. air: numbers on A1-1, A1-2. */
const notes = buildNotesSnapshot(
  [
    { code: 'chute', label: 'פיר אשפה' },
    { code: 'view', label: 'סוג נוף' },
    { code: 'air', label: 'כיווני אוויר' },
  ],
  [
    { apartmentId: 'A1-2', code: 'chute', appliesToPlanType: false, readOnly: false },
    { apartmentId: 'B1-4', code: 'chute', appliesToPlanType: false, readOnly: false },
    {
      apartmentId: 'A1-1',
      code: 'view',
      appliesToPlanType: false,
      readOnly: true,
      value: 'נוף רגיל',
    },
    {
      apartmentId: 'A1-2',
      code: 'view',
      appliesToPlanType: false,
      readOnly: true,
      value: 'נוף לים',
    },
    {
      apartmentId: 'A1-3',
      code: 'view',
      appliesToPlanType: false,
      readOnly: true,
      value: 'נוף לים',
    },
    { apartmentId: 'A1-1', code: 'air', appliesToPlanType: false, readOnly: true, value: '10' },
    { apartmentId: 'A1-2', code: 'air', appliesToPlanType: false, readOnly: true, value: '9' },
  ],
);
const f = (over: Partial<Filters>): Filters => ({ ...DEFAULT_FILTERS, ...over });

describe('note values', () => {
  it('gives each apartment one filter value: the text, or yes / no', () => {
    expect(noteFilterValue(notes, 'A1-2', 'chute')).toBe(NOTE_YES);
    expect(noteFilterValue(notes, 'A1-1', 'chute')).toBe(NOTE_NO);
    expect(noteFilterValue(notes, 'A1-2', 'view')).toBe('נוף לים');
    expect(noteFilterValue(notes, 'B1-4', 'view')).toBe(NOTE_NO);
  });

  it('lists the options: yes, then texts (numbers numerically), then no', () => {
    expect(noteFilterOptions(notes, dataset.apartments, 'chute')).toEqual([NOTE_YES, NOTE_NO]);
    expect(noteFilterOptions(notes, dataset.apartments, 'view')).toEqual([
      'נוף לים',
      'נוף רגיל',
      NOTE_NO,
    ]);
    expect(noteFilterOptions(notes, dataset.apartments, 'air')).toEqual(['9', '10', NOTE_NO]);
  });

  it('always offers yes and no for "sold", even when every apartment is not sold', () => {
    const sold = buildNotesSnapshot(
      [{ code: 'sold', label: 'נמכר' }],
      dataset.apartments.map((a) => ({
        apartmentId: a.id,
        code: 'sold',
        appliesToPlanType: false,
        readOnly: true,
        value: 'לא',
      })),
    );
    expect(noteFilterOptions(sold, dataset.apartments, 'sold')).toEqual(['כן', 'לא']);
    expect(noteValueCode('sold', 'כן')).toBe(1);
  });

  it('labels options; "no" is "ללא" for a note with text', () => {
    expect(noteOptionLabel(NOTE_YES, false)).toBe('כן');
    expect(noteOptionLabel(NOTE_NO, false)).toBe('לא');
    expect(noteOptionLabel(NOTE_NO, true)).toBe('ללא');
    expect(noteOptionLabel('נוף לים', true)).toBe('נוף לים');
  });

  it('sorts by number, text, or checked; a missing text is null', () => {
    expect(noteHasValues(notes, 'chute')).toBe(false);
    expect(noteHasValues(notes, 'view')).toBe(true);
    expect(noteSortValue(notes, 'A1-2', 'chute', false)).toBe(1);
    expect(noteSortValue(notes, 'A1-1', 'chute', false)).toBe(0);
    expect(noteSortValue(notes, 'A1-1', 'air', true)).toBe(10);
    expect(noteSortValue(notes, 'A1-1', 'view', true)).toBe('נוף רגיל');
    expect(noteSortValue(notes, 'B1-4', 'view', true)).toBeNull();
  });

  it('shows the true notes of an apartment, with their text', () => {
    expect(apartmentNoteDisplays(notes, 'A1-2')).toEqual([
      { code: 'chute', label: 'פיר אשפה' },
      { code: 'view', label: 'סוג נוף', value: 'נוף לים' },
      { code: 'air', label: 'כיווני אוויר', value: '9' },
    ]);
    expect(apartmentNoteDisplays(notes, 'B1-4')).toEqual([{ code: 'chute', label: 'פיר אשפה' }]);
  });
});

describe('note filters', () => {
  it('keeps the apartments whose note value is selected', () => {
    const run = (n: Filters['notes']) => ids(applyFilters(dataset, f({ notes: n }), notes));
    expect(run({ chute: [NOTE_YES] })).toEqual(['A1-2', 'B1-4']);
    expect(run({ chute: [NOTE_NO] })).toEqual(['A1-1', 'A1-3']);
    expect(run({ view: ['נוף לים'], chute: [NOTE_YES] })).toEqual(['A1-2']);
    expect(run({ chute: [] })).toHaveLength(4);
  });

  it('counts per building with the note filters', () => {
    const counts = countByBuilding(dataset.apartments, f({ notes: { chute: [NOTE_YES] } }), notes);
    expect(Object.fromEntries(counts)).toEqual({ A1: 1, B1: 1 });
  });

  it('treats every note as unchecked without a snapshot', () => {
    const a = dataset.byId.get('A1-2');
    expect(a && matches(a, f({ notes: { chute: [NOTE_YES] } }))).toBe(false);
  });

  it('describes note filters with the kind label', () => {
    const rows = describeFilters(f({ notes: { view: ['נוף לים', NOTE_NO], chute: [] } }), notes);
    expect(rows[0]).toEqual(['סוג נוף', 'נוף לים, ללא']);
  });
});

describe('note sort fields', () => {
  it('names note fields note:<code>', () => {
    expect(noteSortField('view')).toBe('note:view');
    expect(noteCodeOf('note:view')).toBe('view');
    expect(noteCodeOf('price')).toBeNull();
    expect(isSortField('note:view')).toBe(true);
    expect(isSortField('note:')).toBe(false);
    expect(isSortField('nope')).toBe(false);
    expect(sortFieldOfNote('air_directions')).toBe('airDirections');
    expect(sortFieldOfNote('view')).toBe('note:view');
  });

  const sorted = (spec: SortSpec) =>
    ids(sortApartments(dataset.apartments, spec, dataset.buildings, notes));

  it('sorts by a yes/no note (checked first when descending)', () => {
    expect(sorted([{ field: 'note:chute', dir: 'desc' }])).toEqual([
      'A1-2',
      'B1-4',
      'A1-1',
      'A1-3',
    ]);
  });

  it('sorts by text and by numbers, missing values last', () => {
    expect(sorted([{ field: 'note:view', dir: 'desc' }])).toEqual(['A1-1', 'A1-2', 'A1-3', 'B1-4']);
    expect(sorted([{ field: 'note:air', dir: 'asc' }])).toEqual(['A1-2', 'A1-1', 'A1-3', 'B1-4']);
  });

  it('sorts view type and building height by their numeric codes', () => {
    const entry = (apartmentId: string, code: string, value: string) => ({
      apartmentId,
      code,
      appliesToPlanType: false,
      readOnly: true,
      value,
    });
    const coded = buildNotesSnapshot(
      [
        { code: 'view_type', label: 'סוג נוף' },
        { code: 'building_height', label: 'גובה בניין' },
      ],
      [
        entry('A1-1', 'view_type', 'נוף פתוח'),
        entry('A1-2', 'view_type', 'נוף רגיל'),
        entry('A1-3', 'view_type', 'נוף לים'),
        entry('A1-1', 'building_height', 'בניין גבוה'),
        entry('A1-2', 'building_height', 'בניין נמוך'),
        entry('A1-3', 'building_height', 'בניין גבוה'),
      ],
    );
    expect(noteValueCode('view_type', 'נוף לים')).toBe(2);
    expect(noteValueCode('building_height', 'בניין נמוך')).toBe(1);
    expect(noteValueCode('garden_apartment', 'כן')).toBe(1);
    expect(noteValueCode('garden_apartment', 'לא')).toBe(0);
    expect(noteValueCode('view', 'נוף לים')).toBeUndefined();
    const by = (spec: SortSpec) =>
      ids(sortApartments(dataset.apartments, spec, dataset.buildings, coded));
    // sea 2, open 1, regular 0 (text order would put open before sea); B1-4 has none: last.
    expect(by([{ field: 'note:view_type', dir: 'desc' }])).toEqual([
      'A1-3',
      'A1-1',
      'A1-2',
      'B1-4',
    ]);
    expect(by([{ field: 'note:view_type', dir: 'asc' }])).toEqual(['A1-2', 'A1-1', 'A1-3', 'B1-4']);
    // low 1, high 0.
    expect(by([{ field: 'note:building_height', dir: 'desc' }])).toEqual([
      'A1-2',
      'A1-1',
      'A1-3',
      'B1-4',
    ]);
  });

  it('describes note sort levels', () => {
    expect(describeSort([{ field: 'note:chute', dir: 'desc' }], notes)).toBe(
      'פיר אשפה (עם ההערה תחילה)',
    );
    expect(sortDirLabel('note:view', 'asc', notes)).toBe('בסדר עולה');
    // Without the notes: the code, and the yes/no wording.
    expect(describeSort([{ field: 'note:x', dir: 'asc' }])).toBe('x (בלי ההערה תחילה)');
  });

  it('promotes a clicked column to the first level, or flips it', () => {
    const spec: SortSpec = [
      { field: 'rooms', dir: 'asc' },
      { field: 'floor', dir: 'desc' },
    ];
    expect(promoteSortField(spec, 'floor')).toEqual([
      { field: 'floor', dir: 'asc' },
      { field: 'rooms', dir: 'asc' },
    ]);
    expect(promoteSortField(spec, 'rooms')).toEqual([
      { field: 'rooms', dir: 'desc' },
      { field: 'floor', dir: 'desc' },
    ]);
    const full: SortSpec = [
      { field: 'price', dir: 'asc' },
      { field: 'rooms', dir: 'asc' },
      { field: 'floor', dir: 'asc' },
      { field: 'area', dir: 'asc' },
    ];
    const next = promoteSortField(full, 'note:view');
    expect(next).toHaveLength(MAX_SORT_LEVELS);
    expect(next[0]).toEqual({ field: 'note:view', dir: 'asc' });
  });
});
