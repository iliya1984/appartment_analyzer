# Plan: Apartment notes (user feedback checkboxes), stored in MySQL and exported to Excel

Status: **implemented** (2026-11-28, [ADR 0009](../docs/adr/0009-apartment-notes.md)) · Date: 2026-11-28

**Goal.** The user studies an apartment's plan and location and records what they found, as
checkboxes in a new **"הערות"** (Notes) tab of the apartment sheet. The answers are stored in the
database, are shown again the next time the sheet opens, and become columns in the Excel exports.

Scope:

1. A new sheet tab `notes` with two notes for now: **פיר אשפה צמוד לדירה** (garbage chute next to
   the apartment) and **נוף פתוח** (open view). The list of notes is data, so adding a third note
   later is one row, not a code change.
2. Next to each note, a second checkbox **נכון לכל הדירות מטיפוס זה** (true for every apartment of
   this plan type). While it is checked, the note is checked, with the flag, on **every**
   apartment of the same plan type (`T-T5C`, …). Unchecking it removes it from all of them.
3. The answers are saved in a new MySQL table, keyed by lottery, building and apartment number,
   and loaded when the site starts.
4. Both Excel exports (results and My List) get one column per note, with the values **כן** / **לא**.

This is the first time the site **writes** to the database: until now the API was read-only
(`aa_reader`) and only the ETL wrote. Most of the design below is about doing that without
weakening the ETL's guarantees (reruns, `--recreate`, schema version) or the read path.

---

## 0. Current state (what we build on)

- **Sheet**: `features/apartment-detail/ApartmentSheet.tsx` renders Radix `Tabs` from
  `SHEET_TABS` in `store/uiStore.ts` (`insights | plans | building | schematic`). The tab is in the
  URL (`?apt=<id>&tab=…`) and labels are in `he.sheet.tabs`.
- **Data layer** (`data/layer/`): the logical schema `model.mjs` (`TABLES`, `SCHEMA_VERSION = 1`),
  adapters `mysql` and `memory` behind the `TargetAdapter` contract
  (`adapters/index.mjs`, contract suite `__tests__/adapterContract.mjs`).
