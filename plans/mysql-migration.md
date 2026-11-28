# Plan: Move the apartment data from the generated TS module to a MySQL database

Status: **phase 1 implemented** (ETL + tests; see "Implementation status") · Date: 2026-11-28 · Scope:

1. An **ETL** that loads the contractor's price workbook (`data/files/Almogim_Prices_rev1.xlsx`) into
   MySQL, creating the database and tables if they do not exist.
2. **Rerunnable**: edit the Excel file, run the ETL again, and the tables are repopulated.
3. A **modular data layer**: moving to another database later means writing one adapter.
4. The **backend and frontend steps** needed for the site to read from the database, with tests.

---

## Implementation status (2026-11-28)

**Built** (phase 1)

- `data/etls/`: extract (`core/extract.mjs`), transform (`core/transform.mjs`), logical schema
  (`core/model.mjs`), pipeline (`core/pipeline.mjs`), CLI (`run.mjs`), adapters (`adapters/mysql/`,
  `adapters/memory.mjs`), config (`config.mjs`, `.env.example`; `.env` is git-ignored).
- npm scripts: `etl`, `etl:test`, `etl:test:mysql`. Dev dependency: `mysql2`.
- vitest is split into two projects: `app` (jsdom, `src/**`) and `etl` (node, `data/etls/**`).
- The local server (MySQL 8.4, service `MySQL84`, `127.0.0.1:3306`) holds database
  `appartment_analyzer`, loaded from the workbook: 1 project, 15 buildings, 406 apartments.
- Tests: 49 in `data/etls/__tests__/`, plus the adapter contract run on MySQL (8 cases).

**Not started**: phases 2–5 (read API, frontend data source, export from the DB, operations).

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
| R4 | Moving to another database is as simple as possible                           | logical schema + adapter interface + contract tests (2.4)                                 |
| R5 | No partial or silently wrong loads                                             | validate everything first; atomic load; run log                                           |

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

The read side (phase 2) follows the same pattern, so the API also changes only in its adapter.

---

## 3. Remaining phases

### Phase 2: Read API (backend), needed only if the site should read live from the database

The site is a static SPA; a browser cannot talk to MySQL directly. If the database should be the
source for the site (not only for analysis in Workbench), add a small read-only HTTP service.

- `server/` (Node 24, **Hono** or Fastify, TypeScript, built separately from the SPA; it is not
  part of the 200 kB bundle).
- **Repository interface** `ApartmentRepository { getDataset(lotteryNo), listProjects(), health() }`
  with a MySQL implementation that reuses the ETL adapter's `readProject()` (move the adapters and
  `core/model.mjs` to a shared `packages/data-layer/` once two consumers exist).
- Endpoints:
  - `GET /api/health`: the database ping and the latest `etl_run`.
  - `GET /api/projects`: the lottery list.
  - `GET /api/projects/:lottery/dataset` returns `{ meta: ProjectMeta, rows: RawRow[] }`. That is
    **the same shape as `apartments.data.ts`**, so `buildDataset()` and the whole frontend stay
    unchanged. Add an `ETag` from `source_sha256` and `Cache-Control`.
- Zod response schemas shared with the frontend (`rawRowSchema` already exists in
  `parseWorkbook.ts`).
- A **read-only MySQL user** `aa_reader` (`GRANT SELECT ON appartment_analyzer.*`). The ETL keeps
  the write user.
- CORS for the dev origin; Vite `server.proxy` `/api → http://localhost:8787` in development.

### Phase 3: Frontend data source

- Extend `DataSource` in `store/datasetStore.ts` with `{ kind: 'api'; loadedAt: string }`.
- `data/remote/loadDataset.ts`: fetch `/api/projects/2181/dataset`, validate it with Zod, then
  `buildDataset(rows, meta)`.
- `VITE_DATA_SOURCE=api|built-in` (default `built-in`). The GitHub Pages build stays static, with
  no backend.
- On API failure or timeout, keep the built-in dataset and show a notice. All Hebrew text goes in
  `i18n/he.ts`.
- The built-in module remains the offline fallback and the e2e fixture.

### Phase 4: Replace the Python export

`npm run data:export` needs Python, which this machine does not have. Replace it with
`data/etls/export-ts.mjs`, which reuses `extract` + `transform` and writes `apartments.data.ts`
(or reads from the database through `readProject()`). Then one validated path feeds both the
site and the database. Fix the stale `META.file` name at the same time.

### Phase 5: Operations

- Backups: `mysqldump appartment_analyzer > backup.sql` before `--recreate`. The workbook itself
  is the real backup.
- Optional: `--if-changed`, which skips the load when `source_sha256` equals the last successful
  run's.
- Optional: a watch mode (`node --watch`-style file watcher) that reruns the ETL when the Excel
  file is saved.
- CI: run `etl:test` (no server). Run the MySQL contract in a job with a `mysql:8.4` service
  container.

---

## 4. Testing

| Layer         | File                                       | What it proves                                                                  | Status |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------- | ------ |
| Transform     | `data/etls/__tests__/transform.test.mjs`   | real workbook → 406/15/325/81, project facts, **row-for-row parity with `RAW`** | built  |
|               |                                            | tolerant to reordered/extra columns, blank rows, punctuation variants, text numbers | built  |
|               |                                            | every error type with its spreadsheet row; warnings for mismatches              | built  |
| Pipeline      | `pipeline.test.mjs` (memory target)        | load + run log; **edit Excel → rerun → repopulated**; invalid file leaves data intact; failed load logged; dry run writes nothing | built  |
| Adapters      | `adapters.test.mjs` + `adapterContract.mjs` | contract on memory (always) and MySQL (`etl:test:mysql`); schema and FK sanity; DDL type mapping; identifier injection guard | built  |
| API (ph. 2)   | `server/**/__tests__`                      | repository against a memory adapter; endpoint shape = `RawRow[]`; 404 for an unknown lottery; ETag; read-only user cannot write | planned |
| Frontend (ph. 3) | `store/__tests__`, `e2e/app.spec.ts`    | `api` source loads; fallback to built-in on error; the same golden numbers from either source | planned |
| Golden        | `domain/__tests__/golden.test.ts`          | unchanged: the database path must produce the same derived numbers              | existing |

Commands: `npm run etl:test` (no server), `npm run etl:test:mysql` (includes MySQL, uses a
throwaway `<db>_test` database that is dropped afterwards), and `npx vitest run` (the whole suite;
the MySQL contract is skipped).

---

## 5. Open questions

1. Should the site read from the database at all (phases 2–3), or is the database for analysis
   in Workbench only? Phase 1 is useful on its own either way.
2. Should the ETL keep a history of prices across workbook revisions (for example
   `apartment_price_history` keyed by `source_sha256`) instead of a pure replace? This is easy to
   add as a second table without changing the replace semantics.
3. The inconsistencies in section 0.4: ask the developer which figures are authoritative.
