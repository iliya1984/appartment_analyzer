/**
 * The "דירת גן" (garden apartment) note: computed by the ETL from the plan type alone and written
 * to apartment_note as a read-only, type-wide note whose value is כן / לא.
 *
 * Rule: the contractor's plan type marks a garden apartment with G as its third character
 * (T-G5.5F), the same rule the site uses for the apartment kind (src/domain/dataset.ts toKind).
 *
 * It needs no extra source, so every run writes it and replaces all its rows for the project.
 */
import { setComputedNotes } from './computedNotes.mjs';

export const GARDEN_APARTMENT_CODE = 'garden_apartment';

/** The stored values (apartment_note.value), shown as they are on the site and in Excel. */
export const GARDEN_APARTMENT_VALUES = /** @type {const} */ ({
  yes: 'כן',
  no: 'לא',
});

/** @param {string} planType */
export const isGardenApartment = (planType) => planType[2] === 'G';

/**
 * Sets the "garden_apartment" rows of set.computedNotes: one read-only row per apartment, marked
 * type-wide (the value depends only on the plan type).
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {Date} now
 * @returns {{ yes: number, no: number }} apartments per value
 */
export function applyGardenApartmentNotes(set, now) {
  const counts = { yes: 0, no: 0 };
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  for (const a of set.apartments) {
    const apt =
      /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string }} */ (
        a
      );
    const garden = isGardenApartment(apt.plan_type) ? 'yes' : 'no';
    counts[garden]++;
    rows.push({
      lottery_no: apt.lottery_no,
      building_code: apt.building_code,
      unit_no: apt.unit_no,
      note_code: GARDEN_APARTMENT_CODE,
      applies_to_plan_type: true,
      plan_type: apt.plan_type,
      is_read_only: true,
      value: GARDEN_APARTMENT_VALUES[garden],
      updated_at: now,
    });
  }
  setComputedNotes(set, GARDEN_APARTMENT_CODE, rows);
  return counts;
}
