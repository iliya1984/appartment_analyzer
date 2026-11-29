/**
 * Apartment notes: the database-neutral rules, shared by every adapter.
 *
 * Per apartment and note kind there are three states:
 *   off   no row
 *   own   a row with applies_to_plan_type = false   (true for this apartment only)
 *   type  a row with applies_to_plan_type = true    (true for every apartment of the plan type)
 *
 * Invariant: "type" is all-or-nothing within a plan type. The rows are written that way
 * (planNoteChange), and effectiveNotes() re-applies it on read against the current plan types, so
 * an ETL reload that adds an apartment to a type or moves one to another type cannot break it.
 *
 * A row with is_read_only = true is locked: it is set by hand in the database, and no change from
 * the site may modify or delete it. A change that would touch a locked row is refused as a whole
 * (NoteReadOnlyError, the API answers 409), so "type" stays all-or-nothing.
 *
 * value is optional text stored with a row (set in the database) and shown with the note. It
 * belongs to the apartment's own row: a rewrite keeps it, removing the note drops it.
 */

/** An unknown apartment or note kind (the API answers 404). */
export class NoteNotFoundError extends Error {
  name = 'NoteNotFoundError';
}

/** A change that would modify or delete a locked note (is_read_only; the API answers 409). */
export class NoteReadOnlyError extends Error {
  name = 'NoteReadOnlyError';
}

/**
 * @typedef {{ building_code: string, unit_no: number, plan_type: string }} ApartmentKey
 * @typedef {{ lottery_no: number, building_code: string, unit_no: number, note_code: string, applies_to_plan_type: boolean, plan_type: string, is_read_only?: boolean, value?: string | null, updated_at?: Date }} NoteRow
 * @typedef {{ building_code: string, unit_no: number, note_code: string, applies_to_plan_type: boolean, plan_type: string, is_read_only: boolean, value: string | null }} EffectiveNote
 * @typedef {{ lotteryNo: number, buildingCode: string, unitNo: number, noteCode: string, checked: boolean, appliesToPlanType: boolean }} NoteChange
 */

const aptKey = (building, unit) => `${building}-${unit}`;

/**
 * The notes as the site sees them: rows of apartments that no longer exist are dropped, and every
 * (note, plan type) that has a type-wide row is returned for every apartment of that type.
 * A type-wide row only counts for the type it was written for (plan_type), so an apartment that
 * moved to another type keeps its note as its own instead of spreading it over its new type.
 *
 * @param {readonly NoteRow[]} rows
 * @param {readonly ApartmentKey[]} apartments the project's current apartments
 * @returns {EffectiveNote[]} sorted by note, building, unit
 */
export function effectiveNotes(rows, apartments) {
  const byKey = new Map(apartments.map((a) => [aptKey(a.building_code, a.unit_no), a]));
  /** @type {Map<string, EffectiveNote>} */
  const out = new Map();
  const typeWide = new Set();
  for (const r of rows) {
    const a = byKey.get(aptKey(r.building_code, r.unit_no));
    if (!a) continue;
    const isType = r.applies_to_plan_type && r.plan_type === a.plan_type;
    if (isType) typeWide.add(`${r.note_code}|${a.plan_type}`);
    out.set(`${r.note_code}|${aptKey(a.building_code, a.unit_no)}`, {
      building_code: a.building_code,
      unit_no: a.unit_no,
      note_code: r.note_code,
      applies_to_plan_type: false,
      plan_type: a.plan_type,
      is_read_only: r.is_read_only === true,
      value: r.value ?? null,
    });
  }
  for (const group of typeWide) {
    const [noteCode, planType] = /** @type {[string, string]} */ (group.split('|'));
    for (const a of apartments)
      if (a.plan_type === planType) {
        const k = `${noteCode}|${aptKey(a.building_code, a.unit_no)}`;
        out.set(k, {
          building_code: a.building_code,
          unit_no: a.unit_no,
          note_code: noteCode,
          applies_to_plan_type: true,
          plan_type: planType,
          // Locked only where the apartment has its own locked row.
          is_read_only: out.get(k)?.is_read_only ?? false,
          value: out.get(k)?.value ?? null,
        });
      }
  }
  return [...out.values()].sort(
    (x, y) =>
      x.note_code.localeCompare(y.note_code) ||
      x.building_code.localeCompare(y.building_code) ||
      x.unit_no - y.unit_no,
  );
}

/**
 * The writes for one change, on one note kind, of apartment `apartment` (see the transition table
 * in plans/apartment-notes.md §1.2):
 *
 *   checked + type box           → every apartment of the type: "type"
 *   checked, was type-wide       → this apartment "own", the rest of the type "off"
 *   checked, was not type-wide   → this apartment "own", the rest unchanged
 *   unchecked, was type-wide     → every apartment of the type "off"
 *   unchecked, was not type-wide → this apartment "off", the rest unchanged
 *
 * @param {{ apartment: ApartmentKey, apartmentsOfType: readonly ApartmentKey[], rows: readonly NoteRow[], change: NoteChange, now?: Date }} input
 *   rows: the stored rows of this note kind for (at least) the apartments of the type
 * @returns {{ upsert: NoteRow[], delete: { building_code: string, unit_no: number }[] }}
 * @throws {NoteReadOnlyError} when a write would modify or delete a locked (is_read_only) row
 */
