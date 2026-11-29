# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 245 files · ~146,238 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1458 nodes · 4426 edges · 57 communities (55 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6d0f2b74`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- debug.mjs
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
- golden.test.ts
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- filters.ts
- CI workflow
- ApartmentSheet.tsx
- apartmentModel.ts
- Read API server (Hono)
- ref_node_fs
- run.mjs
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- extract-vector.mjs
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
- furnish.mjs
- format.ts
- Playwright e2e
- build-measured.mjs
- Prettier config
- BuildingTab.tsx
- Root tsconfig
- useUiStore
- main.tsx
- vite.config.ts
- src_test_fixtures_dataset
- pipeline.mjs
- he.ts
- NotesTab.test.tsx
- search.ts
- PlanModel
- models.test.ts

## God Nodes (most connected - your core abstractions)
1. `he` - 55 edges
2. `vitest` - 55 edges
3. `Apartment` - 48 edges
4. `react` - 39 edges
5. `useFiltersStore` - 37 edges
6. `useDataset()` - 32 edges
7. `cx()` - 32 edges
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
- `typeSuggestions()` --indirect_call--> `comparePlanType()`  [INFERRED]
  src/domain/search.ts → src/domain/sort.ts
- `openNotes()` --calls--> `renderApp()`  [EXTRACTED]
  src/features/apartment-notes/__tests__/NotesTab.test.tsx → src/test/renderApp.tsx

## Import Cycles
- None detected.

## Communities (57 total, 2 thin omitted)

### Community 0 - "debug.mjs"
Cohesion: 0.18
Nodes (12): pdfjs-dist@^6.5.438, pdfjs-dist, cache, CLASS, DISK, flatten(), LAYER_CLASS, layerClass() (+4 more)

