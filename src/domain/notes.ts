import { he } from '@/i18n/he';
import type { Apartment } from './types';

/**
 * Apartment notes: the user's own yes/no assessment of an apartment after studying its plan and
 * location (the sheet's "הערות" tab). Stored in the database through the API.
 *
 * Per apartment and note kind there are three states:
 *   off   not true for this apartment
 *   own   true for this apartment only
 *   type  true for every apartment of its plan type
 * "type" is all-or-nothing within a plan type. The server enforces it (data/layer/notes.mjs);
 * applyNoteChange() mirrors the same rules for the optimistic update.
 *
 * A note can be locked (read-only, set by hand in the database): the site may not change it, and a
 * change that would modify or remove a locked note on any apartment is refused as a whole
 * (blockedByReadOnly() here, NoteReadOnlyError on the server).
 * A note may also carry a text value from the database (noteValue()), shown read-only in the tab.
 */

export interface NoteKind {
  code: string;
  /** The description, from the database (e.g. "סוג נוף"). */
  label: string;
}

export type NoteState = 'off' | 'own' | 'type';

/** One checked note, as the API sends it. */
export interface NoteEntry {
  apartmentId: string;
  code: string;
  appliesToPlanType: boolean;
  /** Locked in the database: the site may not change it. */
  readOnly: boolean;
  /** Optional text stored with the note in the database, shown in the tab. */
  value?: string | null;
}

export interface NotesSnapshot {
  kinds: readonly NoteKind[];
  /** apartment id → note code → state; "off" is never stored. */
  byApartment: ReadonlyMap<string, ReadonlyMap<string, Exclude<NoteState, 'off'>>>;
  /** `<apartmentId>|<code>` of the locked notes. */
  readOnly: ReadonlySet<string>;
  /** `<apartmentId>|<code>` → the note's text, for the notes that have one. */
  values: ReadonlyMap<string, string>;
}

/** What the user asks for on one note of one apartment (the PUT body). */
export interface NoteChange {
  checked: boolean;
  appliesToPlanType: boolean;
}

export const EMPTY_NOTES: NotesSnapshot = {
  kinds: [],
  byApartment: new Map(),
  readOnly: new Set(),
  values: new Map(),
};

const lockKey = (apartmentId: string, code: string) => `${apartmentId}|${code}`;

/** Whether the note is locked on the apartment (the site may not change it). */
export const isReadOnly = (snapshot: NotesSnapshot, apartmentId: string, code: string): boolean =>
  snapshot.readOnly.has(lockKey(apartmentId, code));

/** The note's text on the apartment, if the database has one. */
export const noteValue = (
  snapshot: NotesSnapshot,
  apartmentId: string,
  code: string,
): string | undefined => snapshot.values.get(lockKey(apartmentId, code));

export function buildNotesSnapshot(
  kinds: readonly NoteKind[],
  entries: readonly NoteEntry[],
): NotesSnapshot {
  const byApartment = new Map<string, Map<string, Exclude<NoteState, 'off'>>>();
  const readOnly = new Set<string>();
  const values = new Map<string, string>();
  for (const e of entries) {
    if (e.readOnly) readOnly.add(lockKey(e.apartmentId, e.code));
    if (e.value) values.set(lockKey(e.apartmentId, e.code), e.value);
    let notes = byApartment.get(e.apartmentId);
    if (!notes)
      byApartment.set(e.apartmentId, (notes = new Map<string, Exclude<NoteState, 'off'>>()));
    notes.set(e.code, e.appliesToPlanType ? 'type' : 'own');
  }
  return { kinds, byApartment, readOnly, values };
}

export const noteState = (snapshot: NotesSnapshot, apartmentId: string, code: string): NoteState =>
  snapshot.byApartment.get(apartmentId)?.get(code) ?? 'off';

/** Whether the note is true for the apartment (the Excel value). */
export const noteAnswer = (snapshot: NotesSnapshot, apartmentId: string, code: string): boolean =>
  noteState(snapshot, apartmentId, code) !== 'off';

/** A click on the note's own checkbox. */
export const toggleNote = (state: NoteState): NoteChange =>
  state === 'off'
    ? { checked: true, appliesToPlanType: false }
    : { checked: false, appliesToPlanType: false };

/** A click on "true for every apartment of this type". Checking it also checks the note. */
export const toggleTypeWide = (state: NoteState): NoteChange =>
  state === 'type'
    ? { checked: true, appliesToPlanType: false }
    : { checked: true, appliesToPlanType: true };

