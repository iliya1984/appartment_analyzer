import { describe, expect, it } from 'vitest';
import {
  GARDEN_APARTMENT_CODE,
  GARDEN_APARTMENT_VALUES,
  applyGardenApartmentNotes,
  isGardenApartment,
} from '../core/gardenApartment.mjs';

describe('isGardenApartment', () => {
  it('is a garden apartment when the plan type has G as its third character', () => {
    expect(isGardenApartment('T-G5.5F')).toBe(true);
    expect(isGardenApartment('T-G3H')).toBe(true);
    expect(isGardenApartment('T-T5.5F')).toBe(false);
    expect(isGardenApartment('T-P5A')).toBe(false);
  });
});

describe('applyGardenApartmentNotes', () => {
  it('writes one read-only, type-wide note per apartment, keeping other computed notes', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    const apt = (unit_no, plan_type) => ({
      lottery_no: 2181,
      building_code: 'B4',
      unit_no,
      plan_type,
    });
    const s = /** @type {any} */ ({
      apartments: [apt(1, 'T-G5.5F'), apt(2, 'T-T5G'), apt(3, 'T-P4A')],
      computedNotes: { codes: ['view_type'], rows: [{ note_code: 'view_type' }] },
    });
    expect(applyGardenApartmentNotes(s, now)).toEqual({ yes: 1, no: 2 });
    expect(s.computedNotes.codes).toEqual(['view_type', GARDEN_APARTMENT_CODE]);
    const rows = s.computedNotes.rows.filter((r) => r.note_code === GARDEN_APARTMENT_CODE);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual({
      lottery_no: 2181,
      building_code: 'B4',
      unit_no: 1,
      note_code: GARDEN_APARTMENT_CODE,
      applies_to_plan_type: true,
      plan_type: 'T-G5.5F',
      is_read_only: true,
      value: GARDEN_APARTMENT_VALUES.yes,
      updated_at: now,
    });
    expect(rows.slice(1).map((r) => r.value)).toEqual(['לא', 'לא']);
  });
});
