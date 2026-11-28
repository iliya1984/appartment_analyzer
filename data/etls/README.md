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
npm run etl -- --recreate                   # drop and rebuild the ETL tables, then load
```

- The database (`MYSQL_DATABASE`, default `appartment_analyzer`) and its tables are created if
  they do not exist.
- **Edit the Excel file and run again**: every run fully replaces the workbook's project
  (lottery). Rows you delete in Excel disappear from the tables too.
- An invalid workbook is rejected with every error and its spreadsheet row, and nothing is written.
  A failed load is rolled back, so the previous data stays in place.
- Columns are matched by header text, so you can reorder columns or add extra ones (extra columns
  are reported and ignored).
- Every run that reaches the database is logged in `etl_run`.
- The site picks up the new data on the next page load (the API revalidates with an ETag).

## Layout

| Path                             | Role                                                                    |
| -------------------------------- | ----------------------------------------------------------------------- |
| `data/etls/run.mjs`              | CLI                                                                     |
| `data/etls/config.mjs`           | settings from the environment / `.env`                                  |
| `data/etls/core/extract.mjs`     | .xlsx → arrays of cells (SheetJS)                                       |
| `data/etls/core/transform.mjs`   | validation + normalization → database-neutral `LoadSet`                 |
| `data/etls/core/pipeline.mjs`    | extract → transform → load, with the run log                            |
| `data/layer/model.mjs`           | logical schema: tables, columns, logical types, keys (`SCHEMA_VERSION`) |
| `data/layer/rawRows.mjs`         | database records → the site's `{ meta, rows: RawRow[] }`                |
| `data/layer/adapters/index.mjs`  | `TargetAdapter` interface + registry (shared by the ETL and the API)    |
| `data/layer/adapters/mysql/`     | the only MySQL-specific code (DDL from the model, SQL, views)           |
| `data/layer/adapters/memory.mjs` | reference adapter (tests, e2e)                                          |
| `server/`                        | the read API and the built site (reads through the same adapters)       |

## Tables

`project` (one row per lottery, summary sheet), `building`, `apartment`, `etl_run` (audit),
`schema_info`. Views in MySQL: `v_apartment` (adds id, kind, rooms bucket, price per m²) and
`v_building_check` (summary sheet figures next to the computed ones).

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
                         # on the real database as the read-only user (reads only)
```
