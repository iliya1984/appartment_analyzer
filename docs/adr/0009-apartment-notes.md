# 0009 — User data in MySQL: the API writes apartment notes

**Status.** Accepted (2026-11-28). Extends [0008](0008-mysql-data-source.md).

**Context.** The apartment sheet gets a "הערות" tab: yes/no notes the user records after studying
an apartment's plan and location (for now "פיר אשפה צמוד לדירה" and "נוף פתוח"), each with
"נכון לכל הדירות מטיפוס זה" to apply it to the whole plan type. The answers must survive a reload
and appear as כן/לא columns in the Excel exports. Until now only the ETL wrote to the database,
and everything in it could be rebuilt from the workbook. Plan:
[plans/apartment-notes.md](../../plans/apartment-notes.md).

**Decision.**

- Two **user tables**, `note_kind` (the catalogue, seeded from `data/layer/noteKinds.mjs`) and
  `apartment_note` (one row per apartment and checked note, keyed by lottery, building, unit and
  note; `applies_to_plan_type` marks type-wide answers). They are listed in `USER_TABLES`, apart
  from the ETL's `TABLES`, with their own `USER_SCHEMA_VERSION`.
- `apartment_note` has **no foreign key to `apartment`**. The ETL replaces a project by deleting
  and reinserting it: a cascading key would wipe the notes on every run, and a restricting one
  would block the run. Notes of apartments that disappear are kept and ignored when read.
- `--recreate` drops only the ETL tables; user tables are never dropped and change only through
  additive migrations. `ensureSchema()` creates them if missing, so one ordinary `npm run etl`
  adds them to an existing database.
- "Type-wide" is all-or-nothing within a plan type. The rules live once in `data/layer/notes.mjs`:
  `planNoteChange()` writes a change for the whole type in one transaction, and `effectiveNotes()`
  re-applies the invariant on read against the current plan types, so ETL reloads cannot break it.
  `src/domain/notes.ts` mirrors the rules for the optimistic update.
- The API writes through `PUT /api/projects/:lottery/apartments/:building/:unit/notes/:code`
  (JSON only, 1 kB limit, validated) and connects as a new MySQL user **`aa_api`**:
  `SELECT` on the database, `INSERT/UPDATE/DELETE` on `apartment_note` only.
- **Locked notes** (2026-11-29, notes schema v2): `apartment_note.is_read_only` (default false) is
  set by hand in the database. A change that would modify or delete a locked row, on the
  apartment itself or through a type-wide change, is refused as a whole (`NoteReadOnlyError`,
  409), so "type" stays all-or-nothing. The tab disables the checkboxes that would do so
  (`blockedByReadOnly()` in `src/domain/notes.ts`) and says why. A lock applies to a checked note
  (a stored row); an unchecked note has no row to lock. `ensureSchema()` migrates v1 in place
  (`USER_MIGRATIONS` in `model.mjs`); a database with a newer notes schema is refused.
- **Note values** (2026-11-29, notes schema v3): `apartment_note.value` (VARCHAR(500), nullable) is
  optional text set in the database and shown read-only under the note in the tab (when not
  empty). It belongs to the apartment's own row: a rewrite of the row (e.g. own → type-wide) keeps
  it, unchecking the note deletes the row and the value with it. The site never writes it.
- **Computed notes** (2026-11-29): "סוג נוף" (`view_type`) replaces "נוף פתוח" (`open_view`, now
  inactive). The ETL computes it from the building, floor and balcony direction
  (`data/etls/core/viewType.mjs`) and passes it as `LoadSet.computedNotes`; `replaceProject()`
  replaces every row of those note codes for the project in the same transaction, as read-only
  rows whose `value` is the view type. Other notes are untouched. A locked note with a value is
  shown as "label: value" without checkboxes, and the exports write the value instead of כן/לא.
  "מספר כיווני אוויר" (`air_directions`, `data/etls/core/airDirections.mjs`) is a second computed
  note: the count from the air directions CSV, written type-wide (`applies_to_plan_type`) for the
  plan types where every apartment has the same count; the tab then adds "זהה בכל הדירות מטיפוס …".
- The SPA loads the notes after the dataset and never waits for them. A failed save is rolled
  back with a toast; an export made without notes leaves out the note columns and says so.

**Consequences.**

- The database now holds data that exists nowhere else: back it up (`mysqldump`) before
  dropping it.
- There are no user accounts, so notes are shared by everyone who uses the same database.
  Per-user notes would add `user_id` to the key.
- Adding a note is one entry in `noteKinds.mjs` plus `npm run etl`; no code changes.
