import { describe, expect, it } from 'vitest';
import { buildDataset } from '@/domain/dataset';
import {
  applyNoteChange,
  blockedByReadOnly,
  buildNotesSnapshot,
  EMPTY_NOTES,
  isReadOnly,
  noteAnswer,
  type NoteChange,
  type NotesSnapshot,
  noteState,
  noteValue,
  replaceTypeNotes,
  toggleNote,
  toggleTypeWide,
  typeEntries,
} from '@/domain/notes';
import { noteChangePayloadSchema, notesPayloadSchema, toNoteEntry } from '@/domain/notesPayload';
import { row } from '@/test/factories';

/** Plan type P: A1-1, A1-2, A1-3. Plan type Q: A1-4. */
const dataset = buildDataset(
  [
    row({ unit: 1, plan: 'T-P1A' }),
    row({ unit: 2, plan: 'T-P1A' }),
    row({ unit: 3, plan: 'T-P1A' }),
    row({ unit: 4, plan: 'T-Q2B' }),
  ],
  { dev: 'x', lottery: 2181, base: 1, file: 'x' },
);
const apt = (id: string) => {
  const a = dataset.byId.get(id);
  if (!a) throw new Error(id);
  return a;
};
const A1 = apt('A1-1');
const KINDS = [{ code: 'n', label: 'הערה' }];

const snapshot = (entries: [string, 'own' | 'type'][]): NotesSnapshot =>
  buildNotesSnapshot(
    KINDS,
    entries.map(([apartmentId, s]) => ({
      apartmentId,
      code: 'n',
      appliesToPlanType: s === 'type',
      readOnly: false,
    })),
  );

/** "A1-1:own" states of note "n", sorted. */
const states = (s: NotesSnapshot) =>
  dataset.apartments
    .map((a) => [a.id, noteState(s, a.id, 'n')] as const)
    .filter(([, st]) => st !== 'off')
    .map(([id, st]) => `${id}:${st}`);

const apply = (s: NotesSnapshot, change: NoteChange) =>
  states(applyNoteChange(s, dataset.apartments, A1, 'n', change));

describe('applyNoteChange: the transition table (same as data/layer/notes.mjs)', () => {
  it('check the note → own, others unchanged', () => {
    expect(apply(snapshot([['A1-2', 'own']]), toggleNote('off'))).toEqual(['A1-1:own', 'A1-2:own']);
  });

  it('uncheck the note (was own) → off, others unchanged', () => {
    const s = snapshot([
      ['A1-1', 'own'],
      ['A1-2', 'own'],
    ]);
    expect(apply(s, toggleNote('own'))).toEqual(['A1-2:own']);
  });

  it('check the type box → the whole type, other types untouched', () => {
    expect(apply(snapshot([['A1-4', 'own']]), toggleTypeWide('off'))).toEqual([
      'A1-1:type',
      'A1-2:type',
      'A1-3:type',
      'A1-4:own',
    ]);
  });

  const typeWide = snapshot([
    ['A1-1', 'type'],
    ['A1-2', 'type'],
    ['A1-3', 'type'],
  ]);

  it('uncheck the type box → this apartment own, the rest of the type off', () => {
    expect(apply(typeWide, toggleTypeWide('type'))).toEqual(['A1-1:own']);
  });

  it('uncheck the note while type-wide → the whole type off', () => {
    expect(apply(typeWide, toggleNote('type'))).toEqual([]);
  });
});

describe('the checkbox clicks', () => {
  it('maps clicks to changes; the type box always checks the note', () => {
    expect(toggleNote('off')).toEqual({ checked: true, appliesToPlanType: false });
    expect(toggleNote('own')).toEqual({ checked: false, appliesToPlanType: false });
    expect(toggleNote('type')).toEqual({ checked: false, appliesToPlanType: false });
    expect(toggleTypeWide('off')).toEqual({ checked: true, appliesToPlanType: true });
    expect(toggleTypeWide('own')).toEqual({ checked: true, appliesToPlanType: true });
    expect(toggleTypeWide('type')).toEqual({ checked: true, appliesToPlanType: false });
  });
});

describe('snapshot helpers', () => {
  it('answers off / no for anything not stored', () => {
    expect(noteState(EMPTY_NOTES, 'A1-1', 'n')).toBe('off');
    expect(noteAnswer(snapshot([['A1-1', 'own']]), 'A1-1', 'n')).toBe(true);
    expect(noteAnswer(snapshot([['A1-1', 'own']]), 'A1-1', 'other')).toBe(false);
  });

  it('replaces one note on a set of apartments and leaves other notes alone', () => {
    const s = buildNotesSnapshot(KINDS, [
      { apartmentId: 'A1-1', code: 'n', appliesToPlanType: false, readOnly: false, value: null },
      { apartmentId: 'A1-1', code: 'm', appliesToPlanType: false, readOnly: false },
      { apartmentId: 'A1-2', code: 'n', appliesToPlanType: false, readOnly: false, value: null },
    ]);
    const ofType = dataset.apartments.slice(0, 3);
    const next = replaceTypeNotes(s, ofType, 'n', [
      { apartmentId: 'A1-3', code: 'n', appliesToPlanType: true, readOnly: false },
    ]);
    expect(states(next)).toEqual(['A1-3:type']);
    expect(noteState(next, 'A1-1', 'm')).toBe('own');
    expect(next.byApartment.has('A1-2')).toBe(false); // nothing left there
    expect(typeEntries(s, ofType, 'n')).toEqual([
      { apartmentId: 'A1-1', code: 'n', appliesToPlanType: false, readOnly: false, value: null },
      { apartmentId: 'A1-2', code: 'n', appliesToPlanType: false, readOnly: false, value: null },
    ]);
  });
});

