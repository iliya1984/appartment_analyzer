# Almogim Haifa apartment picker (lottery 2181)

A Hebrew, right-to-left web app for choosing an apartment in the Almogim Haifa project: a clickable
site map, filters, price comparison with similar apartments, a schematic 3D view with a sun
simulation, your own notes per apartment (stored in the database), and a personal priority list
with Excel export.

Built with React 19, TypeScript (strict), Vite, Zustand, React Router and Radix UI. The apartment
data lives in a **MySQL** database: an ETL loads the contractor's price workbook into it, and a
small read API (Node, Hono) serves it to the site.

```
data/files/*.xlsx ──npm run etl──▶ MySQL ──server/ (/api/dataset)──▶ the site
                                   ▲                                  │
                                   └──── /api/…/notes (PUT) ◀─────────┘  apartment notes
```

## Getting started

Requires Node.js 24+ (see `.nvmrc`) and MySQL 8.x.

```sh
npm install
cp data/etls/.env.example data/etls/.env   # MySQL user that may create the database (ETL)
cp server/.env.example server/.env         # read-only MySQL user (API)
npm run etl                                # create the database and load the workbook
npm run build && npm run serve             # site + API on http://localhost:8787
```

For development, run `npm run serve` (the API) and `npm run dev` (http://localhost:5173, proxies
`/api` to the API) side by side.

| Script                            | What it does                                                         |
| --------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                     | Dev server with hot reload (needs `npm run serve` for the data)      |
| `npm run build`                   | Typecheck + production build into `dist/`                            |
| `npm run serve`                   | The site (`dist/`) and the read API on http://localhost:8787         |
| `npm run etl -- [file.xlsx]`      | Load the workbook into MySQL (`--dry-run`, `--recreate`)             |
| `npm run etl:test`                | ETL, data layer and API tests (`etl:test:mysql` adds the MySQL ones) |
| `npm run typecheck`               | TypeScript project check                                             |
| `npm run lint` / `lint:fix`       | ESLint (type-aware, accessibility, layer rules)                      |
| `npm run format` / `format:check` | Prettier                                                             |
| `npm test` / `test:watch`         | Unit and component tests (Vitest, React Testing Library)             |
| `npm run test:coverage`           | Tests with coverage thresholds (85 % overall, 90 % for `domain/`)    |
| `npm run e2e`                     | Playwright end-to-end and axe tests (desktop and mobile Chromium)    |
| `npm run size`                    | Initial-JS budget check (≤ 200 kB gzip), after a build               |
| `npm run fixtures:legacy`         | Regenerate the golden-master fixture from `legacy/`                  |

First-time Playwright setup: `npx playwright install chromium`.

## Architecture

Dependencies point downward only. ESLint's `no-restricted-imports` rule enforces this.

```
app/        routing, layout, providers, page composition
features/   one folder per feature; other features import only via its index.ts
store/      Zustand stores (dataset, filters, my list, ui) + selectors
domain/     pure TypeScript: types, dataset building, peer comparison, filters, sort,
            insights rules, solar math, schematic layout, formatting — no React, no DOM
data/       loading the dataset from the API (data/remote), workbook import/export adapters
shared/     UI primitives, small libs; i18n/he.ts holds all Hebrew text
```

Outside `src/`: `data/etls` (the ETL), `data/layer` (the database-neutral schema and the
adapters: MySQL, in-memory) and `server/` (the read API). Moving to another database means adding
one adapter to `data/layer/adapters` that passes the shared contract tests; see
[`data/etls/README.md`](data/etls/README.md).

- **The URL holds the navigation state.** The views are `/`, `/my-list` and `/data`. Adding
  `?apt=A1-3&tab=insights|plans|building|schematic|notes` to any of them opens the apartment sheet,
  so links can be shared and Back closes the sheet.
