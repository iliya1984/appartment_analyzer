# Plan: Migrate the site's data from `apartments.data.ts` to a MySQL database

Status: **phases 1–4 implemented**: the site reads from MySQL (see "Implementation status") · Date: 2026-11-28

**Goal.** Today the site reads its data from the generated module `src/data/apartments.data.ts`.
After the migration it reads it from the local MySQL server, and `apartments.data.ts` is no longer
part of the site. MySQL is the only database now; other databases can be added later as adapters.

Scope:

1. An **ETL** that loads the contractor's price workbook (`data/files/Almogim_Prices_rev1.xlsx`) into
   MySQL, creating the database and tables if they do not exist.
2. **Rerunnable**: edit the Excel file, run the ETL again, and the tables are repopulated.
3. A **read API** (backend) that serves the data from MySQL, and a **frontend** that loads it from
   that API instead of `apartments.data.ts`.
4. **Retire** `apartments.data.ts` and the Python export that generates it.
5. A **modular data layer**: moving to another database later means writing one adapter, for both
   the ETL and the API.

Target flow after the migration:

```
Almogim_Prices_rev1.xlsx ──npm run etl──▶ MySQL ──read API (server/)──▶ site (dataset## Implementation status (2026-11-28)

**Done: the site reads its apartments from MySQL; `apartments.data.ts` is retired.**

- **Phase 1, ETL** (`data/etls/`): extract, transform, pipeline, CLI (`npm run etl`). The local
  server (MySQL 8.4, service `MySQL84`) holds `appartment_analyzer`: 1 project, 15 buildings,
  406 apartments.
- **Shared data layer** (`data/layer/`): the logical schema (`model.mjs`), the adapters
  (`adapters/mysql`, `adapters/memory.mjs`) with a new read-only `open()`, and `rawRows.mjs`
  (records → `{ meta, rows: RawRow[], source }`). The ETL and the API both use it.
- **Phase 2, read API** (`server/`, Hono, `npm run serve` → http://localhost:8787): `/api/health`,
  `/api/dataset`, `/api/projects/:lottery/dataset` (ETag, `Cache-Control: no-cache`, 404/400/503),
  and the built SPA with the `index.html` fallback. It reads as the read-only user `aa_reader`
  (`server/.env`, git-ignored), opens the database lazily and recovers when it comes back.
- **Phase 3, frontend**: `data/remote/loadDataset.ts` (fetch + Zod via `domain/datasetPayload.ts`),
  `datasetStore` with `idle | loading | ready | error`, `loadFromDatabase()` in `store/actions.ts`,
  and `app/DataGate.tsx` (loading line; error with retry; no fallback). The data page shows the
  database source, load time, city and compound number. Vite proxies `/api` in dev and preview.
- **Phase 4, retirement**: `src/data/builtIn.ts`, `scripts/export_data.py` and `npm run data:export`
  are gone. The data module is a frozen fixture (`src/test/fixtures/apartments.fixture.ts`), with
  a frozen workbook (`fixtures/Almogim_Prices_rev1.xlsx`). A test fails if app code imports
  `@/test/*`. The initial JS fell from 165.3 to 158.8 kB gzip.
- **Docs**: ADR 0008 (supersedes 0002), README, CLAUDE.md, `data/etls/README.md`.
- **Tests**: vitest projects `app` (jsdom) and `node` (`data/**`, `server/**`). Playwright runs
  `server/` on port 4180 with the memory adapter (no MySQL).

**Differences from the design below**

- `server/` is plain Node ESM with JSDoc (like `data/etls`), not TypeScript, so it runs with no
  build step.
- The SPA calls `/api/dataset` (the server's default lottery, `API_LOTTERY`) rather than a URL
  with `2181` in it. `/api/projects/:lottery/dataset` exists too; there is no `/api/projects`
  list endpoint (one project today).
- My List keeps the legacy behaviour: entries whose apartment is no longer in the data are dropped
  after the load (not shown as "no longer available").
- The data page does not show the summary sheet's declared building table yet (it is in MySQL and in
  `v_building_check`).

**Remaining (phase 5, optional)**: a CI job with a `mysql:8.4` service for `etl:test:mysql`;
`--if-changed`; a watch mode; hosting beyond this machine (open question 3).

---

.data.ts`.

---

## 0. Current state

### 0.1 There is no `data.json`

The site does not read a JSON file. The data is the TypeScript module
`src/data/apartments.data.ts`, generated from the workbook by `scripts/export_data.py` (Python,
pandas, openpyxl; it does not run on this machine because there is no Python):

```
Almogim_Prices_rev1.xlsx ──export_data.py──▶ src/data/apartments.data.ts (META + RAW[406])
                                                  │
                                                  ▼
                              src/data/builtIn.ts: buildDataset(RAW, META)  ──▶ datasetStore
```

The user can also load a workbook in the browser (`data/workbook/parseWorkbook.ts`), which
replaces the dataset for the session only.

### 0.2 What the site keeps and what it drops

I checked all 406 apartment rows of the workbook against `RAW`: they match exactly after
normalization. The site keeps the 15 apartment columns and 3 of the summary facts. These parts
of the original data are **not stored** on the site:

| Workbook data                                                     | On the site                         | In the database                         |
| ----------------------------------------------------------------- | ----------------------------------- | --------------------------------------- |
| City (`שם ישוב`: חיפה)                                            | no                                  | `project.city`                          |
| Compound number (`מספר מתחם`: 73438)                              | no                                  | `project.compound_no`                   |
| Declared units (406), target-price units (325), target share (80%) | no (recomputed from rows)           | `project.declared_*`                    |
| Total target-price area (`סה"כ שטח…`: 15,097.59 m²)               | no                                  | `project.declared_target_area_total`    |
| Per-building table: units, target share, average area             | no (the sheet's building order is lost too) | `building.declared_*`, `display_order` |
| The original cell values `כן` / `לא`, `-2.00`                     | normalized to `1`/`0`, `-2`         | normalized the same way (see 0.3)       |
| Source file identity                                              | `META.file` says `Almogim_Prices_rev1_1.xlsx` (stale name) | `source_file` + SHA-256 per load |
| Spreadsheet row of each apartment                                 | no                                  | `apartment.source_row`                  |

### 0.3 Normalization (kept identical to the site)

Areas are rounded to 2 decimals, rooms to 1 decimal, and prices to whole shekels. "כן"/"לא"
become booleans. A storage floor such as `-2.00` becomes `-2`, and
`קרקע עליון` is also split into `storage_level` = `קרקע` and `storage_sub` = `עליון` (as
`parseStorage()` does). `transform.test.mjs` proves that the ETL output, mapped back to `RawRow`,
equals the shipped `RAW` row for row, so the site and the database cannot drift apart silently.

### 0.4 Inconsistencies inside the workbook

The ETL stores the summary sheet as declared and does not "fix" it. In MySQL,
`v_building_check` shows the declared figures next to the computed ones:

- The per-building **average area** is the average over **target-price** apartments. It matches
  for 12 buildings and differs for B6 (111.57 vs 111.39), C3 (79.36 vs 128.96) and A7 (101.79 vs
  114.89).
- The per-building **target share** differs from the rows for most buildings, for example B4: 0.79
  declared vs 14/20 = 0.70.
- The **total target-price area** is 15,097.59 m² declared vs 37,069.69 m² summed from the rows.
- The unit counts (COUNTIF formulas) match.

These are questions for the developer or lottery data, not ETL bugs. The ETL does warn when the
**unit counts** disagree, since they are formulas and should always match.

---

## 1. Requirements

| #  | Requirement                                                                   | How                                                                                       |
| -- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| R1 | The ETL creates the database and tables if they do not exist                   | `ensureSchema()`: `CREATE DATABASE/TABLE IF NOT EXISTS`, views `CREATE OR REPLACE`        |
| R2 | It ingests the relevant workbook data                                          | both sheets: apartments, project facts, building table                                    |
| R3 | Edit the Excel file, rerun, and the tables are repopulated                     | full refresh per lottery in one transaction (2.3)                                         |
| R4 | Moving to another database is as simple as possible (MySQL now, others later) | logical schema + adapter interface + contract tests (2.4), used by the ETL and the API   |
| R5 | No partial or silently wrong loads                                             | validate everything first; atomic load; run log                                           |
| R6 | **The site reads its data from MySQL**                                         | read API (phase 2) + frontend data source (phase 3)                                       |
| R7 | **`apartments.data.ts` is retired**: no runtime code imports it                | phase 4: removed from the bundle, frozen copy kept only as a test fixture                 |
| R8 | The site shows the same numbers as before                                      | API returns the `RawRow` shape; golden test and parity test against both paths           |
| R9 | After an ETL rerun, the site shows the new data on the next page load         | API reads the database per request; `ETag` from `source_sha256`                           |

---

## 2. Design (phase 1, built)

### 2.1 Pipeline

```
 .xlsx ─▶ extract ─▶ transform ─▶ LoadSet ─▶ TargetAdapter ─▶ MySQL
          (SheetJS)  (validate,   (plain     (interface)       └─ or memory, or a future
                      normalize)   rows)                           Postgres / SQLite adapter
          └────────── core/: database-neutral ─────────┘ └──── adapters/<db>/ ─────┘
```

- **extract** reads every sheet into arrays of cells, plus the file name and SHA-256. Formula cells
  give the value Excel cached when the file was saved.
- **transform** is pure. It finds columns by **header text**, so reordering columns or adding new
  ones in Excel does not break a run (extra columns produce a warning). It skips blank rows,
  accepts Hebrew punctuation variants (`״`/`"`, `׳`/`'`) and numbers typed as text (`1,234 ₪`), and
  collects **all** errors with their spreadsheet row before failing.
- **errors** (the run stops and nothing is written):
  - a missing sheet or column;
  - an empty required cell;
  - a non-number;
  - a value other than `כן`/`לא`;
  - a non-positive area, rooms or price;
  - a target-price apartment without a price;
  - a duplicate building + unit;
  - a building on two plots;
  - a missing lottery number or base price.
- **warnings** (the run continues): unit counts that disagree with the summary, a building that is
  in one sheet but not the other, a storage unit assigned twice, and an extra column.

### 2.2 Schema (logical, `core/model.mjs`, `SCHEMA_VERSION = 1`)

| Table         | Key                                         | Content                                                                  |
| ------------- | ------------------------------------------- | ------------------------------------------------------------------------ |
| `project`     | `lottery_no`                                | developer, city, compound, base price per m², declared totals, source file, SHA-256, `loaded_at` |
| `building`    | `lottery_no, code` → `project`              | plot, display order, units (counted), declared units / target share / average area |
| `apartment`   | `lottery_no, building_code, unit_no` → `building` | plan and sale type, floor, rooms, areas, parking, target flag, price, storage (no, area, floor, level, sub), `source_row` |
| `etl_run`     | `id` (auto)                                 | start and end time, file, SHA-256, target, status, counts, warnings or error |
| `schema_info` | `name`                                      | `schema_version`                                                         |

- **Natural keys** (lottery, building, unit) instead of auto-increment ids. A reload produces the
  same keys, so a future API, bookmarks or the user's "My List" can refer to them across reruns.
- **The plot** is stored once per building (the workbook repeats it on every apartment row).
- **Derived values** (id `A1-1`, kind T/G/P, rooms bucket, price per m²) are not stored; they
  are views. The logic is defined once in `src/domain/dataset.ts`, and the MySQL view `v_apartment`
  mirrors it for use in Workbench.
- **Character set:** `utf8mb4` / `utf8mb4_0900_ai_ci` throughout (Hebrew text).

### 2.3 Rerun semantics (R3)

Each run **fully replaces** the workbook's lottery:
`DELETE FROM project WHERE lottery_no = ?` (it cascades to buildings and apartments) and then bulk
inserts, inside **one transaction**.

- Rows deleted from Excel disappear, edited rows change, and nothing is left behind.
- Running twice on the same file gives the same state.
- A failure rolls back, so the previous data stays in place. The run is logged as `failed` in
  `etl_run`.
- Other lotteries in the same database are not touched (ready for a second project).
- When the schema changes (bump `SCHEMA_VERSION`), the ETL refuses to load until it is run with
  `--recreate`. That is safe because every table is rebuilt from the workbook.

Why not an upsert or merge? With 406 rows a full refresh takes about 0.5 s, it has no
delete-detection logic, and it cannot leave stale rows behind.

### 2.4 Modularity (R4)

- `core/` has no database code. The **logical schema** describes tables with logical types
  (`integer`, `decimal`, `string`, `text`, `boolean`, `timestamp`), keys and foreign keys.
- **`TargetAdapter`** (`adapters/index.mjs`) is the whole contract a database must satisfy:
  `ensureSchema`, `replaceProject` (atomic), `readProject`, `startRun`, `finishRun`, `listRuns`,
  `close`. The registry loads adapters lazily, so an unused driver is never imported.
- **MySQL** (`adapters/mysql/`) generates its DDL from the logical schema (a type map of six
  entries). The SQL, views and driver live only there.
- **The contract suite** (`__tests__/adapterContract.mjs`) runs the same 8 behaviours on every
  adapter: idempotent schema creation, exact round trip, same-set rerun, changed-set rerun with no
  leftovers, atomic failure, isolation between lotteries, the run log, and recreate.

**Adding PostgreSQL later** (estimate: one file of about 150 lines and no changes elsewhere):

1. `adapters/postgres/index.mjs`, with the type map `integer→INTEGER`, `decimal→NUMERIC(p,s)`,
   `string→VARCHAR(n)`, `text→TEXT`, `boolean→BOOLEAN`, `timestamp→TIMESTAMPTZ(3)`.
   `CREATE DATABASE` has no `IF NOT EXISTS` there; check `pg_database` first.
2. Register it in `ADAPTERS` and add a `postgres` block to `config.mjs`.
3. `defineAdapterContract('postgres', …)` in `adapters.test.mjs`. It is done when that suite passes.
4. `npm run etl -- --target postgres`.

The read side (phase 2) uses the same adapters, so the API needs no changes either: with a
PostgreSQL adapter registered, `ETL_TARGET=postgres` (ETL) and `API_SOURCE=postgres` (API) switch
both the ETL and the site.

---

## 3. Phases 2–5 (2–4 implemented 2026-11-28)

The site is a static SPA, and a browser cannot connect to MySQL directly. So the migration needs a
small backend between them. Each phase below keeps the site working, and the switch happens in
phase 3.

### Phase 2: Read API (backend)

- **`server/`**: Node 24, **Hono**, TypeScript. It is built separately from the SPA and is not
  part of the 200 kB bundle. One process serves both:
  - `/api/*` from the database;
  - the built SPA from `dist/` (with a fallback to `index.html` for client routes).

  `npm run serve` starts it on `http://localhost:8787`.
- **Data access through the existing adapters.** There is no MySQL code in `server/`.
  - `ApartmentRepository { getDataset(lotteryNo), listProjects(), health() }` is implemented on top
    of the `TargetAdapter` registry, using `readProject()` and `listRuns()`.
  - `API_SOURCE` (default `mysql`) picks the adapter, so a future database changes only the adapter.
  - Because the ETL and the API now both use them, move `data/etls/core/model.mjs` and
    `data/etls/adapters/` to a shared `data/layer/`. The ETL imports them from there.
- **`toRawRows(project)`** in `data/layer/` maps the database records to `RawRow` tuples and
  `ProjectMeta`. This is the inverse of the transform. The parity test already proves this mapping
  in `transform.test.mjs`; move that code into the layer and test it there.
- **Endpoints:**
  - `GET /api/health`: database ping and the latest `etl_run`. Returns 503 when the database is
    down.
  - `GET /api/projects`: the lottery list.
  - `GET /api/projects/:lottery/dataset` returns `{ meta: ProjectMeta, rows: RawRow[] }`. This is
    **the same shape as `apartments.data.ts`**, so `buildDataset()` and every page stay unchanged.
    - Returns 404 for an unknown lottery.
    - Sets an `ETag` from `source_sha256` and `Cache-Control: no-cache`, so the browser revalidates
      on every load and an ETL rerun shows up on the next page load (R9).
- **Database access:**
  - A **read-only MySQL user** `aa_reader` (`GRANT SELECT ON appartment_analyzer.*`), with its
    password in `server/.env` (git-ignored). The ETL keeps the write user.
  - The API never calls `ensureSchema()`. A missing database is reported as an error, not created.
- **Validation:** Zod response schemas are shared with the frontend. `rawRowSchema` already exists
  in `parseWorkbook.ts`; move it to `domain/` so both sides can import it.
- **Development:** Vite `server.proxy` sends `/api` to `http://localhost:8787`, so
  `npm run dev` + `npm run serve` work together with no CORS setup.

### Phase 3: The site loads its data from the API

- **`data/remote/loadDataset.ts`:**
  1. Fetch `/api/projects/2181/dataset`, with a timeout.
  2. Validate the response with Zod.
  3. Return `buildDataset(rows, meta)`.
- **`store/datasetStore.ts`:**
  - Add `status: 'loading' | 'ready' | 'error'` and an `error` field.
  - `DataSource` becomes `{ kind: 'database'; loadedAt: string; sourceFile: string } | { kind: 'file'; fileName: string }`.
    The `built-in` kind is removed.
  - `loadFromDatabase()` replaces `resetToBuiltIn()` in `store/actions.ts`.
- **App shell:**
  - It renders the routes only once the dataset is `ready`. This means `selectors.ts`,
    `myListStore` and the pages keep receiving a non-null `Dataset` and do not change.
  - While the data loads, it shows a loading state.
  - On error, it shows a message with a "retry" button and does **not** fall back to stale built-in
    data. The database is the single source of truth.
  - All Hebrew text goes in `i18n/he.ts`.
- **The in-browser workbook upload stays.** It still replaces the dataset for the session only, and
  "back to the original data" reloads from the database.
- **`ProjectDataPage`** shows the database source: file name, load time and lottery. It can now
  also show the facts the site used to drop: city, compound number, and the declared building
  table.
- **My List** is keyed by the apartment id (`A1-1`), which comes from natural keys. Saved lists
  therefore survive ETL reruns, and an apartment deleted from Excel is shown as "no longer
  available".

### Phase 4: Retire `apartments.data.ts` and the Python export

- **Delete** `src/data/builtIn.ts` and stop importing `apartments.data.ts` in runtime code (R7).
  This also takes the 406 rows out of the initial JS bundle.
- **Tests still need the data, so freeze it.**
  - Move the file to `src/test/fixtures/apartments.fixture.ts`. It stays a fixed snapshot for the
    golden test, the component tests and `src/test/factories.ts`, and is never regenerated.
  - Copy the workbook to `fixtures/Almogim_Prices_rev1.xlsx` and run the parity test on that copy.
    That way, editing the live Excel file never breaks the tests.
- **Delete** `scripts/export_data.py` and `npm run data:export`. The ETL is now the only path from
  Excel to the site, and the stale `META.file` name disappears with them.
- **Docs:**
  - Write a new ADR `docs/adr/0008-mysql-data-source.md` that supersedes `0002-data-source.md`.
  - Update `CLAUDE.md` ("static site with no backend" changes to SPA + API + MySQL, and the
    commands list) and `README.md` (how to run: MySQL service, `npm run etl`, `npm run serve`).
- **ESLint:** forbid importing `@/test/fixtures` from non-test code, so the snapshot cannot sneak
  back into the bundle.

### Phase 5: Operations

- **Running the site:** start the `MySQL84` service (auto-start), then `npm run build && npm run serve`.
- **Updating data:** edit the Excel file, run `npm run etl`, then reload the page.
- **Backups:** run `mysqldump appartment_analyzer > backup.sql` before `--recreate`. The workbook
  itself is the real backup, since the tables can always be rebuilt from it.
- **Optional:**
  - `--if-changed`: skip the load when `source_sha256` equals the last successful run's.
  - A watch mode that reruns the ETL when the Excel file is saved.
- **CI (GitHub Actions has no local MySQL):**
  - Run `etl:test` and the app tests as today.
  - Run the MySQL contract and the API tests in a job with a `mysql:8.4` service container.
  - **E2E:** the Playwright webServer starts `server/` with `API_SOURCE=memory`, seeded from
    `fixtures/Almogim_Prices_rev1.xlsx` through the ETL pipeline. It exercises the real API path
    without a database, using the memory adapter that already exists.

### Adding another database later

This needs no change to the site, the API routes or the ETL core:

1. Write a `data/layer/adapters/<db>/` adapter (see 2.4).
2. Pass the contract suite.
3. Set `ETL_TARGET` and `API_SOURCE` to it.
4. Run `npm run etl` to fill the new database.

---

## 4. Testing

| Layer         | File                                       | What it proves                                                                  | Status |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------- | ------ |
| Transform     | `data/etls/__tests__/transform.test.mjs`   | real workbook → 406/15/325/81, project facts, **row-for-row parity with `RAW`** | built  |
|               |                                            | tolerant to reordered/extra columns, blank rows, punctuation variants, text numbers | built  |
|               |                                            | every error type with its spreadsheet row; warnings for mismatches              | built  |
| Pipeline      | `pipeline.test.mjs` (memory target)        | load + run log; **edit Excel → rerun → repopulated**; invalid file leaves data intact; failed load logged; dry run writes nothing | built  |
| Adapters      | `adapters.test.mjs` + `adapterContract.mjs` | contract on memory (always) and MySQL (`etl:test:mysql`); schema and FK sanity; DDL type mapping; identifier injection guard | built  |
| Mapping (ph. 2) | `data/layer/__tests__/toRawRows.test.mjs` | database records → `RawRow[]` + meta equals the fixture snapshot row for row     | planned |
| API (ph. 2)   | `server/**/__tests__`                      | repository on the memory adapter; `/dataset` shape passes the Zod schema; 404 unknown lottery; `ETag` changes after a rerun, 304 when unchanged; 503 when the database is down | planned |
| API on MySQL (ph. 2) | `server/**/__tests__` (`ETL_TEST_MYSQL=1`) | ETL into a throwaway database → API returns 406 rows; `aa_reader` cannot `INSERT`/`DELETE` | planned |
| Frontend (ph. 3) | `store/__tests__`, `app/__tests__`      | loading state; dataset from a mocked API; error + retry; no built-in fallback; workbook upload and "back to the original data" | planned |
| Retirement (ph. 4) | ESLint rule + `src/**` test           | no runtime import of `apartments.data` / `@/test/fixtures`; the bundle no longer contains the rows | planned |
| E2E (ph. 3–5) | `e2e/app.spec.ts`                          | full app through the real API (memory source); same results, sorting and My List as today; axe | planned |
| Golden        | `domain/__tests__/golden.test.ts`          | unchanged: data coming through the database and API produces the same derived numbers as the legacy site | existing |

Commands: `npm run etl:test` (no server), `npm run etl:test:mysql` (includes MySQL, uses a
throwaway `<db>_test` database that is dropped afterwards), and `npx vitest run` (the whole suite;
the MySQL contract is skipped).

---

## 5. Decisions and open questions

**Decided (2026-11-28)**

- The site reads from MySQL. `apartments.data.ts` is retired, and its frozen copy is a test
  fixture only.
- MySQL is the only database now. Other databases come later through the adapter layer.
- No fallback to built-in data: when the API or database is down, the site shows an error with a
  retry button. If a fallback is wanted later, the API could serve a last-good JSON snapshot, but
  this is not planned.

**Open**

1. Should the ETL keep a history of prices across workbook revisions (for example
   `apartment_price_history` keyed by `source_sha256`) instead of a pure replace? This is easy to
   add as a second table without changing the replace semantics.
2. The inconsistencies in section 0.4: ask the developer which figures are authoritative.
3. Where will the site be hosted beyond this machine? The site now needs a Node process and a
   database, not just static files.
