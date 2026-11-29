/**
 * The database-neutral note rules (data/layer/notes.mjs): every transition of the table in
 * plans/apartment-notes.md §1.2, drift repair on read, and input validation.
 */
import { describe, expect, it } from 'vitest';
import {
  NoteReadOnlyError,
  effectiveNotes,
  planNoteChange,
  validateNoteChange,
} from '../notes.mjs';

const L = 2181;
/** Plan type P: A-1, A-2, A-3. Plan type Q: B-1. */
const APARTMENTS = [
  { building_code: 'A', unit_no: 1, plan_type: 'P' },
  { building_code: 'A', unit_no: 2, plan_type: 'P' },
  { building_code: 'A', unit_no: 3, plan_type: 'P' },
  { building_code: 'B', unit_no: 1, plan_type: 'Q' },
];
const [A1] = APARTMENTS;
const OF_P = APARTMENTS.filter((a) => a.plan_type === 'P');
const NOW = new Date('2026-11-28T10:00:00Z');

const row = (building, unit, type = false, planType = 'P', note = 'n') => ({
  lottery_no: L,
  building_code: building,
  unit_no: unit,
  note_code: note,
  applies_to_plan_type: type,
  plan_type: planType,
  is_read_only: false,
  value: null,
  updated_at: NOW,
});
/** A row locked in the database (is_read_only). */
const locked = (building, unit, type = false) => ({
  ...row(building, unit, type),
  is_read_only: true,
});

/** Applies a plan to stored rows, like an adapter would, and returns "A-1:own" states. */
function apply(rows, checked, appliesToPlanType) {
  const plan = planNoteChange({
    apartment: /** @type {any} */ (A1),
    apartmentsOfType: OF_P,
    rows,
    change: {
      lotteryNo: L,
      buildingCode: 'A',
      unitNo: 1,
      noteCode: 'n',
      checked,
      appliesToPlanType,
    },
    now: NOW,
  });
  const key = (r) => `${r.building_code}-${r.unit_no}`;
  const gone = new Set([...plan.delete, ...plan.upsert].map(key));
  const after = [...rows.filter((r) => !gone.has(key(r))), ...plan.upsert];
  return effectiveNotes(after, APARTMENTS)
    .map((n) => `${n.building_code}-${n.unit_no}:${n.applies_to_plan_type ? 'type' : 'own'}`)
    .sort();
}

describe('planNoteChange: the transition table', () => {
  it('check the note → own, others unchanged', () => {
    expect(apply([row('A', 2)], true, false)).toEqual(['A-1:own', 'A-2:own']);
  });

  it('uncheck the note (was own) → off, others unchanged', () => {
    expect(apply([row('A', 1), row('A', 2)], false, false)).toEqual(['A-2:own']);
  });

  it('check the type box → every apartment of the type, other types untouched', () => {
    expect(apply([row('B', 1, false, 'Q')], true, true)).toEqual([
      'A-1:type',
      'A-2:type',
      'A-3:type',
      'B-1:own',
    ]);
  });

  it('uncheck the type box → this apartment own, the rest of the type off', () => {
    const typeWide = [row('A', 1, true), row('A', 2, true), row('A', 3, true)];
    expect(apply(typeWide, true, false)).toEqual(['A-1:own']);
  });

  it('uncheck the note while type-wide → the whole type off', () => {
    const typeWide = [row('A', 1, true), row('A', 2, true), row('A', 3, true)];
    expect(apply(typeWide, false, false)).toEqual([]);
  });

  it('writes only the difference', () => {
    const typeWide = [row('A', 1, true), row('A', 2, true), row('A', 3, true)];
    const plan = planNoteChange({
      apartment: /** @type {any} */ (A1),
      apartmentsOfType: OF_P,
      rows: typeWide,
      change: {
        lotteryNo: L,
        buildingCode: 'A',
        unitNo: 1,
        noteCode: 'n',
        checked: true,
        appliesToPlanType: true,
      },
    });
    expect(plan).toEqual({ upsert: [], delete: [] });
  });

  it('completes a partial type-wide group (an apartment added to the type by an ETL rerun)', () => {
    const plan = planNoteChange({
      apartment: /** @type {any} */ (A1),
      apartmentsOfType: OF_P,
      rows: [row('A', 1, true), row('A', 2, true)],
      change: {
        lotteryNo: L,
        buildingCode: 'A',
        unitNo: 1,
        noteCode: 'n',
        checked: true,
        appliesToPlanType: true,
      },
      now: NOW,
    });
    expect(plan.delete).toEqual([]);
    expect(plan.upsert).toEqual([row('A', 3, true)]);
  });
});

describe('effectiveNotes', () => {
  it('drops notes of apartments that are gone and of other notes kinds stays separate', () => {
    const notes = effectiveNotes([row('Z', 9), row('A', 1, false, 'P', 'm')], APARTMENTS);
    expect(notes).toEqual([
      {
        building_code: 'A',
        unit_no: 1,
        note_code: 'm',
        applies_to_plan_type: false,
        plan_type: 'P',
        is_read_only: false,
        value: null,
      },
    ]);
  });

  it('spreads a type-wide note to every current apartment of the type', () => {
    const notes = effectiveNotes([row('A', 2, true)], APARTMENTS);
    expect(notes.map((n) => `${n.building_code}-${n.unit_no}`)).toEqual(['A-1', 'A-2', 'A-3']);
    expect(notes.every((n) => n.applies_to_plan_type)).toBe(true);
  });

  it('keeps a type-wide note of an apartment that moved type as its own', () => {
    const moved = APARTMENTS.map((a) =>
      a.unit_no === 2 && a.building_code === 'A' ? { ...a, plan_type: 'Q' } : a,
    );
    const notes = effectiveNotes([row('A', 2, true, 'P')], moved);
    expect(notes).toEqual([
      {
        building_code: 'A',
        unit_no: 2,
        note_code: 'n',
        applies_to_plan_type: false,
        plan_type: 'Q',
        is_read_only: false,
        value: null,
      },
    ]);
  });
});

