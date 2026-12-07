# ETL: price workbook → database

Loads `data/files/Almogim_Prices_rev1.xlsx` (sheets `דירות` and `סיכום`) into a database.
The default target is the local MySQL server, which the site reads through the API in
[`server/`](../../server). Design: [plans/mysql-migration.md](../../plans/mysql-migration.md).

## Run

```bash
cp data/etls/.env.example data/etls/.env   # once; fill in MYSQL_PASSWORD
npm run etl                                 # load the default workbook
npm run etl -- path/to/other.xlsx           # load another workbook
npm run etl -- --dry-run                    # validate and report only
npm run etl -- --recreate                   # drop and rebuild the ETL tables (not the notes), then load
```

- The database (`MYSQL_DATABASE`, default `appartment_analyzer`) and its tables are created if
  they do not exist.
- **Edit the Excel file and run again**: every run fully replaces the workbook's project
  (lottery). Rows you delete in Excel disappear from the tables too.
- An invalid workbook is rejected with every error and its spreadsheet row, and nothing is written.
  A failed load is rolled back, so the previous data stays in place.
- Columns are matched by header text, so you can reorder columns or add extra ones (extra columns
  are reported and ignored).
- **Balcony directions** come from a second file, `data/files/balcony_directions.csv`
  (`שם בניין,מספר דירה,כיוון מרפסת`, one row per apartment; צפון / מזרח / דרום / מערב). Each run
  validates it together with the workbook and stores `apartment.balcony_direction` as N / E / S / W
  (null when the CSV has no row for the apartment; missing and unmatched rows are reported as
  warnings). Set `ETL_BALCONIES` to use another file, or to an empty value to skip it.
- **Air directions** come from a third file, `data/files/almogim_2181_air_directions_v.csv`
  (`בניין,קומה,מס' דירה,טיפוס דירה,כיוון אוויר מזרח,כיוון אוויר מערב,כיוון אוויר צפון,כיוון אוויר דרום,מספר כיווני אוויר`;
  כן / לא per direction, the count 0–4). The key is building + unit; the count must equal the
  number of כן. Each run stores `apartment.air_east / air_west / air_north / air_south`
  (boolean) and `apartment.air_directions` (the count), null when the CSV has no row. Missing
  and unmatched rows, and rows whose floor or plan type differ from the workbook, are warnings.
  Set `ETL_AIR_DIRECTIONS` to use another file, or to an empty value to skip it.
- **Parking spots** come from `data/files/parking/parking_info.csv`
  (`מספר/שם מבנה,מספר מגרש בתב"ע,מספר דירה,מספר חניות,חניות,קומת חניות`; key building + unit;
  spots joined by `+`, e.g. `46+47`; the level `-1` / `-2`, `1-` is read as -1, and two spots on
  different levels give one level per spot: `(-2),(-1)`, `-1 / -2`, `(-2) + (-1)`). Each run
  stores `apartment.parking_1`, `parking_2` (the spot numbers) and `parking_floor` (`-1`, or
  `-2,-1` per spot), null when the CSV has no row (`core/parking.mjs`). Warnings: spots joined by
  `-` (`115-120` is read as 115 and 120), a plot or spot count that differs from the workbook,
  missing / unmatched rows, and a spot given to two apartments. Set `ETL_PARKING` to use another
  file, or to an empty value to skip it. The site marks the spots on the parking sheets rendered
  by `npm run parking:build` (see `scripts/parking/build.mjs`).
- Every run that reaches the database is logged in `etl_run`.
- The site picks up the new data on the next page load (the API revalidates with an ETag).
- **The user's apartment notes are never touched by the ETL**, not even by `--recreate`: they are
  user data that the workbook cannot restore (see [ADR 0009](../../docs/adr/0009-apartment-notes.md)).
  Each run creates the notes tables if missing and updates the note catalogue from
  `data/layer/noteKinds.mjs`.
- **Computed note "סוג נוף" (`view_type`).** When the balcony CSV is loaded, each run computes the
  view type of every apartment (`core/viewType.mjs`) and replaces all the project's `view_type`
  rows in `apartment_note`, in the same transaction as the apartments: one read-only row per
  apartment (`is_read_only = 1`) with the view type in `value`:
  - **נוף לים**: A1 / A7 above floor 6 with a north, south or west balcony;
  - **נוף פתוח**: A1 / A7 above floor 6 with an east balcony, B2 / C3 / B4 with a south balcony,
    or B10 / D13 with a west balcony;
  - **נוף רגיל**: every other apartment.

  An apartment whose missing balcony direction decides its view type gets no row (a warning). A
  run without the CSV leaves the stored rows as they are.

