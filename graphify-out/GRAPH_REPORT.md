# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 232 files · ~133,165 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 1)

## Summary
- 1355 nodes · 4027 edges · 63 communities (60 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `267f7ab0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- debug.mjs
- SunControls.tsx
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- format.ts
- TypeScript configs
- renderApp.tsx
- useUiStore
- Plan-model schema (Zod) & room checks
- types.ts
- Data layer: logical schema & MySQL/memory adapters
- My List store & persistence
- format.ts
- app.test.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- sort.ts
- CI workflow
- ApartmentSheet.tsx
- stores.test.ts
- Read API server (Hono)
- ref_node_fs
- Apartment
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- extract-vector.mjs
- ui.test.tsx
- filtersStore.ts
- Apartments page & building elevation
- Site map & selectors
- apartmentModel.ts
- Runtime dependencies
- ApartmentViewer.tsx
- loadDataset.ts
- ESLint config & layer rules
- floor-plans/index.tsx
- SchematicTab.tsx
- furnish.mjs
- manifest.ts
- Playwright e2e
- build-measured.mjs
- Prettier config
- NotesTab.test.tsx
- Root tsconfig
- selectors.ts
- renderApp.tsx
- Grid
- panZoom.test.ts
- pipeline.mjs
- he.ts
- filters.ts
- floorPlans.ts
- notes.mjs
- ApartmentSheet.tsx
- plan-models/index.ts
- golden.test.ts
- search.ts
- filterSummary.ts
- lint-staged
- @types/node@^24.19.4

## God Nodes (most connected - your core abstractions)
1. `he` - 52 edges
2. `vitest` - 49 edges
3. `Apartment` - 44 edges
4. `react` - 37 edges
5. `useFiltersStore` - 33 edges
6. `useDataset()` - 32 edges
7. `cx()` - 29 edges
8. `scripts` - 26 edges
9. `useUiStore` - 26 edges
10. `m2()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs
- `parseBalconyCsv()` --indirect_call--> `normLabel()`  [INFERRED]
  data/etls/core/balconies.mjs → data/etls/core/transform.mjs
- `createRepository()` --calls--> `toDatasetPayload()`  [EXTRACTED]
  server/repository.mjs → data/layer/rawRows.mjs
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs

## Import Cycles
- None detected.

## Communities (63 total, 3 thin omitted)

### Community 0 - "debug.mjs"
Cohesion: 0.13
Nodes (27): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+19 more)

