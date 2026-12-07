# CLAUDE.md

Hebrew, right-to-left single-page app for choosing an apartment in the **Almogim Haifa** project
(lottery 2181, 406 apartments, 15 buildings). React 19 + TypeScript (strict), Vite 8, Zustand,
React Router, Radix UI, three.js (3D), SheetJS (xlsx). The apartment data lives in **MySQL**: the ETL
(`data/etls`) loads the contractor's workbook into it, and a small API (`server/`, Hono) serves
it to the SPA. The API also stores the user's apartment notes (its only write; see
[ADR 0009](docs/adr/0009-apartment-notes.md)). `apartments.data.ts` is retired (see [ADR 0008](docs/adr/0008-mysql-data-source.md)
and [plans/mysql-migration.md](plans/mysql-migration.md)). User-facing
docs are in [README.md](README.md); decisions are in [docs/adr](docs/adr); feature plans are in
[plans/](plans).

## Environment (this machine)

- Node is portable and **not on PATH**: prefix commands with
  `export PATH="/c/Users/pc/AppData/Local/nodejs-portable:$PATH";` (Git Bash), then use `npm` / `npx`.
- There is no Python. Write files with the editor tools instead of Python scripts.
- MySQL 8.4 runs as the Windows service `MySQL84` on `127.0.0.1:3306`. The ETL's (write) credentials
  are in `data/etls/.env`; the API's user `aa_api` (SELECT on everything, writes on
  `apartment_note` only) is in `server/.env`. Both files are
  git-ignored; never print or commit them.
- The user writes in Hebrew. Answer in the language they use, and keep code, comments and commits
  in English.

## Commands

| Task                                 | Command                                                       |
| ------------------------------------ | ------------------------------------------------------------- |
| Dev server (hot reload)              | `npm run serve` (API) + `npm run dev` → http://localhost:5173 |
| Build + serve the site (SPA + API)   | `npm run build && npm run serve` → http://localhost:8787      |
| Typecheck                            | `npm run typecheck`                                           |
| Lint / format                        | `npm run lint`, `npx prettier --check .`                      |
| Unit and component tests             | `npx vitest run` (or `npx vitest run path/to/file`)           |
| E2E (desktop + mobile Chromium, axe) | `npx playwright test` (own server on 4180, memory data)       |
| Bundle budget (after a build)        | `npm run size` (≤ 200 kB gzip initial JS)                     |
| Plan-model extraction from a PDF     | `npm run plans:model -- <planType>`                           |
| Build hand-measured plan models      | `npm run plans:measured [-- <planType>]`                      |
| Build plan models from 1:100 sheets  | `npm run plans:vector [-- <planType>]` (`--debug <type>`)     |
| Load the workbook into MySQL (ETL)   | `npm run etl [-- file.xlsx] [--dry-run] [--recreate]`         |
| Parking sheets → WebP + spot centres | `npm run parking:build [-- --force] [-- --debug]`             |
| Server-side tests (ETL, layer, API)  | `npm run etl:test` (`npm run etl:test:mysql` adds MySQL)      |

Before calling work done, run typecheck, lint, prettier, vitest and build, plus the relevant
Playwright specs. The full vitest run takes about 30 s (it is slower when the machine is loaded).
Mobile e2e can flake under parallel load; re-run the failures with `--workers=1` before treating
them as real.

## Architecture (ESLint enforces the layers)

```
app/        routing, layout, pages (ApartmentsPage, BuildingPlansPage)
features/   one folder per feature; other features import it only via its index.ts(x)
store/      Zustand: datasetStore, filtersStore, myListStore, uiStore; selectors.ts
domain/     pure TS, no React/DOM/three/xlsx and no imports from upper layers
data/       data/remote (loads the dataset from the read API), workbook import/export
            (data/workbook), floor-plan manifest, plan models (data/plan-models)
shared/     UI primitives (Button, ExportButton, ChipGroup…), small libs (download, storage)
i18n/he.ts  ALL Hebrew text; it imports nothing
```

Outside `src/` (plain Node ESM, JSDoc):

