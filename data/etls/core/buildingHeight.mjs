/**
 * The "גובה בניין" (building height) note: computed by the ETL from the building alone and
 * written to apartment_note as a read-only note whose value is the height class.
 *
 * Rule: A1 and A7 are high-rise buildings, every other building is low-rise.
 *
 * It needs no extra source, so every run writes it and replaces all its rows for the project.
 */
import { setComputedNotes } from './computedNotes.mjs';

export const BUILDING_HEIGHT_CODE = 'building_height';

/** The stored values (apartment_note.value), shown as they are on the site and in Excel. */
export const BUILDING_HEIGHTS = /** @type {const} */ ({
  high: 'בניין גבוה',
  low: 'בניין נמוך',
});

/** The high-rise buildings (also used by the view-type rules, core/viewType.mjs). */
export const HIGH_RISE = new Set(['A1', 'A7']);

/**
 * @param {string} buildingCode
 * @returns {keyof typeof BUILDING_HEIGHTS}
 */
export const buildingHeightOf = (buildingCode) => (HIGH_RISE.has(buildingCode) ? 'high' : 'low');

/**
 * Sets the "building_height" rows of set.computedNotes: one read-only row per apartment.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {Date} now
 * @returns {Record<keyof typeof BUILDING_HEIGHTS, number>} apartments per height class
 */
export function applyBuildingHeightNotes(set, now) {
  const counts = { high: 0, low: 0 };
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  for (const a of set.apartments) {
    const apt =
      /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string }} */ (
        a
      );
    const height = buildingHeightOf(apt.building_code);
    counts[height]++;
    rows.push({
      lottery_no: apt.lottery_no,
      building_code: apt.building_code,
      unit_no: apt.unit_no,
      note_code: BUILDING_HEIGHT_CODE,
      applies_to_plan_type: false,
      plan_type: apt.plan_type,
      is_read_only: true,
      value: BUILDING_HEIGHTS[height],
      updated_at: now,
    });
  }
  setComputedNotes(set, BUILDING_HEIGHT_CODE, rows);
  return counts;
}