### Community 1 - "notes.mjs"
Cohesion: 0.21
Nodes (14): createMemoryTarget(), aptKey(), effectiveNotes(), NoteNotFoundError, NoteReadOnlyError, planNoteChange(), positiveInt(), validateNoteChange() (+6 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.06
Nodes (54): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, balconyColumns() (+46 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.05
Nodes (79): BuildingPlansPage(), buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap (+71 more)

### Community 4 - "format.ts"
Cohesion: 0.13
Nodes (23): bottomFloorRule(), gaugePosition(), getInsights(), Insight, INSIGHT_RULES, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO (+15 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.14
Nodes (18): zustand, isOrientation(), createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable(), SAVE_DELAY_MS (+10 more)

### Community 7 - "sort.ts"
Cohesion: 0.11
Nodes (32): addSortLevel(), BALCONY_ORDER, BaseSortField, Comparator, comparatorFor(), compareNullable(), comparePlanType(), compareStrings() (+24 more)

### Community 8 - "vitest"
Cohesion: 0.19
Nodes (11): @testing-library/react, @testing-library/user-event, vitest, reset, walk, renderWithList(), currentLocation, LocationProbe() (+3 more)

### Community 9 - "types.ts"
Cohesion: 0.06
Nodes (50): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, APARTMENTS_SHEET, coerceRow(), num() (+42 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.12
Nodes (32): ALL_TABLES, addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql(), defaultSql() (+24 more)

### Community 11 - "golden.test.ts"
Cohesion: 0.10
Nodes (35): hasPlanModel(), loadPlanModel(), planModelKey(), mod(), dirName(), DIRS, ORIENTATIONS, formatSolarHour() (+27 more)

### Community 12 - "Apartment"
Cohesion: 0.14
Nodes (16): SortField, Apartment, UnitsTableProps, ApartmentCardProps, ApartmentTable(), ApartmentTableProps, Cell(), Row (+8 more)

### Community 13 - "golden.test.ts"
Cohesion: 0.18
Nodes (7): DEFAULT_FILTERS, SORT_PRESETS, dataset, legacy, LegacyFixture, legacyFixture(), LegacyUnit

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.13
Nodes (24): three@^0.187.0, three, PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket (+16 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.09
Nodes (24): devDependencies, eslint@^9.39.5, lint-staged@^17.6.2, mysql2@^3.24.6, prettier@^3.10.1, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3 (+16 more)

### Community 17 - "filters.ts"
Cohesion: 0.15
Nodes (24): applyFilters(), CategoryFilter, countByBuilding(), FlagFilter, matches(), matchesRooms(), parseBudgetInput(), parseFloorInput() (+16 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.12
Nodes (23): ApartmentSheet(), SheetHeader(), ApartmentLink(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams() (+15 more)

### Community 20 - "apartmentModel.ts"
Cohesion: 0.19
Nodes (17): r1(), hitsWall(), startPoint(), addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun(), buildApartmentModel() (+9 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.11
Nodes (20): FIXTURE_BALCONIES, adapterNames(), ADAPTERS, createTarget(), toDatasetPayload(), @hono/node-server, createApp(), dataset() (+12 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.06
Nodes (24): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), outDir, root, viewports (+16 more)

### Community 23 - "run.mjs"
Cohesion: 0.17
Nodes (15): applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS, buildingHeightOf(), HIGH_RISE, setComputedNotes(), applyViewTypeNotes(), SOUTH_FACING (+7 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.07
Nodes (60): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentNoteDisplays() (+52 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.12
Nodes (34): APARTMENT_COLUMNS, APARTMENTS_SHEET, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel() (+26 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 27 - "package.json"
Cohesion: 0.11
Nodes (18): description, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, @types/react@^19.3.3, engines, node, lint-staged (+10 more)

### Community 28 - "extract-vector.mjs"
Cohesion: 0.23
Nodes (13): @napi-rs/canvas@^1.2.1, @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles() (+5 more)

### Community 29 - "noteFilters.test.ts"
Cohesion: 0.20
Nodes (17): ExportApartmentsInput, Filters, describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel() (+9 more)

### Community 30 - "renderApp.tsx"
Cohesion: 0.31
Nodes (9): react-router, App(), NotFoundPage(), Providers(), AppRoutes(), startApp(), MyListPage(), EmptyState() (+1 more)

### Community 31 - "uiStore.ts"
Cohesion: 0.18
Nodes (8): safeStorage, isResultsView(), RESULTS_VIEW_KEY, ResultsView, storedView(), Toast, TOAST_MS, UiState

### Community 32 - "Site map & selectors"
Cohesion: 0.26
Nodes (10): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, HighlightedSiteMap(), SiteImage() (+2 more)

### Community 33 - "plan-models/index.ts"
Cohesion: 0.15
Nodes (11): buildingModelKeys(), files, KEYS, MIRRORED, MODELLED, planModelSchema, pt, rect (+3 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @hono/node-server@^2.1.11, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1 (+12 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.16
Nodes (14): react, Orientation, ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable(), SceneHandle, SceneOptions, ViewMode (+6 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.17
Nodes (20): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+12 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.13
Nodes (19): ApartmentsPage(), BALCONY_FILTERS, CATEGORY_FILTERS, FLAG_FILTERS, ROOM_FILTERS, typeSuggestions(), ApartmentList(), BALCONY_ITEMS (+11 more)

### Community 39 - "ApartmentSheet.test.tsx"
Cohesion: 0.17
Nodes (11): DataGate(), load(), WorkbookUpload(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), DatasetStatus, DataSource (+3 more)

### Community 40 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 41 - "format.ts"
Cohesion: 0.17
Nodes (27): categoryLabel(), floorLabel(), floorName(), fmt(), kindLabel(), m2(), money(), outdoorLabel() (+19 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 43 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "BuildingTab.tsx"
Cohesion: 0.20
Nodes (14): sameFloorUnits(), samePlanUnits(), BuildingTab(), useOpenApartment(), UnitsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo() (+6 more)

### Community 47 - "useUiStore"
Cohesion: 0.35
Nodes (9): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount() (+1 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 49 - "vite.config.ts"
Cohesion: 0.33
Nodes (4): vite@^8.4.0, @vitejs/plugin-react@^6.3.0, vite, @vitejs/plugin-react

### Community 51 - "pipeline.mjs"
Cohesion: 0.15
Nodes (21): AIR_COLUMNS, AIR_DIRECTIONS_CODE, AIR_HEADERS, applyAirDirectionNotes(), applyAirDirections(), parseAirDirectionsCsv(), readAirDirectionsFile(), YES_NO (+13 more)

### Community 52 - "he.ts"
Cohesion: 0.14
Nodes (15): ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom, ROOM_COLOR (+7 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "search.ts"
Cohesion: 0.62
Nodes (5): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes

### Community 55 - "PlanModel"
Cohesion: 1.00
Nodes (3): PlanModel, ApartmentModel, PlanSceneModel

### Community 57 - "models.test.ts"
Cohesion: 0.11
Nodes (25): modelledPlanTypes(), COUNTED_TYPES, COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue (+17 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `notes.mjs`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `myListStore.ts`, `sort.ts`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `golden.test.ts`, `golden.test.ts`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `apartmentModel.ts`, `Read API server (Hono)`, `ref_node_fs`, `run.mjs`, `notesStore.ts`, `ETL workbook transform`, `package.json`, `noteFilters.test.ts`, `renderApp.tsx`, `uiStore.ts`, `ApartmentSheet.test.tsx`, `format.ts`, `vite.config.ts`, `src_test_fixtures_dataset`, `pipeline.mjs`, `NotesTab.test.tsx`, `search.ts`, `models.test.ts`?**
  _High betweenness centrality (0.254) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.0647887323943662 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ApartmentViewer.tsx` to `Site map & selectors`, `Runtime dependencies`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `FiltersPanel.tsx`, `ApartmentSheet.test.tsx`, `sort.ts`, `format.ts`, `vitest`, `golden.test.ts`, `Apartment`, `BuildingTab.tsx`, `useUiStore`, `main.tsx`, `ApartmentSheet.tsx`, `notesStore.ts`, `package.json`, `renderApp.tsx`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.054455445544554455 - nodes in this community are weakly interconnected._
- **Why does `he` connect `he.ts` to `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `sort.ts`, `types.ts`, `golden.test.ts`, `Apartment`, `3D plan-model scene & furniture meshes`, `ApartmentSheet.tsx`, `apartmentModel.ts`, `notesStore.ts`, `noteFilters.test.ts`, `renderApp.tsx`, `Site map & selectors`, `ApartmentViewer.tsx`, `FiltersPanel.tsx`, `ApartmentSheet.test.tsx`, `format.ts`, `BuildingTab.tsx`, `useUiStore`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12643678160919541 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._