```
data/etls/   ETL: workbook → validate/normalize → data layer (npm run etl)
data/layer/  shared data layer: logical schema (model.mjs), adapters (mysql, memory), rawRows.mjs
server/      API + static site (Hono): /api/health, /api/dataset, /api/projects/:lottery/dataset,
             GET /api/notes, GET /api/preferred-views,
             PUT /api/projects/:lottery/apartments/:building/:unit/notes/:code
```

Data flow: Excel → `npm run etl` → MySQL → `server/` → `fetchDataset()` → `datasetStore`. The store
starts `idle`; `app/DataGate` loads on start and renders the routes only when `ready`, so components
always get a loaded `Dataset`. Then `notesStore` loads the apartment notes in the background
(`/api/notes`; never blocks the app); the `הערות` tab saves each click with an optimistic update. The API returns `{ meta, rows: RawRow[], source }` (the old
`apartments.data.ts` shape), validated by `domain/datasetPayload.ts`. Another database = one adapter
in `data/layer/adapters` passing the contract suite; nothing else changes.

Apartment notes: `USER_TABLES` in `data/layer/model.mjs` (`note_kind`, `apartment_note`) are user
data. `--recreate` never drops them, `apartment_note` has no FK to `apartment` (ETL reruns delete and
reinsert apartments), and schema changes to them must be additive migrations
(`USER_SCHEMA_VERSION`). The type-wide rules live in `data/layer/notes.mjs` and are mirrored in
`src/domain/notes.ts`; change both together. `apartment_note.is_read_only` (set by hand in
MySQL) locks a note: the API refuses (409) any change that would touch it, and the tab disables
those checkboxes. The ETL also writes one computed note, `view_type` ("סוג נוף",
`data/etls/core/viewType.mjs`; sea: A1 / A7 above floor 6 facing N / S / W; open: A1 / A7 above floor 6
facing E, B2 / C3 / B4 facing S, B10 / D13 facing W; else regular): read-only rows with the view type in `value`, replaced on every run
with the balcony CSV via `LoadSet.computedNotes`; the tab shows a locked note with a value as
"label: value" without checkboxes. `apartment_note.value` (optional text, set in MySQL) is shown under the note in the tab.

Balcony directions: the ETL merges `data/files/balcony_directions.csv` into
`apartment.balcony_direction` (N / E / S / W, null when unknown; `data/etls/core/balconies.mjs`).
The API sends it as an optional 16th `RawRow` element, so 15-element rows (the frozen fixture, an
uploaded workbook) still load with no direction. The site uses it in the filter (hidden when no
apartment has one), the sort (`balcony`, compass order), card tags, the insights facts and the
exports (a column only when known). `fixtures/balcony_directions.csv` is the frozen copy used by
tests and the e2e server; `fixtureDatasetWithBalconies` is the fixture with directions.

Air directions: the ETL merges `data/files/almogim_2181_air_directions_v.csv` (key building +
unit; כן/לא per direction + the count, which must match) into `apartment.air_east / air_west /
air_north / air_south` and `air_directions` (0–4; `data/etls/core/airDirections.mjs`; ETL schema
v3). The API sends only the count, as an optional 17th `RawRow` element (`Apartment.airDirections`);
the site sorts by it (`airDirections`), with no filter. The ETL also writes the computed read-only
note `air_directions` ("מספר כיווני אוויר", value = the count), type-wide where every apartment
of the plan type has the same count; the tab then says "זהה בכל הדירות מטיפוס …".
`fixtures/air_directions.csv` is the frozen copy used by tests and the e2e server.

Building height: every ETL run writes the computed read-only note `building_height` ("גובה בניין",
`data/etls/core/buildingHeight.mjs`): "בניין גבוה" in A1 / A7, "בניין נמוך" elsewhere. It also
writes the read-only, type-wide note `garden_apartment` ("דירת גן", `data/etls/core/gardenApartment.mjs`):
"כן" when the plan type's third character is G (the site's kind `G`), "לא" otherwise.

Above the ramp: the ETL reads `data/files/almogim_ramp.xlsx` (first sheet: שם בניין, מספר דירה,
קומה, קרובה לרמפה; key building + unit; `ETL_RAMP`, skipped when missing) into the read-only,
per-apartment note `above_ramp` ("מעל רמפה", value כן / לא; `data/etls/core/aboveRamp.mjs`).
`fixtures/almogim_ramp.xlsx` is the frozen copy used by tests and the e2e server.