/** The entries of one note on the given apartments, as a list (for replacing and rolling back). */
export function typeEntries(
  snapshot: NotesSnapshot,
  apartments: readonly Apartment[],
  code: string,
): NoteEntry[] {
  const out: NoteEntry[] = [];
  for (const a of apartments) {
    const state = noteState(snapshot, a.id, code);
    if (state !== 'off')
      out.push({
        apartmentId: a.id,
        code,
        appliesToPlanType: state === 'type',
        readOnly: isReadOnly(snapshot, a.id, code),
        value: noteValue(snapshot, a.id, code) ?? null,
      });
  }
  return out;
}

/** Replaces one note on the given apartments with `entries` (the server's answer). */
export function replaceTypeNotes(
  snapshot: NotesSnapshot,
  apartments: readonly Apartment[],
  code: string,
  entries: readonly NoteEntry[],
): NotesSnapshot {
  const byApartment = new Map(snapshot.byApartment);
  const readOnly = new Set(snapshot.readOnly);
  const values = new Map(snapshot.values);
  const want = new Map(entries.filter((e) => e.code === code).map((e) => [e.apartmentId, e]));
  for (const a of apartments) {
    const notes = new Map(byApartment.get(a.id));
    const e = want.get(a.id);
    if (e) notes.set(code, e.appliesToPlanType ? 'type' : 'own');
    else notes.delete(code);
    if (e?.readOnly) readOnly.add(lockKey(a.id, code));
    else readOnly.delete(lockKey(a.id, code));
    if (e?.value) values.set(lockKey(a.id, code), e.value);
    else values.delete(lockKey(a.id, code));
    if (notes.size) byApartment.set(a.id, notes);
    else byApartment.delete(a.id);
  }
  return { kinds: snapshot.kinds, byApartment, readOnly, values };
}

/** The apartments of `apartment`'s plan type (itself included), in dataset order. */
export const apartmentsOfType = (
  apartments: readonly Apartment[],
  apartment: Apartment,
): Apartment[] => apartments.filter((a) => a.planType === apartment.planType);

/**
 * The state after `change` on `apartment` (see plans/apartment-notes.md §1.2):
 *   checked + type box           → the whole type "type"
 *   checked, was type-wide       → this apartment "own", the rest of the type "off"
 *   checked, was not type-wide   → this apartment "own", the rest unchanged
 *   unchecked, was type-wide     → the whole type "off"
 *   unchecked, was not type-wide → this apartment "off", the rest unchanged
 */
export function applyNoteChange(
  snapshot: NotesSnapshot,
  apartments: readonly Apartment[],
  apartment: Apartment,
  code: string,
  change: NoteChange,
): NotesSnapshot {
  const ofType = apartmentsOfType(apartments, apartment);
  const wasTypeWide = ofType.some((a) => noteState(snapshot, a.id, code) === 'type');
  const entries: NoteEntry[] = [];
  for (const a of ofType) {
    const self = a.id === apartment.id;
    let state: NoteState;
    if (change.checked && change.appliesToPlanType) state = 'type';
    else if (wasTypeWide) state = self && change.checked ? 'own' : 'off';
    else if (self) state = change.checked ? 'own' : 'off';
    else state = noteState(snapshot, a.id, code);
    if (state !== 'off')
      entries.push({
        apartmentId: a.id,
        code,
        appliesToPlanType: state === 'type',
        readOnly: isReadOnly(snapshot, a.id, code),
        value: noteValue(snapshot, a.id, code) ?? null, // the server keeps it on a rewrite
      });
  }
  return replaceTypeNotes(snapshot, ofType, code, entries);
}

/**
 * Whether `change` would modify or remove the note on an apartment where it is locked (the
 * apartment itself or, for type-wide changes, another apartment of its plan type). The server
 * refuses such a change (409), so the GUI disables the checkbox.
 */
export function blockedByReadOnly(
  snapshot: NotesSnapshot,
  apartments: readonly Apartment[],
  apartment: Apartment,
  code: string,
  change: NoteChange,
): boolean {
  const ofType = apartmentsOfType(apartments, apartment);
  if (!ofType.some((a) => isReadOnly(snapshot, a.id, code))) return false;
  const after = applyNoteChange(snapshot, apartments, apartment, code, change);
  return ofType.some(
    (a) =>
      isReadOnly(snapshot, a.id, code) &&
      noteState(snapshot, a.id, code) !== noteState(after, a.id, code),
  );
}

// ---- Notes as data: filter values, sort values and display (results list, table, filters) ----

