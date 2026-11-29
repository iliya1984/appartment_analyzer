# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 247 files · ~146,861 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1464 nodes · 4451 edges · 55 communities (54 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8cc1e418`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- golden.test.ts
- notes.mjs
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- format.ts
- TypeScript configs
- myListStore.ts
- sort.ts
- vitest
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
- apartmentModel.ts
- Read API server (Hono)
- check-bundle-size.mjs
- run.mjs
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- he.ts
- noteFilters.test.ts
- renderApp.tsx
- uiStore.ts
- Site map & selectors
- plan-models/index.ts
- Runtime dependencies
- ApartmentViewer.tsx
- extract-vector.mjs
- ESLint config & layer rules
- FiltersPanel.tsx
- ApartmentSheet.test.tsx
- BuildingElevation.tsx
- format.ts
- Playwright e2e
- lint-staged
- Prettier config
- BuildingTab.tsx
- Root tsconfig
- useUiStore
- main.tsx
- src_test_fixtures_dataset
- pipeline.mjs
- he.ts
- NotesTab.test.tsx
- search.ts
- models.test.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 56 edges
2. `he` - 55 edges
3. `Apartment` - 48 edges
4. `react` - 39 edges
5. `useFiltersStore` - 37 edges
6. `cx()` - 32 edges
7. `useDataset()` - 32 edges
8. `useUiStore` - 28 edges
9. `m2()` - 26 edges
10. `scripts` - 26 edges

## Surprising Connections (you probably didn't know these)
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `withNotes()` --calls--> `buildNotesSnapshot()`  [EXTRACTED]
  src/features/apartment-list/__tests__/ApartmentList.test.tsx → src/domain/notes.ts
- `ListRow` --references--> `Apartment`  [EXTRACTED]
  src/data/workbook/exportMyList.ts → src/domain/types.ts

## Import Cycles
- None detected.

## Communities (55 total, 1 thin omitted)

### Community 0 - "golden.test.ts"
Cohesion: 0.26
Nodes (12): fmt(), money(), gaugePosition(), getInsights(), dataset, legacy, InsightsTab(), PriceGauge() (+4 more)

