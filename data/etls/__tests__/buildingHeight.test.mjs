import { describe, expect, it } from 'vitest';
import {
  BUILDING_HEIGHTS,
  BUILDING_HEIGHT_CODE,
  applyBuildingHeightNotes,
  buildingHeightOf,
} from '../core/buildingHeight.mjs';

describe('buildingHeightOf', () => {
  it('A1 and A7 are high-rise, every other building is low-rise', () => {
    expect(buildingHeightOf('A1')).toBe('high');
    expect(buildingHeightOf('A7')).toBe('high');
    for (const b of ['B2', 'C3', 'B4', 'B5', 'B6', 'B8', 'B9', 'B10', 'C11', 'B12', 'D13', 'C14'])
      expect(buildingHeightOf(b)).toBe('low');
    expect(buildingHeightOf('D15')).toBe('low');
  });
});

describe('applyBuildingHeightNotes', () => {
  it('writes one read-only note per apartment, keeping other computed notes', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    const apt = (building_code, unit_no) => ({
      lottery_no: 2181,
      building_code,
      unit_no,
      plan_type: 'T-T4A',
    });
    const s = /** @type {any} */ ({
      apartments: [apt('A1', 1), apt('B2', 2), apt('A7', 3)],
      computedNotes: { codes: ['view_type'], rows: [{ note_code: 'view_type' }] },
    });
    expect(applyBuildingHeightNotes(s, now)).toEqual({ high: 2, low: 1 });
    expect(s.computedNotes.codes).toEqual(['view_type', BUILDING_HEIGHT_CODE]);
    const rows = s.computedNotes.rows.filter((r) => r.note_code === BUILDING_HEIGHT_CODE);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual({
      lottery_no: 2181,
      building_code: 'B2',
      unit_no: 2,
      note_code: BUILDING_HEIGHT_CODE,
      applies_to_plan_type: false,
      plan_type: 'T-T4A',
      is_read_only: true,
      value: BUILDING_HEIGHTS.low,
      updated_at: now,
    });
    expect(rows[0].value).toBe(BUILDING_HEIGHTS.high);
  });
});
