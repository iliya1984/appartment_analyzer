# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 247 files · ~147,192 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1466 nodes · 4458 edges · 65 communities (64 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `71ddd181`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- golden.test.ts
- ApartmentList.tsx
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- format.ts
- TypeScript configs
- myListStore.ts
- sort.ts
- vitest
- types.ts
- Data layer: logical schema & MySQL/memory adapters
- SunControls.tsx
- Apartment
- app.test.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- filtersStore.ts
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
- he.ts
- filters.ts
- renderApp.tsx
- uiStore.ts
- Site map & selectors
- plan-models/index.ts
- Runtime dependencies
- ApartmentViewer.tsx
- debug.mjs
- ESLint config & layer rules
- FiltersPanel.tsx
- ApartmentSheet.test.tsx
- types.ts
- format.ts
- Playwright e2e
- remote/notes.ts
- Prettier config
- BuildingTab.tsx
- Root tsconfig
- useUiStore
- main.tsx
- floorPlans.ts
- src_test_fixtures_dataset
- pipeline.mjs
- he.ts
- NotesTab.test.tsx
- panZoom.test.ts
- extract-model.mjs
- SchematicTab.tsx
- models.test.ts
- extract-vector.mjs
- manifest.ts
- PlanViewer.tsx
- furnish.mjs
- build-measured.mjs
- golden.test.ts
- vite.config.ts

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
- `ListRow` --references--> `Apartment`  [EXTRACTED]
  src/data/workbook/exportMyList.ts → src/domain/types.ts
- `ApartmentListProps` --references--> `XlsxModule`  [EXTRACTED]
  src/features/apartment-list/ApartmentList.tsx → src/data/workbook/xlsx.ts
- `SaveNoteInput` --references--> `NoteChange`  [EXTRACTED]
  src/data/remote/notes.ts → src/domain/notes.ts
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs

## Import Cycles
- None detected.

## Communities (65 total, 1 thin omitted)

### Community 0 - "golden.test.ts"
Cohesion: 0.29
Nodes (12): fmt(), money(), gaugePosition(), getInsights(), outdoorName(), InsightsTab(), PriceGauge(), getGaugeLabels() (+4 more)