### Community 1 - "notes.mjs"
Cohesion: 0.23
Nodes (13): createMemoryTarget(), aptKey(), effectiveNotes(), NoteReadOnlyError, planNoteChange(), positiveInt(), validateNoteChange(), APARTMENTS (+5 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.07
Nodes (54): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), ExportApartmentsInput, isoDate(), apartmentColumns(), ApartmentValue (+46 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.06
Nodes (75): BuildingPlansPage(), buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap (+67 more)

### Community 4 - "format.ts"
Cohesion: 0.14
Nodes (19): bottomFloorRule(), Insight, INSIGHT_RULES, InsightContext, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO, outdoorName() (+11 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.12
Nodes (22): zustand, Orientation, DatasetState, DatasetStatus, DataSource, EMPTY_DATASET, createMyListStore(), MyListState (+14 more)

### Community 7 - "sort.ts"
Cohesion: 0.11
Nodes (28): BALCONY_ORDER, BaseSortField, Comparator, comparatorFor(), compareNullable(), comparePlanType(), compareStrings(), DEFAULT_SORT (+20 more)

### Community 8 - "vitest"
Cohesion: 0.15
Nodes (14): @testing-library/react, vitest, reset, walk, renderWithList(), useMyListStore, LegacyFixture, legacyFixture() (+6 more)

### Community 9 - "types.ts"
Cohesion: 0.08
Nodes (38): APARTMENTS_SHEET, coerceRow(), num(), ParsedWorkbook, parseWorkbook(), rowsFromMatrix(), WorkbookError, zeroIfNaN() (+30 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.13
Nodes (31): ALL_TABLES, addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql(), defaultSql() (+23 more)

### Community 11 - "golden.test.ts"
Cohesion: 0.08
Nodes (35): mod(), dirName(), DIRS, isOrientation(), ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS (+27 more)

### Community 12 - "Apartment"
Cohesion: 0.14
Nodes (21): Apartment, UnitsTableProps, ApartmentCard, ApartmentCardProps, ApartmentTable(), ApartmentTableProps, Cell(), Row (+13 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.14
Nodes (19): APARTMENTS_SHEET, SUMMARY_SHEET, expectedRead(), extractedFrom(), FIXTURE_BALCONIES, LOADED_AT, realLoadSet(), realSheets() (+11 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.14
Nodes (22): PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket, buildFurniture(), buildPlanModelScene() (+14 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (26): devDependencies, eslint@^9.39.5, husky@^9.1.7, jsdom@^31.0.1, mysql2@^3.24.6, @napi-rs/canvas@^1.2.1, pdfjs-dist@^6.5.438, @testing-library/dom@^10.4.2 (+18 more)

### Community 17 - "filters.ts"
Cohesion: 0.10
Nodes (34): applyFilters(), BALCONY_FILTERS, CATEGORY_FILTERS, CategoryFilter, countByBuilding(), FLAG_FILTERS, FlagFilter, matches() (+26 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.17
Nodes (19): ApartmentSheet(), SheetHeader(), ApartmentLink(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams() (+11 more)

### Community 20 - "apartmentModel.ts"
Cohesion: 0.20
Nodes (13): three@^0.187.0, three, addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun(), buildApartmentModel(), LIGHT_SCALE (+5 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.11
Nodes (17): NOTE_KINDS, NoteNotFoundError, toDatasetPayload(), @hono/node-server, createApp(), dataset(), notes(), etagOf() (+9 more)

### Community 22 - "check-bundle-size.mjs"
Cohesion: 0.19
Nodes (5): dist, html, initial, sourceFiles(), SRC

### Community 23 - "run.mjs"
Cohesion: 0.11
Nodes (24): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS (+16 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.08
Nodes (55): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentNoteDisplays() (+47 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.21
Nodes (19): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+11 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.06
Nodes (27): { status }, vitest, app, bootAt, context, data, dest, elements (+19 more)

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (19): description, eslint-import-resolver-typescript@^4.4.5, lint-staged@^17.6.2, prettier@^3.10.1, @types/react@^19.3.3, @types/three@^0.187.0, typescript@~6.0.3, engines (+11 more)

### Community 28 - "he.ts"
Cohesion: 0.22
Nodes (9): ExportButton(), MyListPage(), BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo(), APARTMENT_HEAD, Strings (+1 more)

### Community 29 - "noteFilters.test.ts"
Cohesion: 0.19
Nodes (17): DEFAULT_FILTERS, Filters, describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel() (+9 more)

### Community 30 - "renderApp.tsx"
Cohesion: 0.38
Nodes (7): react-router, @testing-library/user-event, App(), NotFoundPage(), Providers(), AppRoutes(), startApp()

### Community 31 - "uiStore.ts"
Cohesion: 0.15
Nodes (11): TABLE_COLUMNS, TABLE_HIDDEN_NOTES, withNotes(), safeStorage, isResultsView(), RESULTS_VIEW_KEY, ResultsView, SHEET_TABS (+3 more)

### Community 32 - "Site map & selectors"
Cohesion: 0.22
Nodes (14): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, HighlightedSiteMap(), SiteImage() (+6 more)

### Community 33 - "plan-models/index.ts"
Cohesion: 0.11
Nodes (18): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+10 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @hono/node-server@^2.1.11, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1 (+12 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.23
Nodes (16): hitsWall(), PlanModel, startPoint(), ApartmentModel, disposeModel(), ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable() (+8 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.06
Nodes (64): @napi-rs/canvas, pdfjs-dist, area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR (+56 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.15
Nodes (19): react, ApartmentsPage(), isSortKey(), ApartmentList(), BALCONY_ITEMS, CATEGORY_ITEMS, Field(), FiltersPanel() (+11 more)

### Community 39 - "ApartmentSheet.test.tsx"
Cohesion: 0.25
Nodes (9): DataGate(), load(), WorkbookUpload(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), useDatasetStore, DB_SOURCE (+1 more)

### Community 40 - "BuildingElevation.tsx"
Cohesion: 0.29
Nodes (6): unitsOnFloor(), BuildingElevation(), BuildingElevationProps, buildingPlansPath(), PlanIcon(), Swatch()

### Community 41 - "format.ts"
Cohesion: 0.25
Nodes (14): categoryLabel(), floorLabel(), floorName(), kindLabel(), outdoorLabel(), pct(), storageLevelLabel(), DELTA_THRESHOLD (+6 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.12
Nodes (9): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test, outDir, root (+1 more)

### Community 43 - "lint-staged"
Cohesion: 0.67
Nodes (3): lint-staged, *.{js,mjs,json,css,md,yml,html}, *.{ts,tsx}

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "BuildingTab.tsx"
Cohesion: 0.24
Nodes (12): sameFloorUnits(), samePlanUnits(), BuildingTab(), SchematicTab(), UnitsTable(), Banner(), Fact(), Facts() (+4 more)

### Community 47 - "useUiStore"
Cohesion: 0.35
Nodes (9): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount() (+1 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 50 - "src_test_fixtures_dataset"
Cohesion: 0.17
Nodes (7): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, DatabaseSourceInfo, HEADER

### Community 51 - "pipeline.mjs"
Cohesion: 0.15
Nodes (22): AIR_COLUMNS, AIR_DIRECTIONS_CODE, AIR_HEADERS, applyAirDirectionNotes(), applyAirDirections(), parseAirDirectionsCsv(), readAirDirectionsFile(), YES_NO (+14 more)

### Community 52 - "he.ts"
Cohesion: 0.16
Nodes (15): m2(), r1(), netArea(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor() (+7 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.24
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "search.ts"
Cohesion: 0.54
Nodes (6): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes, typeSuggestions()

### Community 57 - "models.test.ts"
Cohesion: 0.15
Nodes (21): COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue, ModelMethod, modelSize() (+13 more)

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `golden.test.ts`, `notes.mjs`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `myListStore.ts`, `sort.ts`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `golden.test.ts`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `apartmentModel.ts`, `Read API server (Hono)`, `check-bundle-size.mjs`, `run.mjs`, `notesStore.ts`, `Plan build script & MySQL test runner`, `package.json`, `noteFilters.test.ts`, `renderApp.tsx`, `uiStore.ts`, `plan-models/index.ts`, `ApartmentSheet.test.tsx`, `format.ts`, `src_test_fixtures_dataset`, `pipeline.mjs`, `NotesTab.test.tsx`, `search.ts`, `models.test.ts`?**
  _High betweenness centrality (0.278) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.06559356136820925 - nodes in this community are weakly interconnected._
- **Why does `react` connect `FiltersPanel.tsx` to `Site map & selectors`, `Runtime dependencies`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `ApartmentViewer.tsx`, `ApartmentSheet.test.tsx`, `BuildingElevation.tsx`, `format.ts`, `vitest`, `golden.test.ts`, `Apartment`, `BuildingTab.tsx`, `useUiStore`, `main.tsx`, `ApartmentSheet.tsx`, `notesStore.ts`, `package.json`, `renderApp.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05971173644474949 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-vector.mjs` to `Dev dependencies (tooling, testing, PDF)`, `Plan build script & MySQL test runner`, `package.json`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13768115942028986 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._