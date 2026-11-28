# ETL: price workbook → database

Loads `data/files/Almogim_Prices_rev1.xlsx` (sheets `דירות` and `סיכום`) into a database.
The default target is the local MySQL server. Design and roadmap:
[plans/mysql-migration.md](../../plans/mysql-migration.md).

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

## Layout

| Path                  | Role                                                                    |
| --------------------- | ----------------------------------------------------------------------- |
| `run.mjs`             | CLI                                                                     |
| `config.mjs`          | settings from the environment / `.env`                                  |
| `core/extract.mjs`    | .xlsx → arrays of cells (SheetJS)                                       |
| `core/transform.mjs`  | validation + normalization → database-neutral `LoadSet`                 |
| `core/model.mjs`      | logical schema: tables, columns, logical types, keys (`SCHEMA_VERSION`) |
| `core/pipeline.mjs`   | extract → transform → load, with the run log                            |
| `adapters/index.mjs`  | `TargetAdapter` interface + registry                                    |
| `adapters/mysql/`     | the only MySQL-specific code (DDL from the model, SQL, views)           |
| `adapters/memory.mjs` | reference adapter for tests                                             |
| `__tests__/`          | unit, pipeline and adapter-contract tests                               |

## Tables

`project` (one row per lottery, summary sheet), `building`, `apartment`, `etl_run` (audit),
`schema_info`. Views in MySQL: `v_apartment` (adds id, kind, rooms bucket, price per m²) and
`v_building_check` (summary sheet figures next to the computed ones).

## Another database

Add `adapters/<name>/index.mjs` implementing `TargetAdapter`, map the logical types of
`core/model.mjs`, register it in `adapters/index.mjs`, add its settings to `config.mjs`, and run the
contract suite (`__tests__/adapterContract.mjs`) against it. Nothing in `core/` changes.

## Tests

```bash
npm run etl:test         # everything except the MySQL contract (no server needed)
npm run etl:test:mysql   # also runs the contract on MySQL (throwaway "<db>_test" database)
```