- **ETL semantics that matter here**:
  - `replaceProject()` deletes the `project` row and lets `ON DELETE CASCADE` remove buildings and
    apartments, then reinserts them. Any table with a cascading FK to `apartment` is **wiped on
    every ETL run**.
  - `--recreate` drops **every** table in `TABLES` ("all data comes from the workbook, recreating
    loses nothing"). That stops being true once user data lives in the database.
  - The memory adapter's `check()` validates every FK of every table in `TABLES` after a load.
- **API** (`server/`, Hono): `GET /api/health`, `/api/dataset`, `/api/projects/:lottery/dataset`,
  through `createRepository(adapter)`; MySQL user `aa_reader` (`GRANT SELECT`).
- **Exports**: `data/workbook/exportApartments.ts` (results + "סינון" sheet) and
  `exportMyList.ts`. `domain/__tests__/golden.test.ts` requires `buildExportTable(entries, dataset)`
  to equal the legacy export, so the My List table may not change when called as today.
- **Name clash**: My List already has a free-text column called **הערות** (`he.exportSheet.notes`).
  The new note columns are headed by each note's own label, so the files stay unambiguous; the tab
  is still called "הערות" as requested (see §8, Q3).
- There are **no user accounts**. The site runs locally for one person; notes are therefore per
  database, not per user (see §8, Q2).

---

## 1. Behaviour

### 1.1 The tab

A fifth tab `notes` ("הערות") after `schematic`. For each note kind, one row:

```
[✓] פיר אשפה צמוד לדירה        [ ] נכון לכל הדירות מטיפוס T-T5C (12 דירות)
[ ] נוף פתוח                   [ ] נכון לכל הדירות מטיפוס T-T5C (12 דירות)
```

- Native `<input type="checkbox">` with `<label>` (no new Radix dependency); the type checkbox's
  label names the plan type and how many apartments it affects.
- A short intro line explains that this is the user's own assessment from the plan and location.
- Each change is saved immediately (no Save button). While a row saves, its checkboxes are
  disabled and an `aria-live="polite"` line says "שומר…"; on failure the change is rolled back and
  a toast says it was not saved.
- After a type-wide change, a toast says how many apartments changed ("סומן ב־12 דירות" /
  "הוסר מ־12 דירות"), because the change reaches apartments the user is not looking at.
- If the notes could not be loaded, the tab shows the error and a retry button; the other tabs
  are unaffected (notes never block the app, unlike the dataset in `DataGate`).

### 1.2 State and transitions

Per apartment and note kind there are three states:

| State | Note box | Type box | Meaning                                         |
| ----- | -------- | -------- | ----------------------------------------------- |
| off   | ☐        | ☐        | not true for this apartment                     |
| own   | ☑        | ☐        | true for this apartment only                    |
| type  | ☑        | ☑        | true for every apartment of this plan type      |

Invariant: **"type" is all-or-nothing within a plan type.** If one apartment of plan type P has
note N in state "type", every apartment of P has it.

Transitions, from the apartment the user is on (A, plan type P):

| User action                   | Result on A | Result on the other apartments of P                |
| ----------------------------- | ----------- | -------------------------------------------------- |
| check the note                | own         | unchanged                                          |
| uncheck the note (A was own)  | off         | unchanged                                          |
| check the type box            | type        | **type** (the note is checked on all of them)      |
| uncheck the type box          | own         | **off** (removed from all of them)                 |
| uncheck the note (A was type) | off         | **off** (removed from all of them)                 |

Checking the type box also checks the note, so it never needs to be disabled. Unchecking only the
type box keeps the note on the apartment the user is looking at (they did not uncheck it) and
removes it from the rest of the type, as requested. Apartments of P that had the note as "own"
before the type-wide check also end up "off" after a type-wide uncheck: the type-wide decision
replaced theirs (see §8, Q1).

### 1.3 Excel

- **Results export** (`almogim-apartments-…xlsx`, sheet "דירות"): after "ברשימה שלי", one column
  per note kind in display order, headed by its label, values **כן** / **לא**.
- **My List export** (`almogim-priorities.xlsx`): the same columns after the free-text "הערות".
- The type-wide flag is not exported (the request is yes/no per apartment).
- If the notes failed to load, the exports are built without the note columns and a toast says so
  (the export itself must not fail because of notes).
- The CSV fallback gets the same columns (it is built from the same `ExportTable`).

---

## 2. Database design

### 2.1 Tables (logical, `data/layer/model.mjs`)

Two new tables, kept in a separate list **`USER_TABLES`** (not `TABLES`):

**`note_kind`**: the catalogue of notes (holds the description).

| Column          | Type          | Notes                                   |
| --------------- | ------------- | --------------------------------------- |
| `code`          | string(32) PK | stable id, e.g. `garbage_chute`         |
| `label`         | string(200)   | Hebrew description shown in the UI/Excel |
| `display_order` | integer       | order in the tab and in the exports     |
| `active`        | boolean       | hide a kind without losing its answers  |

Seeded from `data/layer/noteKinds.mjs` (upserted by `ensureSchema`, so editing a label and rerunning
`npm run etl` updates it):

```js
export const NOTE_KINDS = [
  { code: 'garbage_chute', label: 'פיר אשפה צמוד לדירה', display_order: 1, active: true },
  { code: 'open_view', label: 'נוף פתוח', display_order: 2, active: true },
];
```

**`apartment_note`**: one row per apartment and checked note. A row exists ⇔ the note is checked.

| Column                 | Type        | Notes                                          |
| ---------------------- | ----------- | ---------------------------------------------- |
| `lottery_no`           | integer PK  |                                                |
| `building_code`        | string(8) PK| e.g. `A1`                                      |
| `unit_no`              | integer PK  | apartment number                               |
| `note_code`            | string(32) PK | FK → `note_kind.code`                        |
| `applies_to_plan_type` | boolean     | true in state "type"                           |
| `plan_type`            | string(16)  | the apartment's plan type when written (audit) |
| `updated_at`           | timestamp   |                                                |

Primary key `(lottery_no, building_code, unit_no, note_code)`; index
`(lottery_no, note_code, plan_type)`.

This is the table requested (description via `note_kind`, the type-wide flag, building and
apartment number as the key). The description lives once in `note_kind` instead of being copied
into every row; the MySQL view **`v_apartment_note`** joins them, so Workbench shows exactly
`building_code, unit_no, label, applies_to_plan_type, plan_type, updated_at` with the Hebrew text.

### 2.2 Deliberately no FK to `apartment`

`apartment_note` has **no foreign key to `apartment`**:

- with `ON DELETE CASCADE`, every ETL run (`replaceProject` deletes and reinserts the project)
  would delete all notes;
- without cascade, `replaceProject` would fail as soon as one note exists.

Notes therefore survive ETL reruns. A note whose apartment disappears from the workbook stays in
the table (it comes back if the apartment does) and is ignored on read (§3.2). The FK
`note_code → note_kind.code` is kept (both are user tables).

### 2.3 Schema versioning and `--recreate`

- `TABLES` keeps `SCHEMA_VERSION = 1` (the ETL tables do not change).
- `USER_TABLES` get their own `USER_SCHEMA_VERSION = 1`, stored in `schema_info` as
  `user_schema_version`. Future changes to user tables are **migrations** (additive DDL), never a
  drop: user data cannot be restored from the workbook.
- `ensureSchema()` creates the user tables if missing (`CREATE TABLE IF NOT EXISTS`) and upserts
  `NOTE_KINDS`. So on the existing database, one ordinary `npm run etl` adds them; no `--recreate`.
- `--recreate` drops `TABLES` and the views only; `dropStatements()` leaves `USER_TABLES` alone.
  The CLI help and `data/etls/README.md` say so. (If a full wipe is ever needed it is a manual
  `DROP DATABASE`.)
- `open()` (API) additionally checks that `user_schema_version` matches, with the message "Run
  `npm run etl` to create the notes tables".
- The memory adapter: `ensureSchema({ recreate })` keeps the user tables, and `check()` validates
  only the ETL tables' FKs plus `note_code → note_kind` (no apartment FK, as in MySQL).

### 2.4 MySQL users

The API now writes, but only notes. A new user replaces `aa_reader` in `server/.env`:

```sql
CREATE USER 'aa_api'@'localhost' IDENTIFIED BY '…';
GRANT SELECT ON appartment_analyzer.* TO 'aa_api'@'localhost';
GRANT INSERT, UPDATE, DELETE ON appartment_analyzer.apartment_note TO 'aa_api'@'localhost';
```

`aa_reader` stays for read-only tools. The grant script goes in `data/etls/README.md` (the
password is never committed; `server/.env.example` gets the new variable names only).

---

## 3. Shared logic and adapter contract

### 3.1 Pure rules (`data/layer/notes.mjs`, new, database-neutral)

- `effectiveNotes(rows, apartments)` → the notes as the site sees them:
  - drops rows whose apartment is not in the current dataset;
  - re-applies the invariant against **current** plan types: for each `(note_code, plan_type)`
    where any current apartment of that type has `applies_to_plan_type`, every apartment of that
    type is returned in state "type". This repairs drift after an ETL run adds an apartment to a
    type or changes an apartment's plan type, without the ETL knowing about notes.
- `planNoteChange(current, apartmentsOfType, change)` → `{ upsert: Row[], delete: Key[] }`, the
  transition table of §1.2 applied to the effective state of one `(plan type, note code)`.
- `validateNoteChange(body)`: `checked` and `appliesToPlanType` are booleans;
  `{ checked: false, appliesToPlanType: true }` is invalid.

### 3.2 Adapter contract (`TargetAdapter`, both adapters)

```
readNotes(lotteryNo) → { kinds: NoteKind[], rows: ApartmentNoteRow[] }
changeNote(change)   → { planType, rows: ApartmentNoteRow[] }   // the type's rows after the change
```

`changeNote({ lotteryNo, buildingCode, unitNo, noteCode, checked, appliesToPlanType })`, in one
transaction:

1. read the apartment (404 if missing) and the kind (404 if unknown or inactive);
2. read the apartments of its plan type and their rows for this note code
   (`SELECT … FOR UPDATE` in MySQL, so two quick clicks cannot interleave);
3. `planNoteChange(effectiveNotes(...), …)` and write the difference;
4. return the effective rows of that `(plan type, note code)`.

The contract suite gains: notes survive `replaceProject` and `ensureSchema({ recreate: true })`;
the type-wide transitions of §1.2; drift repair after a reload that moves an apartment to another
type; unknown apartment / kind; atomicity (a failing write changes nothing).

---

## 4. API (`server/`)

| Method | Path                                                           | Body / result |
| ------ | -------------------------------------------------------------- | ------------- |
| GET    | `/api/notes`, `/api/projects/:lottery/notes`                    | `{ kinds: [{ code, label }], notes: [{ building, unit, code, appliesToPlanType }] }`, `Cache-Control: no-store` |
| PUT    | `/api/projects/:lottery/apartments/:building/:unit/notes/:code` | `{ checked, appliesToPlanType }` → `{ planType, notes: [...] }` (200) |

- `repository.getNotes(lottery)` / `repository.changeNote(change)` wrap the adapter (lazy `open`
  as today).
- Validation: lottery and unit positive integers, building `/^[A-Za-z0-9]{1,8}$/`, code
  `/^[a-z_]{1,32}$/`, JSON body ≤ 1 kB, `Content-Type: application/json` required (415 otherwise;
  this also blocks plain cross-site form posts). 400 bad input, 404 unknown apartment or kind,
  503 database down.
- The SPA uses `/api/notes` (default lottery) for reads, like `/api/dataset`; writes use the
  explicit lottery from `dataset.meta`.
- Vite already proxies `/api` in dev and preview; PUT needs nothing extra.
- With `API_SOURCE=memory` (e2e, CI) notes live in memory and reset when the server restarts.

---

## 5. Frontend

### 5.1 Domain (`src/domain/notes.ts`, new, pure)

- Types `NoteKind { code; label }`, `NoteState = 'off' | 'own' | 'type'`,
  `NotesSnapshot { kinds; byApartment: ReadonlyMap<apartmentId, ReadonlyMap<code, NoteState>> }`.
- `noteState(snapshot, apartmentId, code)`, `noteAnswer(...) → boolean` (for the exports).
- `applyNoteChange(snapshot, dataset, apartment, code, change)`: the same transition table, used
  for the optimistic update (the server's answer then replaces the type's entries).
- `domain/notesPayload.ts`: Zod schemas for both responses (`apartmentId` = `building-unit`, as
  in `domain/dataset.ts`).

### 5.2 Data and store

- `data/remote/notes.ts`: `fetchNotes()` and `saveNote()`, same error style as `loadDataset.ts`
  (`NotesLoadError`, timeout, Zod).
- `store/notesStore.ts` (Zustand): `status: idle | loading | ready | error`, `snapshot`,
  `pending: Set<key>`, `load()`, `setNote(apartment, code, change)` (optimistic → PUT → replace
  with the server rows; on error roll back and `uiStore.showToast`).
- `store/actions.ts`: `loadFromDatabase()` starts `notesStore.load()` after the dataset is ready
  (not awaited; `DataGate` does not wait for notes).
- Selector `useApartmentNotes(id)` in `store/selectors.ts`.

### 5.3 UI

- New feature `features/apartment-notes/` (`NotesTab.tsx`, `NotesTab.module.css`, `index.ts`).
  `apartment-detail` imports it only through `@/features/apartment-notes`.
- `SHEET_TABS` gets `'notes'` at the end (old links stay valid); `ApartmentSheet` adds the
  `Tabs.Content`. Check the tab strip on mobile with five tabs (it must scroll, not wrap).
- `he.ts`: `sheet.tabs.notes: 'הערות'` and a `notes` section: intro, `allOfType(planType, count)`,
  saving, saved/removed toasts with counts, save error, load error, retry, `yes: 'כן'`, `no: 'לא'`,
  and the export toast. The note labels themselves come from the database (data, like building
  codes), not from `he.ts`.
- Not lazy-loaded: the tab is small. Confirm with `npm run size` (≤ 200 kB).

### 5.4 Exports

- `data/workbook/exportColumns.ts`: `noteColumns<R>(snapshot, get: (r) => Apartment)` → one
  `ExportColumn` per active kind (head = label, value = `he.notes.yes` / `he.notes.no`, width from
  the label length).
- `exportApartments({ …, notes?: NotesSnapshot })`: `buildResultsTable` appends the columns.
- `buildExportTable(entries, dataset, notes?)`: appends them after "הערות" **only when a snapshot
  is passed**. The golden test calls it without one, so the legacy table and `golden.test.ts` stay
  unchanged.
- `ApartmentList` and `my-list/ExportButton` pass `notesStore.getState().snapshot` when ready,
  otherwise nothing plus the toast.

---

## 6. Implementation phases

1. **Data layer**: `USER_TABLES`, `NOTE_KINDS`, `USER_SCHEMA_VERSION`, `notes.mjs`; both
   adapters (`readNotes`, `changeNote`, user tables kept on recreate, `v_apartment_note`);
   contract tests. Run `npm run etl` on the local database; create `aa_api`.
2. **API**: routes, validation, repository methods; `server/__tests__/app.test.mjs` (memory) and
   `mysql.test.mjs` (`aa_api` may write `apartment_note` but not `apartment`; `aa_reader` may
   write nothing).
3. **Frontend data**: domain, Zod payloads, remote, store, startup load.
4. **Notes tab**: UI, i18n, component tests.
5. **Exports**: note columns in both files.
6. **Docs and graph**: ADR 0009 "User data in MySQL: the API writes notes" (separate user tables,
   no FK to `apartment`, `--recreate` keeps them, `aa_api`); README (the tab, the export columns);
   CLAUDE.md (data flow now has a write path, `aa_api`, user tables); `data/etls/README.md`;
   `server/.env.example`; `npm run graph:update`.

---

## 7. Testing

| Area                 | Where                                     | What                                                                 |
| -------------------- | ----------------------------------------- | -------------------------------------------------------------------- |
| Rules                | `data/layer/__tests__/notes.test.mjs`     | every row of the §1.2 table; drift repair; validation                |
| Adapters             | `adapterContract.mjs` (memory + MySQL)    | survive `replaceProject` / `--recreate`; atomic `changeNote`; 404s    |
| DDL                  | `adapters.test.mjs`                       | `--recreate` drop list excludes user tables; no FK to `apartment`    |
| API                  | `server/__tests__/app.test.mjs`           | GET/PUT shapes, 400/404/415/503, type-wide PUT returns all rows      |
| Grants               | `server/__tests__/mysql.test.mjs`         | `aa_api` can write notes only                                        |
| Domain               | `src/domain/__tests__/notes.test.ts`      | `applyNoteChange` matches the server rules (shared cases table)      |
| Store                | `src/store/__tests__/notesStore.test.ts`  | optimistic update, rollback + toast on failure                       |
| Tab                  | `features/apartment-notes/__tests__`      | checked on open from stored data; type box checks the note; a11y labels |
| Exports              | `data/workbook/__tests__`                 | columns and כן/לא values; My List without snapshot unchanged (golden) |
| E2E                  | `e2e/app.spec.ts`                         | check "type" on one apartment → another apartment of the type shows it after reopen and reload; export has the columns; axe on the tab |

`stubApi()` in `src/test/fixtures/dataset.ts` learns `/api/notes` (empty by default) so existing
app tests keep passing.

Before calling it done: typecheck, lint, prettier, vitest, build, `npm run size`,
`npm run etl:test` (+ `etl:test:mysql`), and the Playwright specs.

---

## 8. Decisions and open questions

**Decisions in this plan**

- One row per checked note per apartment (as requested), with the description in a `note_kind`
  catalogue and a view that shows them together.
- Type-wide answers are written to every apartment of the type, and `effectiveNotes` re-applies
  the invariant on read so ETL reloads cannot break it.
- Notes survive ETL reruns and `--recreate`; no FK to `apartment`.
- A dedicated API user with write access to `apartment_note` only.

**Open questions (defaults in bold)**

1. **Unchecking the type box**: **the current apartment keeps the note ("own"), the other
   apartments of the type lose it.** Alternative: it is removed from the current apartment too.
2. **Per-user notes**: there are no accounts, so **notes are shared by everyone using this
   database** (today: one person, locally). If the site ever has several users, add `user_id` to
   the key.
3. **Tab name**: **"הערות"** as requested, although My List's free-text column is also "הערות".
   Alternative: "הערות שלי" or "משוב".
4. **Export without notes** (notes failed to load): **export without the note columns and say
   so.** Alternative: block the export until notes load.
5. Show the notes as **filters** in the filters panel ("only apartments without a garbage chute")?
   Out of scope here; the snapshot in the store makes it a small follow-up.

---

## 9. Addendum (2026-11-29): read-only notes

`apartment_note.is_read_only` (BOOLEAN NOT NULL DEFAULT FALSE, notes schema v2) locks a note. It is
set by hand in MySQL, e.g.
`UPDATE apartment_note SET is_read_only = TRUE WHERE building_code = 'D15' AND unit_no = 7 AND note_code = 'open_view';`

- `planNoteChange()` refuses (`NoteReadOnlyError`, API 409) any change whose writes would modify or
  delete a locked row, including type-wide changes that reach a locked apartment of the type.
- `GET /api/notes` and the PUT answer carry `readOnly` per entry; the tab disables the checkboxes
  whose change would be refused (`blockedByReadOnly()`), shows "נעול לעריכה" and explains why.
- Only checked notes can be locked (an unchecked note has no row).
- Existing databases are migrated in place by `ensureSchema()` (`USER_MIGRATIONS`), e.g. by the
  next `npm run etl`; existing notes stay editable.

## 10. Addendum (2026-11-29): note values

`apartment_note.value` (VARCHAR(500), nullable, notes schema v3) is optional text set in MySQL, e.g.
`UPDATE apartment_note SET value = 'נוף לים מהמרפסת' WHERE building_code = 'D15' AND unit_no = 7 AND note_code = 'open_view';`

- The API returns it as `value` (string or null) per entry; the tab shows it under the note as
  "ערך: …" when it is not empty (also as the group's accessible description).
- The site never writes it. A change that rewrites the row (own ↔ type-wide) keeps it; unchecking
  the note deletes the row, value included. A type-wide note does not spread one apartment's value
  to the others.