Sold: the ETL reads `data/files/דירות_נמכרו.csv` (מספר בית, מספר דירה, נמכר כן / לא; `ETL_SOLD`,
skipped when missing) into the read-only note `sold` ("נמכר", `data/etls/core/sold.mjs`). Every run
resets all apartments to לא, then marks the file's sold ones כן; to update, replace the file and run
`npm run etl`. No fixture: tests use inline CSV. The filter always offers כן / לא
(`NOTE_FIXED_FILTER_OPTIONS`), and every preferred view filters נמכר = לא. Notes whose
values have numeric codes (`NOTE_VALUE_CODES` in `src/domain/notes.ts`: view type sea 2 / open 1 /
regular 0, building height low 1 / high 0, garden and above ramp yes 1 / no 0) sort by the code. The value texts live in
`he.notes.computedValues` and must match the ETL's.

Parking: the ETL reads `data/files/parking/parking_info.csv` (key building + unit; spots `46+47`;
level `-1` / `-2`, or one per spot: `(-2),(-1)`; `ETL_PARKING`; `data/etls/core/parking.mjs`) into
`apartment.parking_1 / parking_2 / parking_floor` (`"-1"` or `"-2,-1"`; schema v4). The API sends them
as optional 18th–20th `RawRow` elements (`Apartment.parkingSpots`, `domain/parking.ts`). The sheet
tab `חניות` (`features/parking`) lists the count (workbook `parking`), the spots and the level, and
its button lazily shows the plot's parking level (`ParkingMap`, pan / zoom via the floor-plans
`usePanZoom`) with the spots marked. The sheets are `data/files/parking/מגרש-<plot>-…-קומת-<1|2>.pdf`
(קומת-1 = level -1); `npm run parking:build` renders them to `resources/parking_rendered/<plot>_<level>.webp`
and writes the spot centres to `src/data/parking/sheets.generated.json`. The spot numbers are
outline-font strokes, not text: `scripts/parking/parse.mjs` joins touching strokes into glyphs,
`glyphs.mjs` matches them against the hand-labelled `glyph-templates.json` (digit + reading
direction up / down / cw / ccw; 6 vs 9 upside down is settled by the neighbours), and
`overrides.json` places the few numbers it cannot read (page pt, checked on the `--debug` images in
`node_modules/.cache/parking-debug/`). The build fails when a spot assigned in the CSV is not found;
`src/data/parking/__tests__` checks the same against `fixtures/parking_info.csv` (frozen copy).

Rules that bite:

- No `!` non-null assertions outside tests. Use `?.` / `??`, regex named groups, or guards.
- `domain/` may not import `@/store|features|app|shared|data` or react/three/xlsx.
- Features import other features only through their index: `@/features/x`, not `@/features/x/y`.
- three.js and SheetJS are **lazy-loaded** (`features/viewer3d` chunk, `data/workbook/xlsx.ts`
  `loadXlsx`). Do not import them statically from the initial bundle.
- Every Hebrew string goes in `src/i18n/he.ts`.

## Key modules

- **Filters and sort:** `domain/filters.ts` (`Filters`, `matches`, `applyFilters`),
  `domain/sort.ts` (multi-level `SortSpec`, `SORT_PRESETS`, nulls always last),
  `domain/search.ts` (apartment-type search), `store/filtersStore.ts`.
  `useFilteredApartments()` in `store/selectors.ts` gives the matching apartments in display order.
  The site map's building click sets `filters.buildings`.
- **Preferred views:** the "תצוגת דירות מועדפות" dropdown is configured in
  `config/preferred-views.json` (`views`: `{ id, label, filters }`, in menu order; `filters` holds
  only what the view sets, the rest is the default; its `_help` lists the keys). The API serves the
  file as-is at `GET /api/preferred-views`, re-reading it on every request (`API_PREFERRED_VIEWS`
  overrides the path), so an edit shows on the next page load. `domain/preferredViews.ts`
  (`parsePreferredViews`, Zod, strict keys) builds the views and leaves out invalid ones (warned in
  the console); `preferredViewsStore` loads them in the background after the dataset;
  `filtersStore.applyPreferred(id)` replaces every filter, the sort, the number inputs and the type
  search. The dropdown shows the view while the filters are still that exact object
  (`preferredViewOf`), is hidden with no views and disabled when the file did not load. Labels are
  user data in the JSON, not in `he.ts`. Tests and e2e use the frozen copy
  `fixtures/preferred-views.json` (the four rank views), and a test checks the live file parses.