describe('read-only notes (same rule as data/layer/notes.mjs)', () => {
  const locked = (entries: [string, 'own' | 'type', boolean][]): NotesSnapshot =>
    buildNotesSnapshot(
      KINDS,
      entries.map(([apartmentId, s, readOnly]) => ({
        apartmentId,
        code: 'n',
        appliesToPlanType: s === 'type',
        readOnly,
      })),
    );
  const blocked = (s: NotesSnapshot, id: string, change: NoteChange) =>
    blockedByReadOnly(s, dataset.apartments, apt(id), 'n', change);
  const off = { checked: false, appliesToPlanType: false };
  const own = { checked: true, appliesToPlanType: false };
  const type = { checked: true, appliesToPlanType: true };

  it('reads the lock per apartment and note', () => {
    const s = locked([['A1-1', 'own', true]]);
    expect(isReadOnly(s, 'A1-1', 'n')).toBe(true);
    expect(isReadOnly(s, 'A1-2', 'n')).toBe(false);
    expect(isReadOnly(s, 'A1-1', 'other')).toBe(false);
  });

  it('blocks changing a locked note of the apartment', () => {
    const s = locked([['A1-1', 'own', true]]);
    expect(blocked(s, 'A1-1', off)).toBe(true);
    expect(blocked(s, 'A1-1', type)).toBe(true);
    expect(blocked(s, 'A1-1', own)).toBe(false); // no change
  });

  it('blocks type-wide changes that would touch a locked note elsewhere in the type', () => {
    expect(blocked(locked([['A1-2', 'own', true]]), 'A1-1', type)).toBe(true);
    expect(blocked(locked([['A1-2', 'own', true]]), 'A1-1', own)).toBe(false);
    expect(blocked(locked([['A1-2', 'own', true]]), 'A1-4', type)).toBe(false); // other type
    const typeWide = locked([
      ['A1-1', 'type', false],
      ['A1-2', 'type', true],
      ['A1-3', 'type', false],
    ]);
    expect(blocked(typeWide, 'A1-1', off)).toBe(true);
    expect(blocked(typeWide, 'A1-1', own)).toBe(true);
    expect(blocked(typeWide, 'A1-1', type)).toBe(false);
  });

  it('keeps the lock through the optimistic update and the server answer', () => {
    const s = locked([['A1-2', 'own', true]]);
    const next = applyNoteChange(s, dataset.apartments, apt('A1-1'), 'n', own);
    expect(isReadOnly(next, 'A1-2', 'n')).toBe(true);
    const ofType = dataset.apartments.slice(0, 3);
    expect(typeEntries(s, ofType, 'n')).toEqual([
      { apartmentId: 'A1-2', code: 'n', appliesToPlanType: false, readOnly: true, value: null },
    ]);
    const cleared = replaceTypeNotes(s, ofType, 'n', []);
    expect(isReadOnly(cleared, 'A1-2', 'n')).toBe(false);
  });
});

describe('note values (apartment_note.value)', () => {
  const s = buildNotesSnapshot(KINDS, [
    { apartmentId: 'A1-1', code: 'n', appliesToPlanType: false, readOnly: false, value: 'צפון' },
    { apartmentId: 'A1-2', code: 'n', appliesToPlanType: false, readOnly: false, value: null },
  ]);

  it('reads the value per apartment and note', () => {
    expect(noteValue(s, 'A1-1', 'n')).toBe('צפון');
    expect(noteValue(s, 'A1-2', 'n')).toBeUndefined();
    expect(noteValue(s, 'A1-1', 'other')).toBeUndefined();
  });

  it('keeps the value while the note stays checked and drops it when it is removed', () => {
    const type = { checked: true, appliesToPlanType: true };
    const typeWide = applyNoteChange(s, dataset.apartments, apt('A1-2'), 'n', type);
    expect(noteValue(typeWide, 'A1-1', 'n')).toBe('צפון');
    const off = { checked: false, appliesToPlanType: false };
    const removed = applyNoteChange(s, dataset.apartments, apt('A1-1'), 'n', off);
    expect(noteValue(removed, 'A1-1', 'n')).toBeUndefined();
  });

  it('takes the value from the server answer', () => {
    const ofType = dataset.apartments.slice(0, 3);
    const next = replaceTypeNotes(s, ofType, 'n', [
      { apartmentId: 'A1-3', code: 'n', appliesToPlanType: false, readOnly: false, value: 'x' },
    ]);
    expect(noteValue(next, 'A1-3', 'n')).toBe('x');
    expect(noteValue(next, 'A1-1', 'n')).toBeUndefined();
  });
});

describe('notes payloads', () => {
  it('parses the API answers and keys entries by apartment id', () => {
    const body = {
      kinds: [{ code: 'open_view', label: 'נוף פתוח' }],
      notes: [
        {
          building: 'D15',
          unit: 7,
          code: 'open_view',
          appliesToPlanType: true,
          readOnly: false,
          value: 'קומה גבוהה',
        },
      ],
    };
    const parsed = notesPayloadSchema.parse(body);
    expect(parsed.notes.map(toNoteEntry)).toEqual([
      {
        apartmentId: 'D15-7',
        code: 'open_view',
        appliesToPlanType: true,
        readOnly: false,
        value: 'קומה גבוהה',
      },
    ]);
    expect(noteChangePayloadSchema.safeParse({ planType: 'T-T5C', notes: [] }).success).toBe(true);
    expect(notesPayloadSchema.safeParse({ kinds: [], notes: [{ building: 'D15' }] }).success).toBe(
      false,
    );
  });
});
