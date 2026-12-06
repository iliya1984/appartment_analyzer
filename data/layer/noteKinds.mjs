/**
 * The catalogue of apartment notes (the checkboxes of the sheet's "הערות" tab).
 *
 * ensureSchema() upserts these rows into `note_kind` on every ETL run, so adding a note or
 * editing a label is one entry here plus `npm run etl`. A kind is never deleted (its answers
 * would lose their meaning): set `active: false` to hide it.
 *
 * @typedef {{ code: string, label: string, display_order: number, active: boolean }} NoteKind
 * @type {readonly NoteKind[]}
 */
export const NOTE_KINDS = [
  { code: 'garbage_chute', label: 'פיר אשפה צמוד לדירה', display_order: 1, active: true },
  // Computed by the ETL (data/etls/core/viewType.mjs): a read-only note whose value is the view type.
  { code: 'view_type', label: 'סוג נוף', display_order: 2, active: true },
  // Replaced by view_type; kept (inactive) because kinds are never deleted.
  { code: 'open_view', label: 'נוף פתוח', display_order: 3, active: false },
  // Computed by the ETL (data/etls/core/airDirections.mjs): read-only, value = the count;
  // type-wide when every apartment of the plan type has the same count.
  { code: 'air_directions', label: 'מספר כיווני אוויר', display_order: 4, active: true },
  // Computed by the ETL (data/etls/core/buildingHeight.mjs): read-only, value = high / low rise.
  { code: 'building_height', label: 'גובה בניין', display_order: 5, active: true },
  // Computed by the ETL (data/etls/core/gardenApartment.mjs): read-only, type-wide, value = כן / לא.
  { code: 'garden_apartment', label: 'דירת גן', display_order: 6, active: true },
  // Computed by the ETL (data/etls/core/aboveRamp.mjs): read-only, value = כן / לא.
  { code: 'above_ramp', label: 'מעל רמפה', display_order: 7, active: true },
  // Loaded by the ETL (data/etls/core/sold.mjs, data/files/דירות_נמכרו.csv): read-only, value = כן / לא.
  { code: 'sold', label: 'נמכר', display_order: 8, active: true },
];