- **Notes in filters, sort and results:** `filters.notes` (code → accepted values: the note text,
  or `NOTE_YES` / `NOTE_NO`) and the sort fields `note:<code>` (`NOTE_SORT_ALIASES` maps a note to a
  built-in field, e.g. `air_directions` → `airDirections`). `applyFilters` / `sortApartments` take
  the notes snapshot. Cards show the notes as tags; the results can also be a table
  (`uiStore.resultsView`, kept in localStorage) whose columns are configured in
  `features/apartment-list/tableColumns.tsx` (`TABLE_COLUMNS`, `TABLE_HIDDEN_NOTES`).
- **Excel export:**
  - `data/workbook/exportTable.ts`: the generic table → xlsx (RTL, widths, formats, autofilter),
    with a CSV fallback.
  - `exportColumns.ts`: the shared apartment columns.
  - `exportMyList.ts`: the My List file (its output must stay byte-identical to the legacy one).
  - `exportApartments.ts`: the results file with a "סינון" summary sheet.
  - The button is `shared/ui/ExportButton.tsx`.
- **3D viewer** (`features/viewer3d`, lazy):
  - `createApartmentScene.ts`: renderer, cameras, dollhouse / top / walk views.
  - `planModelScene.ts`: builds meshes from a `PlanModel`.
  - `apartmentModel.ts`: the schematic fallback when a plan type has no model.
  - Plan models are JSON in `src/data/plan-models/<planType>.json`, registered in
    `src/data/plan-models/index.ts`, and validated by the Zod schema in `domain/planModel.ts`.
  - Coordinates are in cm: +x is sheet right, +y is sheet down; walls and rooms are unions of
    `[x, y, w, h]` rectangles.
  - The tab UI is `features/apartment-detail/SchematicTab.tsx`.
- **Floor-plan sheets:** `resources/plans_rendered/<building>/*.webp` (rendered PDFs),
  `src/data/floor-plans/manifest.ts`. The source PDFs are in `resources/building_plans/`. Only
  `T-T5C` has a 1:50 unit sheet (D15); the others are 1:100 floor sheets. A sheet-map page may
  name its own `file` (another PDF) and then its own `id`: D15's 1:50 sheet is `D15-u1` beside the
  building set `D15-p1…p5` (`-D15-סופי.pdf`). Render with `npm run plans:build`.
