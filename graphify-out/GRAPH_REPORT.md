# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 235 files · ~137,329 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 1)

## Summary
- 1375 nodes · 4071 edges · 47 communities (44 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `74d234c6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- debug.mjs
- ProjectDataPage.tsx
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- format.ts
- TypeScript configs
- vitest
- @types/react-dom@^19.3.0
- types.ts
- Data layer: logical schema & MySQL/memory adapters
- golden.test.ts
- Apartment
- app.test.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- filters.ts
- CI workflow
- ApartmentSheet.tsx
- Read API server (Hono)
- ref_node_fs
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- extract-vector.mjs
- he.ts
- BuildingElevation.tsx
- Site map & selectors
- Runtime dependencies
- ApartmentViewer.tsx
- extract-vector.mjs
- ESLint config & layer rules
- furnish.mjs
- Playwright e2e
- build-measured.mjs
- Prettier config
- Root tsconfig
- BuildingPlansPage.tsx
- main.tsx
- Grid
- pipeline.mjs
- he.ts
- notes.test.mjs
- Content.tsx
- models.test.ts
- SchematicTab.tsx

## God Nodes (most connected - your core abstractions)
1. `he` - 52 edges
2. `vitest` - 51 edges
3. `Apartment` - 44 edges
4. `react` - 37 edges
5. `useFiltersStore` - 33 edges
6. `useDataset()` - 32 edges
7. `cx()` - 29 edges
8. `useUiStore` - 26 edges
9. `scripts` - 26 edges
10. `m2()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `UnitTileProps` --references--> `Apartment`  [EXTRACTED]
  src/features/elevation/UnitTile.tsx → src/domain/types.ts
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs
- `createRepository()` --calls--> `toDatasetPayload()`  [EXTRACTED]
  server/repository.mjs → data/layer/rawRows.mjs

## Import Cycles
- None detected.

## Communities (47 total, 3 thin omitted)

### Community 0 - "debug.mjs"
Cohesion: 0.16
Nodes (18): pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS, DISK (+10 more)

### Community 1 - "ProjectDataPage.tsx"
Cohesion: 0.50
Nodes (6): fmt(), BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo(), WorkbookUpload()

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.09
Nodes (40): buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, balconyColumns(), noteColumns() (+32 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.09
Nodes (42): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+34 more)

### Community 4 - "format.ts"
Cohesion: 0.14
Nodes (24): categoryLabel(), kindLabel(), m2(), outdoorLabel(), pct(), storageLevelLabel(), bottomFloorRule(), DELTA_THRESHOLD (+16 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "vitest"
Cohesion: 0.05
Nodes (52): @testing-library/react, @testing-library/user-event, vitest, zustand, App(), Providers(), AppRoutes(), startApp() (+44 more)

### Community 9 - "types.ts"
Cohesion: 0.08
Nodes (48): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, APARTMENTS_SHEET, coerceRow(), num() (+40 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.10
Nodes (39): ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql() (+31 more)

### Community 11 - "golden.test.ts"
Cohesion: 0.14
Nodes (22): mod(), dirName(), DIRS, ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS, SeasonKey (+14 more)

### Community 12 - "Apartment"
Cohesion: 0.20
Nodes (16): ExportApartmentsInput, ListRow, money(), Apartment, ApartmentLink(), PlanLink(), UnitsTable(), UnitsTableProps (+8 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.15
Nodes (14): expectedRead(), FIXTURE_BALCONIES, FIXTURE_WORKBOOK, LOADED_AT, realLoadSet(), realSheets(), realWorkbookBuffer(), workbookBuffer() (+6 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.13
Nodes (28): three, PlanFurniture, PlanSide, addEnvironment(), addNorthMarker(), applyNeutralLight(), buildApartmentModel(), makeLabel() (+20 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (25): devDependencies, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, lint-staged@^17.6.2, mysql2@^3.24.6, pdfjs-dist@^6.5.438, @testing-library/dom@^10.4.2 (+17 more)

### Community 17 - "filters.ts"
Cohesion: 0.05
Nodes (79): applyFilters(), BALCONY_FILTERS, CATEGORY_FILTERS, CategoryFilter, countByBuilding(), DEFAULT_FILTERS, Filters, FLAG_FILTERS (+71 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.06
Nodes (55): ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readPlanParams(), readSheetParams() (+47 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.13
Nodes (17): positiveInt(), validateNoteChange(), toDatasetPayload(), @hono/node-server, createApp(), dataset(), notes(), etagOf() (+9 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.06
Nodes (23): DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), outDir, root, viewports, dist (+15 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.09
Nodes (47): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentsOfType() (+39 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.15
Nodes (26): APARTMENT_COLUMNS, APARTMENTS_SHEET, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel() (+18 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (20): description, eslint@^9.39.5, prettier@^3.10.1, @types/react@^19.3.3, typescript@~6.0.3, @vitejs/plugin-react@^6.3.0, engines, node (+12 more)

### Community 28 - "extract-vector.mjs"
Cohesion: 0.31
Nodes (12): @napi-rs/canvas@^1.2.1, @napi-rs/canvas, distance(), extract(), label(), main(), rectangles(), renderMask() (+4 more)

### Community 29 - "he.ts"
Cohesion: 0.17
Nodes (18): react, xlsx, DataGate(), load(), loadXlsx(), XlsxModule, ApartmentListProps, ExportButtonProps (+10 more)

### Community 31 - "BuildingElevation.tsx"
Cohesion: 0.25
Nodes (10): floorLabel(), floorName(), unitsOnFloor(), BuildingElevation(), BuildingElevationProps, UnitTile(), UnitTileProps, PlanIcon() (+2 more)

### Community 32 - "Site map & selectors"
Cohesion: 0.23
Nodes (13): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, HighlightedSiteMap(), SiteImage() (+5 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (21): dependencies, hono@^4.13.23, @hono/node-server@^2.1.11, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1 (+13 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.14
Nodes (24): Orientation, hitsWall(), PlanModel, startPoint(), ApartmentModel, applySun(), disposeModel(), LIGHT_SCALE (+16 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.21
Nodes (13): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+5 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 40 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 43 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 47 - "BuildingPlansPage.tsx"
Cohesion: 0.15
Nodes (18): react-router, AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), ApartmentsPage() (+10 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 51 - "pipeline.mjs"
Cohesion: 0.13
Nodes (19): applyBalconyDirections(), BALCONY_HEADERS, DIRECTIONS, parseBalconyCsv(), readBalconyFile(), splitCsvLine(), extractFile(), extractWorkbook() (+11 more)

### Community 52 - "he.ts"
Cohesion: 0.19
Nodes (12): r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom (+4 more)

### Community 55 - "notes.test.mjs"
Cohesion: 0.40
Nodes (5): APARTMENTS, locked(), NOW, OF_P, row()

### Community 56 - "Content.tsx"
Cohesion: 0.20
Nodes (16): gaugePosition(), getInsights(), outdoorName(), sameFloorUnits(), samePlanUnits(), BuildingTab(), InsightsTab(), PriceGauge() (+8 more)

### Community 57 - "models.test.ts"
Cohesion: 0.07
Nodes (40): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+32 more)

### Community 58 - "SchematicTab.tsx"
Cohesion: 0.15
Nodes (18): isOrientation(), PlanRoomsTable(), ModelState, PlanModelStage(), SchematicStage(), SchematicTab(), SourceBadge(), VIEW_ITEMS (+10 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `golden.test.ts`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `ApartmentSheet.tsx`, `Read API server (Hono)`, `ref_node_fs`, `notesStore.ts`, `ETL workbook transform`, `package.json`, `ApartmentViewer.tsx`, `pipeline.mjs`, `notes.test.mjs`, `models.test.ts`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.08784313725490196 - nodes in this community are weakly interconnected._
- **Why does `react` connect `he.ts` to `Site map & selectors`, `Runtime dependencies`, `PlanBrowser.tsx`, `ApartmentViewer.tsx`, `Content.tsx`, `vitest`, `golden.test.ts`, `Apartment`, `BuildingPlansPage.tsx`, `main.tsx`, `filters.ts`, `ApartmentSheet.tsx`, `notesStore.ts`, `SchematicTab.tsx`, `package.json`, `BuildingElevation.tsx`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09216255442670537 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `npm scripts` to `package.json`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13978494623655913 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._