- **Apartment notes** (the sheet's **הערות** tab) are yes/no checkboxes such as "פיר אשפה צמוד
  לדירה", each with "נכון לכל הדירות מטיפוס זה" to apply it to every apartment of
  the plan type. Every click is saved to MySQL (`apartment_note`) through the API; ETL reruns keep
  the notes. Both Excel exports get one כן/לא column per note. To add a note, add it to
  `data/layer/noteKinds.mjs` and run `npm run etl`. "סוג נוף" (נוף פתוח / נוף לים / נוף רגיל) is
  computed by the ETL from the building, floor and balcony direction, stored as a read-only note
  with the view type as its value, shown as "סוג נוף: …" and exported as that text
  ([data/etls/README.md](data/etls/README.md)). "מספר כיווני אוויר" is loaded the same way from
  the air directions CSV, marked for the whole plan type when all its apartments share the count;
  the list can also be sorted by it. See
  [ADR 0009](docs/adr/0009-apartment-notes.md) and [the plan](plans/apartment-notes.md).
- **The personal list is stored in `localStorage`** under the legacy key `almogim2181.v2`, in the
  legacy shape `{prio:[{id,note}], az:{id:deg}}`, so lists saved by the old site still load.
  Storage goes through a `MyListRepository` interface (`src/store/persistence`), so a server can
  be added later.
- **three.js and SheetJS are lazy-loaded:** they download only when the 3D tab opens or a workbook
  is imported or exported.
- **Insights** are small rule functions in `src/domain/insights.ts`. To add an insight, add a rule
  to `INSIGHT_RULES`.

Decisions are recorded in [`docs/adr`](docs/adr). The migration plans are in
[`plans/react-typescript-migration.md`](plans/react-typescript-migration.md) and
[`plans/mysql-migration.md`](plans/mysql-migration.md).

## Updating the data

1. Edit `data/files/Almogim_Prices_rev1.xlsx` (or pass another file).
   Balcony directions are in `data/files/balcony_directions.csv` (building, unit, direction);
   the same run merges them into the apartments. So are the air directions,
   `data/files/almogim_2181_air_directions_v.csv` (east / west / north / south and their count).
2. `npm run etl`. The run validates the whole file first and lists every problem with its row;
   nothing is written unless the file is valid. A valid run replaces the project's data in one
   transaction (`npm run etl -- --dry-run` only validates).
3. Reload the site. It shows the new data; nothing needs rebuilding.

Users can also load an updated workbook at runtime from the **נתונים** tab. It is kept in memory
only, for that session; "back to the database data" reloads from MySQL. An uploaded
workbook has no balcony directions, so the direction filter is hidden until you go back.

## Testing strategy

- **Golden master:** `scripts/generate-legacy-fixtures.mjs` runs the legacy site's own JavaScript
  and saves its output to `fixtures/legacy-derived.json`. Tests check that the new code reproduces
  every derived number, insight sentence, filter and sort result, layout and export row exactly.
- **Unit and component tests** cover every module and feature (`src/**/__tests__`). They use a
  frozen copy of the data (`src/test/fixtures`, `fixtures/Almogim_Prices_rev1.xlsx`).
- **Server-side tests** cover the ETL, the adapter contract (memory always, MySQL with
  `npm run etl:test:mysql`) and the API (`server/__tests__`).
- **End-to-end tests** (`e2e/`) cover:
  - navigation and filters
  - closing the sheet with Esc, Back or an outside click
  - opening and closing the 3D view 20 times without WebGL leaks
  - persistence across reloads, and pickup of a list saved by the legacy site
  - xlsx export and workbook upload
  - axe accessibility scans, the 360 px layout, and no requests to external hosts

## Hosting

The site needs a Node process (`npm run serve`) and a MySQL database: a static host alone is no
longer enough. `server/` serves `dist/` with the SPA fallback to `index.html` and the API under
`/api`. Settings (port, database, read-only user) are in `server/.env`
(see [`server/.env.example`](server/.env.example)).

## Legacy site

The original single-file site is kept in [`legacy/`](legacy) for side-by-side comparison until
sign-off. Open `legacy/index.html`; it needs internet access for its CDN libraries.

## Known gaps (unchanged from the original)

- 81 free-market apartments have no price in the workbook.
- There is no orientation or position-in-floor data, so the 3D layout is schematic and the
  orientation is chosen manually per apartment.