- **Plan models:** every plan type of the dataset has one (a test enforces it).
  - `T-T5C` is hand-measured from its 1:50 sheet: `scripts/plans/measured/T-T5C.json` →
    `npm run plans:measured` (rooms carry the sheet's `dims` labels, ±3 cm).
  - All other types are traced from the 1:100 building sheets: `scripts/plans/vector-specs.json`
    → `npm run plans:vector` (`scripts/plans/extract-vector.mjs` + `scripts/plans/vector/`).
    The sheets have no layers and no text; walls are the black 1.8 / 1.44 pt strokes, traced at
    1 cm/px. A spec gives the sheet, one seed per room `[x, y, type, name]` in sheet pt, split
    lines between open-plan spaces, outdoor seeds (with an optional clip box and `'fill'` mode),
    and optional `entrance` / `cut` for doors drawn inside a wall line.
  - Workflow for a type: `npm run plans:vector -- --debug <type> [building page]` writes a
    region map with a pt grid and a table of regions (area, centre, box) to
    `node_modules/.cache/plans-debug/`; write the seeds; build; check `<type>-model.png` there.
    Identical layouts on other sheets are the same seeds shifted (or flipped).
  - Per-building models: D15 is drawn as a mirror of D13, so its types have their own models,
    `<type>@D15.json` (specs `<type>@D15` with `planType`, traced from the D15 sheets with the
    D13 seeds mirrored: x′ = S − x, y′ = y + dy). `loadPlanModel(type, building)` prefers them
    (`planModelKey`). The D15 PDF has CAD layers and another plot style on its floor-1 and ground
    sheets; `vector/parse.mjs` classifies `00-walls` / `00-windoors` paths by layer there.
  - Room sizes are calibrated: `T-T5C@D13` (a fixture, not shipped) traces the 1:50 plan on its
    1:100 sheet, and `models.test.ts` checks it against the 1:50 labels (±5 cm).
  - Furniture is placed automatically (`scripts/plans/vector/furnish.mjs`), for illustration.
  - A mamad is not always labelled as one: look for the thick concrete walls.

## graphify (code knowledge graph)

`graphify-out/` holds a [graphify](https://pypi.org/project/graphifyy/) graph of the code:
`graph.json` (≈1.1k symbols/files, ≈3.1k import/call/contains edges, grouped into communities),
`GRAPH_REPORT.md` (communities, god nodes, surprising links, suggested questions) and `graph.html`
(open in a browser). It is AST-only (`--code-only`): no LLM, no API key, nothing leaves the machine.
`.graphifyignore` keeps out `resources/`, `legacy/`, `fixtures/`, `public/` and generated data.
graphify is not installed globally; `npm run graph -- <cmd>` runs it via `uvx` (Python 3.12, pinned
version; Python 3.15 has no tree-sitter wheels).

Use it before grepping:

- For "where / how / what depends on" questions, first run
  `npm run graph -- query "<question>"` (add `--budget 1500` for more nodes), or
  `npm run graph -- explain "<symbol>"`, `npm run graph -- path "<A>" "<B>"`,
  `npm run graph -- affected "<symbol>"` (reverse dependencies, i.e. the blast radius of a change).
  These return a small scoped subgraph with file paths and line numbers; then open just those files.
- Read `graphify-out/GRAPH_REPORT.md` only for a broad architecture overview.
- The graph can be stale: it records the commit it was built from (see "Graph Freshness" in the
  report). After changing code, run `npm run graph:update` (incremental, seconds, no API cost) and
  include the updated `graphify-out/` files in the same commit.
- Full rebuild (e.g. after editing `.graphifyignore`):
  `npm run graph -- extract . --code-only --force && npm run graph -- cluster-only .`.
  Community names come from `graphify-out/.graphify_labels.json` (hand-written; communities
  that changed since are named after their hub file).

## Testing conventions

- Tests sit next to the code in `__tests__/`. Factories are in `src/test/factories.ts` (`row`,
  `dataset`); `src/test/renderApp.tsx` renders the whole app with a memory router, with the
  fixture as the loaded database data.
- **Fixtures (frozen, never regenerated):** `src/test/fixtures/apartments.fixture.ts` (the 406 rows
  the site used to ship) and `fixtures/Almogim_Prices_rev1.xlsx` (the workbook they came from).
  `src/test/fixtures/dataset.ts` has `fixtureDataset`, `fixturePayload` and `stubApi()` (fakes the
  read API's fetch). App code may never import `@/test/*` (`app/__tests__/dataSource.test.ts`).
  Editing the live workbook in `data/files` never breaks tests.
- MySQL tests run only with `ETL_TEST_MYSQL=1` (`npm run etl:test:mysql`); they use throwaway
  `<db>_test` databases. The API tests run on the real database as `aa_api`; they write only a
  probe note for a lottery that does not exist, and remove it.
- `renderApp()` starts the notes store as loaded with no notes; `stubApi()` answers `/api/notes`
  too. Run Prettier from the repo root: from `src/` it misses `.prettierignore` and reformats the
  frozen fixture.
- **Golden master:** `fixtures/legacy-derived.json` holds the legacy site's derived numbers and
  sort orders. `domain/__tests__/golden.test.ts` must keep passing, so do not change preset sort
  semantics.
- In jsdom an `<input list>` has the role `combobox`, and `Blob.text()` drops a UTF-8 BOM.
- E2E specs are in `e2e/app.spec.ts`. The Playwright webServer builds and runs `server/` on port
  4180 with `API_SOURCE=memory` (the frozen workbook loaded through the ETL), so it needs no MySQL.

## Git

- The working branch is `react_migration`; `main` is the PR base. Commit only when asked.