### Community 1 - "ApartmentList.tsx"
Cohesion: 0.11
Nodes (19): react, ApartmentListProps, VIEW_ITEMS, downloadBlob(), Button(), ButtonProps, chipClasses, ChipGroup() (+11 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.09
Nodes (41): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, balconyColumns() (+33 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.21
Nodes (18): BuildingPlansPage(), LazyBrowser, PlanBrowser(), Status(), isPlanMode(), parsePlanState(), PLAN_MODES, PlanMode (+10 more)

### Community 4 - "format.ts"
Cohesion: 0.15
Nodes (17): bottomFloorRule(), Insight, INSIGHT_RULES, InsightContext, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO, outdoorRule() (+9 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.15
Nodes (18): zustand, Orientation, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable(), SAVE_DELAY_MS (+10 more)

### Community 7 - "sort.ts"
Cohesion: 0.09
Nodes (40): describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel(), sortFieldLabel(), STORAGE_LABELS (+32 more)

### Community 8 - "vitest"
Cohesion: 0.18
Nodes (11): @testing-library/react, vitest, reset, walk, renderWithList(), useMyListStore, currentLocation, LocationProbe() (+3 more)

### Community 9 - "types.ts"
Cohesion: 0.07
Nodes (41): zod@^4.6.7, zod, APARTMENTS_SHEET, coerceRow(), num(), ParsedWorkbook, parseWorkbook(), rowsFromMatrix() (+33 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.09
Nodes (44): ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql() (+36 more)

### Community 11 - "SunControls.tsx"
Cohesion: 0.19
Nodes (17): mod(), dirName(), DIRS, ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS, SeasonKey (+9 more)

### Community 12 - "Apartment"
Cohesion: 0.17
Nodes (15): SortField, ApartmentCard, ApartmentCardProps, ApartmentTable(), Cell(), Row, noteTags(), TableColumn (+7 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.18
Nodes (14): expectedRead(), FIXTURE_AIR, FIXTURE_BALCONIES, FIXTURE_WORKBOOK, realLoadSet(), realSheets(), realWorkbookBuffer(), workbookBuffer() (+6 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.13
Nodes (24): PlanFurniture, PlanSide, apt(), addNorthMarker(), makeLabel(), addSplit(), boxGeo(), Bucket (+16 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.09
Nodes (24): devDependencies, eslint@^9.39.5, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, @napi-rs/canvas@^1.2.1, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0 (+16 more)

### Community 17 - "filtersStore.ts"
Cohesion: 0.13
Nodes (26): CategoryFilter, FlagFilter, parseBudgetInput(), parseFloorInput(), pickSingleBuilding(), PREFERRED_FILTERS, RoomsFilter, toggleIn() (+18 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.16
Nodes (22): ApartmentSheet(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readPlanParams(), readSheetParams(), SheetExtras (+14 more)

### Community 20 - "apartmentModel.ts"
Cohesion: 0.22
Nodes (11): three, r1(), addEnvironment(), applyNeutralLight(), applySun(), buildApartmentModel(), LIGHT_SCALE, Opening (+3 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.12
Nodes (19): NOTE_KINDS, positiveInt(), validateNoteChange(), toDatasetPayload(), @hono/node-server@^2.1.11, @hono/node-server, createApp(), dataset() (+11 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.06
Nodes (24): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), outDir, root, viewports (+16 more)

### Community 23 - "run.mjs"
Cohesion: 0.14
Nodes (20): applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS, buildingHeightOf(), HIGH_RISE, setComputedNotes(), applyGardenApartmentNotes(), GARDEN_APARTMENT_CODE (+12 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.14
Nodes (36): apartmentNoteDisplays(), apartmentsOfType(), applyNoteChange(), blockedByReadOnly(), EMPTY_NOTES, isReadOnly(), lockKey(), NOTE_VALUE_CODES (+28 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.15
Nodes (26): APARTMENT_COLUMNS, APARTMENTS_SHEET, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel() (+18 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 27 - "package.json"
Cohesion: 0.11
Nodes (18): description, lint-staged@^17.6.2, prettier@^3.10.1, @types/react-dom@^19.3.0, @types/three@^0.187.0, engines, node, lint-staged (+10 more)

### Community 28 - "he.ts"
Cohesion: 0.30
Nodes (9): ExportButton(), MyListPage(), BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo(), ListHead(), TableScroll() (+1 more)

### Community 29 - "filters.ts"
Cohesion: 0.13
Nodes (22): ExportApartmentsInput, d, filters, list, now, applyFilters(), countByBuilding(), DEFAULT_FILTERS (+14 more)

### Community 30 - "renderApp.tsx"
Cohesion: 0.23
Nodes (6): @testing-library/user-event, App(), Providers(), AppRoutes(), startApp(), HEADER

### Community 31 - "uiStore.ts"
Cohesion: 0.15
Nodes (11): TABLE_COLUMNS, TABLE_HIDDEN_NOTES, withNotes(), safeStorage, isResultsView(), RESULTS_VIEW_KEY, ResultsView, storedView() (+3 more)

### Community 32 - "Site map & selectors"
Cohesion: 0.21
Nodes (14): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, HighlightedSiteMap(), SiteImage() (+6 more)

### Community 33 - "plan-models/index.ts"
Cohesion: 0.11
Nodes (18): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+10 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.11
Nodes (18): dependencies, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1 (+10 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.23
Nodes (16): hitsWall(), PlanModel, startPoint(), ApartmentModel, disposeModel(), ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable() (+8 more)

### Community 36 - "debug.mjs"
Cohesion: 0.15
Nodes (19): pdfjs-dist@^6.5.438, pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS (+11 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.15
Nodes (17): ApartmentsPage(), BALCONY_FILTERS, CATEGORY_FILTERS, FLAG_FILTERS, ROOM_FILTERS, ApartmentList(), BALCONY_ITEMS, CATEGORY_ITEMS (+9 more)

### Community 39 - "ApartmentSheet.test.tsx"
Cohesion: 0.20
Nodes (12): DataGate(), load(), WorkbookUpload(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), DatasetStatus, DataSource (+4 more)

### Community 40 - "types.ts"
Cohesion: 0.18
Nodes (14): Apartment, PriceCategory, StorageFloor, ApartmentLink(), PlanLink(), PlanRoomsTable(), UnitsTableProps, ApartmentTableProps (+6 more)

### Community 41 - "format.ts"
Cohesion: 0.21
Nodes (16): categoryLabel(), kindLabel(), m2(), outdoorLabel(), pct(), storageLevelLabel(), DELTA_THRESHOLD, sortFieldOfNote() (+8 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 43 - "remote/notes.ts"
Cohesion: 0.18
Nodes (15): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, buildNotesSnapshot() (+7 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "BuildingTab.tsx"
Cohesion: 0.17
Nodes (16): floorLabel(), floorName(), sameFloorUnits(), samePlanUnits(), unitsOnFloor(), BuildingTab(), UnitsTable(), BuildingElevation() (+8 more)

### Community 47 - "useUiStore"
Cohesion: 0.28
Nodes (10): react-router, AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), NotFoundPage() (+2 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 49 - "floorPlans.ts"
Cohesion: 0.22
Nodes (16): adjacentSheet(), apartmentsOnSheet(), AptKey, buildingsWithPlans(), coverageReport(), floorOnSheet(), ResolvedPlan, resolveSheet() (+8 more)

### Community 50 - "src_test_fixtures_dataset"
Cohesion: 0.14
Nodes (8): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, DatabaseSourceInfo, datasetPayloadSchema, T5C

### Community 51 - "pipeline.mjs"
Cohesion: 0.16
Nodes (20): AIR_COLUMNS, AIR_DIRECTIONS_CODE, AIR_HEADERS, applyAirDirectionNotes(), applyAirDirections(), parseAirDirectionsCsv(), readAirDirectionsFile(), YES_NO (+12 more)

### Community 52 - "he.ts"
Cohesion: 0.20
Nodes (10): ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom, ROOM_COLOR (+2 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "panZoom.test.ts"
Cohesion: 0.31
Nodes (15): clampView(), fitScale(), fitView(), focusView(), MAX_ZOOM, panBy(), relativeZoom(), Size (+7 more)

### Community 55 - "extract-model.mjs"
Cohesion: 0.25
Nodes (12): @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles(), renderMask() (+4 more)

### Community 56 - "SchematicTab.tsx"
Cohesion: 0.22
Nodes (12): isOrientation(), RoomsTable(), ModelState, PlanModelStage(), SchematicStage(), SchematicTab(), SourceBadge(), VIEW_ITEMS (+4 more)

### Community 57 - "models.test.ts"
Cohesion: 0.14
Nodes (22): COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue, ModelMethod, modelSize() (+14 more)

### Community 58 - "extract-vector.mjs"
Cohesion: 0.21
Nodes (13): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+5 more)

### Community 59 - "manifest.ts"
Cohesion: 0.21
Nodes (10): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+2 more)

### Community 60 - "PlanViewer.tsx"
Cohesion: 0.22
Nodes (11): PlanPoint, PlanSheet, Hotspot, PlanViewer(), PlanViewerProps, useFullscreen(), byId, files (+3 more)

### Community 61 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 62 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 63 - "golden.test.ts"
Cohesion: 0.24
Nodes (5): dataset, legacy, LegacyFixture, legacyFixture(), LegacyUnit

### Community 64 - "vite.config.ts"
Cohesion: 0.33
Nodes (4): vite@^8.4.0, @vitejs/plugin-react@^6.3.0, vite, @vitejs/plugin-react

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `ApartmentList.tsx`, `Workbook export (xlsx table, results, My List)`, `format.ts`, `myListStore.ts`, `sort.ts`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `SunControls.tsx`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filtersStore.ts`, `apartmentModel.ts`, `Read API server (Hono)`, `ref_node_fs`, `run.mjs`, `notesStore.ts`, `ETL workbook transform`, `package.json`, `filters.ts`, `renderApp.tsx`, `uiStore.ts`, `plan-models/index.ts`, `ApartmentSheet.test.tsx`, `format.ts`, `remote/notes.ts`, `floorPlans.ts`, `src_test_fixtures_dataset`, `pipeline.mjs`, `NotesTab.test.tsx`, `panZoom.test.ts`, `models.test.ts`, `manifest.ts`, `golden.test.ts`, `vite.config.ts`?**
  _High betweenness centrality (0.267) - this node is a cross-community bridge._
- **Should `ApartmentList.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10967741935483871 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ApartmentList.tsx` to `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `sort.ts`, `vitest`, `SunControls.tsx`, `Apartment`, `filtersStore.ts`, `ApartmentSheet.tsx`, `notesStore.ts`, `package.json`, `renderApp.tsx`, `Site map & selectors`, `Runtime dependencies`, `ApartmentViewer.tsx`, `FiltersPanel.tsx`, `ApartmentSheet.test.tsx`, `format.ts`, `BuildingTab.tsx`, `useUiStore`, `main.tsx`, `panZoom.test.ts`, `SchematicTab.tsx`, `PlanViewer.tsx`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.08925979680696662 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-model.mjs` to `extract-vector.mjs`, `debug.mjs`, `Dev dependencies (tooling, testing, PDF)`, `Plan build script & MySQL test runner`, `package.json`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14761904761904762 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._