export function planNoteChange({ apartment, apartmentsOfType, rows, change, now = new Date() }) {
  const planType = apartment.plan_type;
  const inType = new Set(apartmentsOfType.map((a) => aptKey(a.building_code, a.unit_no)));
  const stored = new Map(
    rows
      .filter(
        (r) => r.note_code === change.noteCode && inType.has(aptKey(r.building_code, r.unit_no)),
      )
      .map((r) => [aptKey(r.building_code, r.unit_no), r]),
  );
  const wasTypeWide = [...stored.values()].some(
    (r) => r.applies_to_plan_type && r.plan_type === planType,
  );
  const self = aptKey(apartment.building_code, apartment.unit_no);

  /** @type {Map<string, boolean | null>} desired state per apartment: true = type, false = own, null = off */
  const desired = new Map();
  for (const a of apartmentsOfType) {
    const k = aptKey(a.building_code, a.unit_no);
    let state;
    if (change.checked && change.appliesToPlanType) state = true;
    else if (wasTypeWide) state = k === self && change.checked ? false : null;
    else if (k === self) state = change.checked ? false : null;
    else {
      const r = stored.get(k);
      state = r ? false : null; // not type-wide, so any stored row is the apartment's own
    }
    desired.set(k, state);
  }

  /** @type {NoteRow[]} */
  const upsert = [];
  /** @type {{ building_code: string, unit_no: number }[]} */
  const del = [];
  for (const a of apartmentsOfType) {
    const k = aptKey(a.building_code, a.unit_no);
    const want = desired.get(k);
    const have = stored.get(k);
    if (want === null || want === undefined) {
      if (have) del.push({ building_code: a.building_code, unit_no: a.unit_no });
    } else if (!have || have.applies_to_plan_type !== want || have.plan_type !== planType) {
      upsert.push({
        lottery_no: change.lotteryNo,
        building_code: a.building_code,
        unit_no: a.unit_no,
        note_code: change.noteCode,
        applies_to_plan_type: want,
        plan_type: planType,
        is_read_only: false,
        value: have?.value ?? null, // kept when the row is rewritten (e.g. own → type)
        updated_at: now,
      });
    }
  }
  const touched = new Set([...upsert, ...del].map((r) => aptKey(r.building_code, r.unit_no)));
  const locked = [...stored.values()].filter(
    (r) => r.is_read_only === true && touched.has(aptKey(r.building_code, r.unit_no)),
  );
  if (locked.length)
    throw new NoteReadOnlyError(
      `Note "${change.noteCode}" is read-only on ${locked
        .map((r) => aptKey(r.building_code, r.unit_no))
        .join(', ')}`,
    );
  return { upsert, delete: del };
}

const BUILDING = /^[A-Za-z0-9]{1,8}$/;
const CODE = /^[a-z_]{1,32}$/;
const positiveInt = (v) => Number.isInteger(v) && v > 0;

/**
 * Validates a change as the API receives it. Path values arrive as strings.
 *
 * @param {{ lottery: string | number, building: string, unit: string | number, code: string }} path
 * @param {unknown} body `{ checked: boolean, appliesToPlanType: boolean }`
 * @returns {{ ok: true, change: NoteChange } | { ok: false, error: string }}
 */
export function validateNoteChange(path, body) {
  const lotteryNo = Number(path.lottery);
  const unitNo = Number(path.unit);
  if (!positiveInt(lotteryNo)) return { ok: false, error: 'Invalid lottery number' };
  if (!BUILDING.test(path.building)) return { ok: false, error: 'Invalid building code' };
  if (!positiveInt(unitNo)) return { ok: false, error: 'Invalid apartment number' };
  if (!CODE.test(path.code)) return { ok: false, error: 'Invalid note code' };
  if (typeof body !== 'object' || body === null || Array.isArray(body))
    return { ok: false, error: 'The body must be a JSON object' };
  const { checked, appliesToPlanType } = /** @type {Record<string, unknown>} */ (body);
  if (typeof checked !== 'boolean' || typeof appliesToPlanType !== 'boolean')
    return { ok: false, error: '"checked" and "appliesToPlanType" must be true or false' };
  if (!checked && appliesToPlanType)
    return { ok: false, error: 'A note that is not checked cannot apply to the plan type' };
  return {
    ok: true,
    change: {
      lotteryNo,
      buildingCode: path.building,
      unitNo,
      noteCode: path.code,
      checked,
      appliesToPlanType,
    },
  };
}