/** Filter value of a checked note without text (e.g. "פיר אשפה צמוד לדירה"). */
export const NOTE_YES = '__yes';
/** Filter value of an unchecked note, or of a note without text where others have one. */
export const NOTE_NO = '__no';

/**
 * The note on the apartment as one filter value: its text when it has one (e.g. "נוף לים", "3"),
 * otherwise NOTE_YES / NOTE_NO.
 */
export const noteFilterValue = (snapshot: NotesSnapshot, apartmentId: string, code: string) =>
  noteValue(snapshot, apartmentId, code) ??
  (noteAnswer(snapshot, apartmentId, code) ? NOTE_YES : NOTE_NO);

const NUMERIC_RE = /^-?\d+(?:\.\d+)?$/;

const CV = he.notes.computedValues;

/**
 * Numeric codes of the values of some notes: the note sorts by the code instead of the text
 * (ascending = lowest code first). Other values sort as before (number or text).
 */
export const NOTE_VALUE_CODES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  view_type: { [CV.viewType.sea]: 2, [CV.viewType.open]: 1, [CV.viewType.regular]: 0 },
  building_height: { [CV.buildingHeight.low]: 1, [CV.buildingHeight.high]: 0 },
  garden_apartment: { [CV.gardenApartment.yes]: 1, [CV.gardenApartment.no]: 0 },
  above_ramp: { [CV.aboveRamp.yes]: 1, [CV.aboveRamp.no]: 0 },
  sold: { [CV.sold.yes]: 1, [CV.sold.no]: 0 },
};

/**
 * Filter options a note always offers, even when no apartment has them yet (e.g. "נמכר": every
 * apartment starts as לא, and the filter must still offer כן / לא).
 */
export const NOTE_FIXED_FILTER_OPTIONS: Readonly<Record<string, readonly string[]>> = {
  sold: [CV.sold.yes, CV.sold.no],
};

/** The numeric code of a note value (NOTE_VALUE_CODES), or undefined when it has none. */
export const noteValueCode = (code: string, value: string): number | undefined =>
  NOTE_VALUE_CODES[code]?.[value];

/**
 * The note on the apartment as a sort key: its code when the value has one (NOTE_VALUE_CODES), a
 * numeric text as a number, other text as is, and a note without text as 1 (checked) / 0. A note
 * with text elsewhere but none here is null (last).
 */
export function noteSortValue(
  snapshot: NotesSnapshot,
  apartmentId: string,
  code: string,
  hasValues: boolean,
): number | string | null {
  const value = noteValue(snapshot, apartmentId, code);
  if (value != null)
    return noteValueCode(code, value) ?? (NUMERIC_RE.test(value) ? Number(value) : value);
  if (hasValues) return null;
  return noteAnswer(snapshot, apartmentId, code) ? 1 : 0;
}

/** Whether any apartment has a text value for the note (then it sorts and filters by text). */
export function noteHasValues(snapshot: NotesSnapshot, code: string): boolean {
  const suffix = `|${code}`;
  for (const key of snapshot.values.keys()) if (key.endsWith(suffix)) return true;
  return false;
}

const compareFilterValues = (a: string, b: string): number => {
  const rank = (v: string) => (v === NOTE_YES ? 0 : v === NOTE_NO ? 2 : 1);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (NUMERIC_RE.test(a) && NUMERIC_RE.test(b)) return Number(a) - Number(b);
  return a.localeCompare(b, 'he');
};

/** The distinct filter values of a note over the apartments: yes, then texts, then no. */
export function noteFilterOptions(
  snapshot: NotesSnapshot,
  apartments: readonly Apartment[],
  code: string,
): string[] {
  const seen = new Set<string>(NOTE_FIXED_FILTER_OPTIONS[code]);
  for (const a of apartments) seen.add(noteFilterValue(snapshot, a.id, code));
  return [...seen].sort(compareFilterValues);
}

/** A note shown on an apartment: "label: value" for a note with text, the label when checked. */
export interface NoteDisplay {
  code: string;
  label: string;
  value?: string;
}

/** The notes that are true for the apartment, in kind order. */
export function apartmentNoteDisplays(snapshot: NotesSnapshot, apartmentId: string): NoteDisplay[] {
  const out: NoteDisplay[] = [];
  for (const k of snapshot.kinds) {
    if (!noteAnswer(snapshot, apartmentId, k.code)) continue;
    const value = noteValue(snapshot, apartmentId, k.code);
    out.push(
      value != null ? { code: k.code, label: k.label, value } : { code: k.code, label: k.label },
    );
  }
  return out;
}