### Community 1 - "SunControls.tsx"
Cohesion: 0.20
Nodes (17): dirName(), DIRS, ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS, SeasonKey, SEASONS (+9 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.07
Nodes (54): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, balconyColumns() (+46 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.19
Nodes (21): PlanPoint, PlanSheet, FloorLabel(), FloorRail(), PlanBrowser(), sheetCaption(), sheetCaptionNode(), SheetThumbGrid() (+13 more)

### Community 4 - "format.ts"
Cohesion: 0.11
Nodes (26): kindLabel(), bottomFloorRule(), gaugePosition(), getInsights(), Insight, INSIGHT_RULES, InsightContext, InsightRule (+18 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "renderApp.tsx"
Cohesion: 0.15
Nodes (13): @testing-library/react, vitest, switchToUnmodelledApartment(), reset, switchToUnmodelledApartment(), walk, renderWithList(), useMyListStore (+5 more)

### Community 7 - "useUiStore"
Cohesion: 0.24
Nodes (12): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount() (+4 more)

### Community 8 - "Plan-model schema (Zod) & room checks"
Cohesion: 0.11
Nodes (25): modelledPlanTypes(), COUNTED_TYPES, COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue (+17 more)

### Community 9 - "types.ts"
Cohesion: 0.12
Nodes (26): ParsedWorkbook, ComparableUnit, computePeerComparisons(), MIN_PLAN_GROUP, BaseUnit, buildDataset(), compareBuildingIds(), computeBuildingStats() (+18 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.11
Nodes (34): ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql() (+26 more)

### Community 11 - "My List store & persistence"
Cohesion: 0.13
Nodes (20): zustand, isOrientation(), Orientation, safeStorage, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage (+12 more)

### Community 12 - "format.ts"
Cohesion: 0.19
Nodes (22): floorLabel(), floorName(), fmt(), m2(), mod(), money(), outdoorLabel(), pct() (+14 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.21
Nodes (13): expectedRead(), FIXTURE_BALCONIES, FIXTURE_WORKBOOK, realLoadSet(), realSheets(), realWorkbookBuffer(), workbookBuffer(), memory() (+5 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.13
Nodes (21): PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket, buildFurniture(), CLEAR_H (+13 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (25): devDependencies, eslint@^9.39.5, husky@^9.1.7, lint-staged@^17.6.2, mysql2@^3.24.6, pdfjs-dist@^6.5.438, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0 (+17 more)

### Community 17 - "sort.ts"
Cohesion: 0.15
Nodes (21): BALCONY_ORDER, Comparator, comparatorFor(), compareNullable(), comparePlanType(), compareStrings(), DEFAULT_SORT, isSortField() (+13 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.22
Nodes (10): ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, SheetExtras, sheetSearch(), SheetState, TAB_PARAM (+2 more)

### Community 20 - "stores.test.ts"
Cohesion: 0.17
Nodes (15): DataGate(), load(), RemoteDataset, DatabaseSourceInfo, Dataset, WorkbookUpload(), activateDataset(), loadFromDatabase() (+7 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.13
Nodes (15): toDatasetPayload(), mysql2, createApp(), dataset(), notes(), etagOf(), message(), ENV_FILE (+7 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.05
Nodes (27): DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), config, file, started, { values, positionals } (+19 more)

### Community 23 - "Apartment"
Cohesion: 0.16
Nodes (16): ExportApartmentsInput, ListRow, sameFloorUnits(), samePlanUnits(), Apartment, BuildingTab(), useOpenApartment(), UnitsTable() (+8 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.09
Nodes (47): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentsOfType() (+39 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.13
Nodes (26): APARTMENT_COLUMNS, APARTMENTS_SHEET, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel() (+18 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (17): { status }, vitest, pdfjs-dist, CROP, GENERATED, main(), MAP_FILE, OUT_DIR (+9 more)

### Community 27 - "package.json"
Cohesion: 0.11
Nodes (17): description, eslint-import-resolver-typescript@^4.4.5, jsdom@^31.0.1, prettier@^3.10.1, @vitejs/plugin-react@^6.3.0, @vitest/coverage-v8@^5.1.2, engines, node (+9 more)

### Community 28 - "extract-vector.mjs"
Cohesion: 0.28
Nodes (13): @napi-rs/canvas@^1.2.1, @napi-rs/canvas, distance(), extract(), label(), main(), rectangles(), renderMask() (+5 more)

### Community 29 - "ui.test.tsx"
Cohesion: 0.27
Nodes (4): downloadBlob(), ErrorBoundary, Props, Single()

### Community 30 - "filtersStore.ts"
Cohesion: 0.14
Nodes (23): CategoryFilter, Filters, FlagFilter, parseBudgetInput(), parseFloorInput(), pickSingleBuilding(), RoomsFilter, toggleIn() (+15 more)

### Community 31 - "Apartments page & building elevation"
Cohesion: 0.22
Nodes (12): ApartmentsPage(), unitsOnFloor(), ApartmentList(), BuildingElevation(), BuildingElevationProps, UnitTile(), SiteMap(), Legend() (+4 more)

### Community 32 - "Site map & selectors"
Cohesion: 0.25
Nodes (11): react, SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, SiteImage() (+3 more)

### Community 33 - "apartmentModel.ts"
Cohesion: 0.19
Nodes (19): three@^0.187.0, three, hitsWall(), startPoint(), addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun() (+11 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.07
Nodes (27): dependencies, @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, hono@^4.13.23, @hono/node-server@^2.1.11, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1 (+19 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.23
Nodes (13): PlanModel, ApartmentModel, ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable(), SceneHandle, SceneOptions, ViewMode (+5 more)

### Community 36 - "loadDataset.ts"
Cohesion: 0.39
Nodes (4): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "floor-plans/index.tsx"
Cohesion: 0.25
Nodes (16): BuildingPlansPage(), readPlanParams(), useSetPlanParams(), useSetSheetTab(), PlansTab(), LazyBrowser, PlanBrowser(), Status() (+8 more)

### Community 39 - "SchematicTab.tsx"
Cohesion: 0.16
Nodes (16): hasPlanModel(), ModelState, PlanModelStage(), SchematicStage(), SchematicTab(), SourceBadge(), usePlanModel(), VIEW_ITEMS (+8 more)

### Community 40 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 41 - "manifest.ts"
Cohesion: 0.16
Nodes (13): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+5 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 43 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 47 - "selectors.ts"
Cohesion: 0.22
Nodes (10): NotFoundPage(), ExportButton(), MyListPage(), BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo(), EmptyState() (+2 more)

### Community 48 - "renderApp.tsx"
Cohesion: 0.17
Nodes (10): react-router, @testing-library/user-event, App(), Providers(), AppRoutes(), startApp(), HEADER, root (+2 more)

### Community 50 - "panZoom.test.ts"
Cohesion: 0.31
Nodes (15): clampView(), fitScale(), fitView(), focusView(), MAX_ZOOM, panBy(), relativeZoom(), Size (+7 more)

### Community 51 - "pipeline.mjs"
Cohesion: 0.26
Nodes (10): applyBalconyDirections(), BALCONY_HEADERS, DIRECTIONS, parseBalconyCsv(), readBalconyFile(), splitCsvLine(), extractFile(), extractWorkbook() (+2 more)

### Community 52 - "he.ts"
Cohesion: 0.16
Nodes (14): r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom (+6 more)

### Community 53 - "filters.ts"
Cohesion: 0.18
Nodes (14): BALCONY_FILTERS, CATEGORY_FILTERS, FLAG_FILTERS, ROOM_FILTERS, STORAGE_FILTERS, BALCONY_DIRECTIONS, BALCONY_ITEMS, CATEGORY_ITEMS (+6 more)

### Community 54 - "floorPlans.ts"
Cohesion: 0.22
Nodes (14): adjacentSheet(), apartmentsOnSheet(), AptKey, buildingsWithPlans(), coverageReport(), floorOnSheet(), ResolvedPlan, resolveSheet() (+6 more)

### Community 55 - "notes.mjs"
Cohesion: 0.26
Nodes (11): aptKey(), NoteReadOnlyError, planNoteChange(), positiveInt(), validateNoteChange(), APARTMENTS, apply(), locked() (+3 more)

### Community 56 - "ApartmentSheet.tsx"
Cohesion: 0.21
Nodes (12): categoryLabel(), ApartmentSheet(), SheetHeader(), readSheetParams(), useCloseSheet(), StarIcon(), StarButton(), StarButtonProps (+4 more)

### Community 57 - "plan-models/index.ts"
Cohesion: 0.18
Nodes (10): files, loadPlanModel(), MIRRORED, MODELLED, planModelSchema, pt, rect, room (+2 more)

### Community 58 - "golden.test.ts"
Cohesion: 0.21
Nodes (10): applyFilters(), countByBuilding(), matches(), sortApartments(), dataset, legacy, sorted(), LegacyFixture (+2 more)

### Community 59 - "search.ts"
Cohesion: 0.32
Nodes (8): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes, typeSuggestions(), TypeSearchInput(), controlClasses

### Community 60 - "filterSummary.ts"
Cohesion: 0.25
Nodes (8): DEFAULT_FILTERS, describeFilters(), describeSort(), describeSortLevel(), STORAGE_LABELS, SORT_PRESETS, SortLevel, SortSpec

### Community 61 - "lint-staged"
Cohesion: 0.67
Nodes (3): lint-staged, *.{js,mjs,json,css,md,yml,html}, *.{ts,tsx}

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `renderApp.tsx` to `SunControls.tsx`, `Workbook export (xlsx table, results, My List)`, `format.ts`, `Plan-model schema (Zod) & room checks`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `My List store & persistence`, `format.ts`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `sort.ts`, `stores.test.ts`, `Read API server (Hono)`, `ref_node_fs`, `notesStore.ts`, `ETL workbook transform`, `package.json`, `ui.test.tsx`, `filtersStore.ts`, `apartmentModel.ts`, `loadDataset.ts`, `manifest.ts`, `NotesTab.test.tsx`, `renderApp.tsx`, `panZoom.test.ts`, `pipeline.mjs`, `floorPlans.ts`, `notes.mjs`, `golden.test.ts`, `search.ts`, `filterSummary.ts`?**
  _High betweenness centrality (0.237) - this node is a cross-community bridge._
- **Should `debug.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Site map & selectors` to `SunControls.tsx`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `useUiStore`, `format.ts`, `sort.ts`, `ApartmentSheet.tsx`, `stores.test.ts`, `notesStore.ts`, `package.json`, `ui.test.tsx`, `Apartments page & building elevation`, `Runtime dependencies`, `ApartmentViewer.tsx`, `floor-plans/index.tsx`, `SchematicTab.tsx`, `selectors.ts`, `renderApp.tsx`, `panZoom.test.ts`, `filters.ts`, `ApartmentSheet.tsx`, `search.ts`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.06533646322378717 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-vector.mjs` to `debug.mjs`, `Plan build script & MySQL test runner`, `package.json`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11290322580645161 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._