describe('read-only notes (is_read_only)', () => {
  const plan = (rows, checked, appliesToPlanType, apartment = A1) =>
    planNoteChange({
      apartment: /** @type {any} */ (apartment),
      apartmentsOfType: OF_P,
      rows,
      change: {
        lotteryNo: L,
        buildingCode: apartment.building_code,
        unitNo: apartment.unit_no,
        noteCode: 'n',
        checked,
        appliesToPlanType,
      },
      now: NOW,
    });

  it('refuses to remove or change a locked note of the apartment', () => {
    expect(() => plan([locked('A', 1)], false, false)).toThrow(NoteReadOnlyError);
    expect(() => plan([locked('A', 1)], true, true)).toThrow(NoteReadOnlyError);
  });

  it('refuses a type-wide change that would touch a locked note elsewhere in the type', () => {
    expect(() => plan([locked('A', 2)], true, true)).toThrow(/A-2/);
    // Type-wide with a locked member: unchecking anywhere would remove it.
    const typeRows = [row('A', 1, true), locked('A', 2, true), row('A', 3, true)];
    expect(() => plan(typeRows, false, false)).toThrow(NoteReadOnlyError);
    expect(() => plan(typeRows, true, false)).toThrow(NoteReadOnlyError);
  });

  it('allows changes that leave every locked note as it is', () => {
    // Own changes on another apartment do not touch the locked one.
    expect(plan([locked('A', 2)], true, false)).toEqual({ upsert: [row('A', 1)], delete: [] });
    // Checking "type" when the locked note is already type-wide leaves it unchanged.
    const p = plan([locked('A', 2, true)], true, true);
    expect(p.upsert.map((r) => `${r.building_code}-${r.unit_no}`)).toEqual(['A-1', 'A-3']);
  });

  it('marks only the apartments with their own locked row as read-only on read', () => {
    const notes = effectiveNotes([locked('A', 2, true)], APARTMENTS);
    expect(notes.map((n) => `${n.building_code}-${n.unit_no}:${n.is_read_only}`)).toEqual([
      'A-1:false',
      'A-2:true',
      'A-3:false',
    ]);
  });
});

describe('note values (value)', () => {
  it('serves each apartment its own row value, also for type-wide notes', () => {
    const notes = effectiveNotes(
      [{ ...row('A', 1, true), value: 'צפון' }, row('A', 2, true)],
      APARTMENTS,
    );
    expect(notes.map((n) => `${n.building_code}-${n.unit_no}:${n.value}`)).toEqual([
      'A-1:צפון',
      'A-2:null',
      'A-3:null',
    ]);
  });

  it('keeps the value when a change rewrites the row', () => {
    const { upsert } = planNoteChange({
      apartment: /** @type {any} */ (A1),
      apartmentsOfType: OF_P,
      rows: [{ ...row('A', 1), value: 'צפון' }],
      change: {
        lotteryNo: L,
        buildingCode: 'A',
        unitNo: 1,
        noteCode: 'n',
        checked: true,
        appliesToPlanType: true,
      },
      now: NOW,
    });
    expect(upsert.map((r) => `${r.building_code}-${r.unit_no}:${r.value}`)).toEqual([
      'A-1:צפון',
      'A-2:null',
      'A-3:null',
    ]);
  });
});

describe('validateNoteChange', () => {
  const path = { lottery: '2181', building: 'D15', unit: '7', code: 'view_type' };

  it('accepts a well-formed change and converts the path', () => {
    expect(validateNoteChange(path, { checked: true, appliesToPlanType: true })).toEqual({
      ok: true,
      change: {
        lotteryNo: 2181,
        buildingCode: 'D15',
        unitNo: 7,
        noteCode: 'view_type',
        checked: true,
        appliesToPlanType: true,
      },
    });
  });

  it.each([
    [
      { ...path, lottery: '0' },
      { checked: true, appliesToPlanType: false },
    ],
    [
      { ...path, lottery: 'x' },
      { checked: true, appliesToPlanType: false },
    ],
    [
      { ...path, building: "D15'; --" },
      { checked: true, appliesToPlanType: false },
    ],
    [
      { ...path, unit: '1.5' },
      { checked: true, appliesToPlanType: false },
    ],
    [
      { ...path, code: 'Open-View' },
      { checked: true, appliesToPlanType: false },
    ],
    [path, null],
    [path, []],
    [path, { checked: 'yes', appliesToPlanType: false }],
    [path, { checked: true }],
    [path, { checked: false, appliesToPlanType: true }],
  ])('rejects %j with %j', (p, body) => {
    expect(validateNoteChange(p, body).ok).toBe(false);
  });
});
