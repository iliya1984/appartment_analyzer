# 0008 — The apartment data lives in MySQL, served by a read API

**Status.** Accepted (2026-11-28). Supersedes [0002](0002-data-source.md).

**Context.** The site read its data from `src/data/apartments.data.ts`, generated from the
contractor's workbook by a Python script that does not run on the development machine. The owner
wants the workbook in a MySQL database, reloadable after every edit, and the site reading from that
database. Other databases may follow later.

**Decision.**

- `npm run etl` (`data/etls`) validates the workbook and fully replaces the project's rows in MySQL
  in one transaction. It stores everything in the workbook, including the summary sheet the site
  used to drop.
- A read API (`server/`, Node + Hono) serves `GET /api/dataset` in the old `{ meta, rows: RawRow[] }`
  shape, so `buildDataset()` and every page are unchanged. It connects as a read-only MySQL user and
  serves the built SPA too.
- The SPA loads the dataset on start (`app/DataGate`) and shows an error with a retry button when
  the API or database is down. There is no fallback to bundled data: the database is the single
  source of truth.
- Database access goes through `data/layer`: a logical schema plus one adapter per database,
  shared by the ETL and the API and checked by one contract test suite. MySQL and an in-memory
  adapter (tests, e2e) exist now.
- `apartments.data.ts` and `scripts/export_data.py` are removed. A frozen copy of the data and the
  workbook stay as test fixtures.

**Consequences.**

- Hosting needs a Node process and a database; a static host is no longer enough.
- Editing the workbook needs `npm run etl`, then a page reload. No rebuild.
- The initial JS bundle no longer contains the 406 rows (165 → 159 kB gzip).
- e2e and CI run the real API with the in-memory adapter seeded from the frozen workbook, so they
  need no MySQL. The MySQL tests run with `npm run etl:test:mysql`.
