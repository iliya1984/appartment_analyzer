import { describe, expect, it } from 'vitest';
import { VIEW_TYPES, applyViewTypeNotes, viewTypeOf } from '../core/viewType.mjs';

const apt = (building_code, floor, balcony_direction) => ({
  building_code,
  floor,
  balcony_direction,
});

describe('viewTypeOf', () => {
  it('A1 / A7 above floor 6: sea view facing N / S / W, open view facing E', () => {
    for (const b of ['A1', 'A7']) {
      for (const d of ['N', 'S', 'W']) expect(viewTypeOf(apt(b, 7, d))).toBe('sea');
      expect(viewTypeOf(apt(b, 7, 'E'))).toBe('open');
      expect(viewTypeOf(apt(b, 15, 'E'))).toBe('open');
    }
  });

  it('A1 / A7 up to floor 6 are regular, whatever the direction', () => {
    for (const d of ['N', 'E', 'S', 'W', null]) expect(viewTypeOf(apt('A1', 6, d))).toBe('regular');
    expect(viewTypeOf(apt('A7', 0, 'E'))).toBe('regular');
  });

  it('B2 / C3 / B4: open view facing south, regular otherwise', () => {
    for (const b of ['B2', 'C3', 'B4']) {
      expect(viewTypeOf(apt(b, 1, 'S'))).toBe('open');
      for (const d of ['N', 'E', 'W']) expect(viewTypeOf(apt(b, 1, d))).toBe('regular');
    }
  });

  it('B10 / D13 are open with a west balcony, on any floor', () => {
    for (const b of ['B10', 'D13']) {
      for (const floor of [0, 1, 5]) expect(viewTypeOf(apt(b, floor, 'W'))).toBe('open');
      for (const d of ['N', 'E', 'S']) expect(viewTypeOf(apt(b, 1, d))).toBe('regular');
    }
  });

  it('every other building is regular', () => {
    for (const b of ['B5', 'B6', 'B8', 'B9', 'B12', 'C11', 'C14', 'D15'])
      for (const d of ['S', 'W']) expect(viewTypeOf(apt(b, 9, d))).toBe('regular');
  });

  it('is unknown only where the missing direction decides it', () => {
    expect(viewTypeOf(apt('A1', 8, null))).toBeNull();
    expect(viewTypeOf(apt('B2', 1, null))).toBeNull();
    expect(viewTypeOf(apt('D13', 1, null))).toBeNull();
    expect(viewTypeOf(apt('B5', 1, null))).toBe('regular');
  });
});

describe('applyViewTypeNotes', () => {
  const now = new Date('2026-11-29T10:00:00Z');
  const set = () => ({
    apartments: [
      {
        lottery_no: 1,
        building_code: 'A1',
        unit_no: 30,
        plan_type: 'T1',
        floor: 8,
        balcony_direction: 'W',
      },
      {
        lottery_no: 1,
        building_code: 'B2',
        unit_no: 3,
        plan_type: 'T2',
        floor: 1,
        balcony_direction: 'S',
      },
      {
        lottery_no: 1,
        building_code: 'B5',
        unit_no: 4,
        plan_type: 'T3',
        floor: 2,
        balcony_direction: 'N',
      },
      {
        lottery_no: 1,
        building_code: 'A7',
        unit_no: 40,
        plan_type: 'T1',
        floor: 9,
        balcony_direction: null,
      },
    ],
    warnings: [],
  });

  it('writes one read-only row per apartment with the view type as its value', () => {
    const s = /** @type {any} */ (set());
    expect(applyViewTypeNotes(s, now)).toEqual({ sea: 1, open: 1, regular: 1 });
    expect(s.computedNotes.codes).toEqual(['view_type']);
    expect(s.computedNotes.rows).toEqual([
      expect.objectContaining({ building_code: 'A1', unit_no: 30, value: VIEW_TYPES.sea }),
      expect.objectContaining({ building_code: 'B2', unit_no: 3, value: VIEW_TYPES.open }),
      expect.objectContaining({ building_code: 'B5', unit_no: 4, value: VIEW_TYPES.regular }),
    ]);
    for (const r of s.computedNotes.rows)
      expect(r).toMatchObject({
        lottery_no: 1,
        note_code: 'view_type',
        applies_to_plan_type: false,
        is_read_only: true,
        updated_at: now,
      });
    expect(s.computedNotes.rows[0].plan_type).toBe('T1');
  });

  it('warns about the apartments it cannot decide and gives them no row', () => {
    const s = /** @type {any} */ (set());
    applyViewTypeNotes(s, now);
    expect(s.warnings).toEqual([expect.stringContaining('1 apartment(s): A7-40')]);
  });
});