- **Computed note "מספר כיווני אוויר" (`air_directions`).** When the air directions CSV is
  loaded, each run replaces all the project's `air_directions` rows (`core/airDirections.mjs`):
  one read-only row per apartment with the count in `value`. When every apartment of a plan type
  has the same count, that type's rows are written with `applies_to_plan_type = 1` (the site
  shows "זהה בכל הדירות מטיפוס …"); otherwise `0`. A run without the CSV leaves the rows as they
  are.

## Layout

| Path                             | Role                                                                    |
| -------------------------------- | ----------------------------------------------------------------------- |
| `data/etls/run.mjs`              | CLI                                                                     |
| `data/etls/config.mjs`           | settings from the environment / `.env`                                  |
| `data/etls/core/extract.mjs`     | .xlsx → arrays of cells (SheetJS)                                       |
| `data/etls/core/transform.mjs`   | validation + normalization → database-neutral `LoadSet`                 |
| `data/etls/core/pipeline.mjs`    | extract → transform → load, with the run log                            |
| `data/layer/model.mjs`           | logical schema: tables, columns, logical types, keys (`SCHEMA_VERSION`) |
| `data/layer/notes.mjs`           | apartment notes rules: type-wide changes, read-time repair, validation  |
| `data/layer/noteKinds.mjs`       | the note catalogue (code, Hebrew label, order), seeded into `note_kind` |
| `data/layer/rawRows.mjs`         | database records → the site's `{ meta, rows: RawRow[] }`                |
| `data/layer/adapters/index.mjs`  | `TargetAdapter` interface + registry (shared by the ETL and the API)    |
| `data/layer/adapters/mysql/`     | the only MySQL-specific code (DDL from the model, SQL, views)           |
| `data/layer/adapters/memory.mjs` | reference adapter (tests, e2e)                                          |
| `server/`                        | the read API and the built site (reads through the same adapters)       |

## Tables

`project` (one row per lottery, summary sheet), `building`, `apartment`, `etl_run` (audit),
`schema_info`. Views in MySQL: `v_apartment` (adds id, kind, rooms bucket, price per m²) and
`v_building_check` (summary sheet figures next to the computed ones).

User tables (written by the site through the API, kept by `--recreate`): `note_kind` (the note
catalogue) and `apartment_note` (one row per apartment and checked note; key lottery, building,
unit, note; `applies_to_plan_type` for type-wide answers). It has no foreign key to `apartment`,
so ETL reruns keep the notes. The view `v_apartment_note` shows each note with its label.

## MySQL users

The ETL uses the admin user from `data/etls/.env`. The API (`server/.env`) uses `aa_api`, which
reads everything and writes only the notes:

```sql
CREATE USER 'aa_api'@'localhost' IDENTIFIED BY '…';
GRANT SELECT ON appartment_analyzer.* TO 'aa_api'@'localhost';
GRANT INSERT, UPDATE, DELETE ON appartment_analyzer.apartment_note TO 'aa_api'@'localhost';
```

Run `npm run etl` once before the grant, so that `apartment_note` exists. The read-only user
`aa_reader` (`GRANT SELECT` only) can stay for other tools.

## Another database

Add `data/layer/adapters/<name>/index.mjs` implementing `TargetAdapter` (including the read-only
`open()`), map the logical types of `data/layer/model.mjs`, register it in
`data/layer/adapters/index.mjs`, add its settings to `data/etls/config.mjs` and `server/config.mjs`,
and run the contract suite (`data/layer/__tests__/adapterContract.mjs`) against it. Then set
`ETL_TARGET` and `API_SOURCE` to it. The ETL core, the API routes and the site do not change.

## Tests

```bash
npm run etl:test         # ETL, data layer and API tests (no MySQL needed)
npm run etl:test:mysql   # adds the MySQL contract (throwaway "<db>_test" databases) and the API
                         # on the real database as aa_api (it may write only apartment_note)
```
