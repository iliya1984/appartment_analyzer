/**
 * The "סוג נוף" (view type) note: computed by the ETL from the building, the floor and the balcony
 * direction, and written to apartment_note as a read-only note whose value is the view type.
 *
 * Rules (balcony directions come from data/files/balcony_directions.csv, core/balconies.mjs):
 *   sea view    A1 / A7 above floor 6 with a north, south or west balcony
 *   open view   A1 / A7 above floor 6 with an east balcony, B2 / C3 / B4 with a south balcony,
 *               or B10 / D13 with a west balcony
 *   regular     everything else
 *
 * Every run replaces all the rows of this note for the project (they are not the user's data), so
 * a change of these rules, the floor or the direction shows up after `npm run etl`.
 */
import { HIGH_RISE } from './buildingHeight.mjs';
import { setComputedNotes } from './computedNotes.mjs';

export const VIEW_TYPE_CODE = 'view_type';

/** The stored values (apartment_note.value), shown as they are on the site and in Excel. */
export const VIEW_TYPES = /** @type {const} */ ({
  open: 'נוף פתוח',
  sea: 'נוף לים',
  regular: 'נוף רגיל',
});

const HIGH_RISE_MIN_FLOOR = 7; // "above floor 6"
const SEA_FACING = new Set(['N', 'S', 'W']); // high-rise balconies that see the sea
const SOUTH_FACING = new Set(['B2', 'C3', 'B4']);
const WEST_FACING = new Set(['B10', 'D13']);

/**
 * @param {{ building_code: string, floor: number, balcony_direction?: string | null }} a
 * @returns {keyof typeof VIEW_TYPES | null} null when the balcony direction is unknown and decides it
 */
export function viewTypeOf(a) {
  const dir = a.balcony_direction ?? null;
  if (HIGH_RISE.has(a.building_code) && a.floor >= HIGH_RISE_MIN_FLOOR) {
    if (!dir) return null;
    return SEA_FACING.has(dir) ? 'sea' : 'open';
  }
  if (SOUTH_FACING.has(a.building_code)) {
    if (!dir) return null;
    return dir === 'S' ? 'open' : 'regular';
  }
  if (WEST_FACING.has(a.building_code)) {
    if (!dir) return null;
    return dir === 'W' ? 'open' : 'regular';
  }
  return 'regular';
}

/**
 * Sets set.computedNotes to the view-type rows of the load set's apartments (read-only, one per
 * apartment) and warns about the apartments it cannot decide (no balcony direction); those get no
 * row.
 *
 * @param {import('../../layer/model.mjs').LoadSet} set  apartments with balcony_direction applied
 * @param {Date} now
 * @returns {Record<keyof typeof VIEW_TYPES, number>} apartments per view type
 */
export function applyViewTypeNotes(set, now) {
  const counts = { open: 0, sea: 0, regular: 0 };
  /** @type {import('../../layer/notes.mjs').NoteRow[]} */
  const rows = [];
  const unknown = [];
  for (const a of set.apartments) {
    const apt =
      /** @type {{ lottery_no: number, building_code: string, unit_no: number, plan_type: string, floor: number, balcony_direction?: string | null }} */ (
        a
      );
    const type = viewTypeOf(apt);
    if (!type) {
      unknown.push(`${apt.building_code}-${apt.unit_no}`);
      continue;
    }
    counts[type]++;
    rows.push({
      lottery_no: apt.lottery_no,
      building_code: apt.building_code,
      unit_no: apt.unit_no,
      note_code: VIEW_TYPE_CODE,
      applies_to_plan_type: false,
      plan_type: apt.plan_type,
      is_read_only: true,
      value: VIEW_TYPES[type],
      updated_at: now,
    });
  }
  setComputedNotes(set, VIEW_TYPE_CODE, rows);
  if (unknown.length)
    set.warnings.push(
      `view type: no balcony direction, so no "${VIEW_TYPE_CODE}" note for ${unknown.length} apartment(s): ${unknown.slice(0, 10).join(', ')}${unknown.length > 10 ? ', …' : ''}`,
    );
  return counts;
}
