# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 233 files · ~135,418 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 1)

## Summary
- 1366 nodes · 4050 edges · 59 communities (56 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9b3cfa7c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- debug.mjs
- useUiStore
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- format.ts
- TypeScript configs
- renderApp.tsx
- useUiStore
- Plan-model schema (Zod) & room checks
- types.ts
- Data layer: logical schema & MySQL/memory adapters
- SchematicTab.tsx
- format.ts
- app.test.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- sort.ts
- CI workflow
- ApartmentSheet.tsx
- actions.ts
- Read API server (Hono)
- ref_node_fs
- BuildingTab.tsx
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- extract-vector.mjs
- ApartmentList.tsx
- filtersStore.ts
- BuildingElevation.tsx
- Site map & selectors
- apartmentModel.ts
- Runtime dependencies
- ApartmentViewer.tsx
- extract-vector.mjs
- ESLint config & layer rules
- selectors.ts
- stores.test.ts
- furnish.mjs
- Playwright e2e
- build-measured.mjs
- Prettier config
- NotesTab.test.tsx
- Root tsconfig
- selectors.ts
- main.tsx
- Grid
- pipeline.mjs
- he.ts
- filters.ts
- notes.mjs
- Content.tsx
- models.test.ts
- vitest
- search.ts
- filterSummary.ts
- @types/node@^24.19.4

## God Nodes (most connected - your core abstractions)
1. `he` - 52 edges
2. `vitest` - 50 edges
3. `Apartment` - 44 edges
4. `react` - 37 edges
5. `useFiltersStore` - 33 edges
6. `useDataset()` - 32 edges
7. `cx()` - 29 edges
8. `scripts` - 26 edges
9. `useUiStore` - 26 edges
10. `m2()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `UnitTileProps` --references--> `Apartment`  [EXTRACTED]
  src/features/elevation/UnitTile.tsx → src/domain/types.ts
- `RowInput` --references--> `BalconyDirection`  [EXTRACTED]
  src/test/factories.ts → src/domain/types.ts
- `memory()` --calls--> `createTarget()`  [EXTRACTED]
  data/etls/__tests__/pipeline.test.mjs → data/layer/adapters/index.mjs

## Import Cycles
- None detected.

## Communities (59 total, 3 thin omitted)

### Community 0 - "debug.mjs"
Cohesion: 0.16
Nodes (18): pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS, DISK (+10 more)

### Community 1 - "useUiStore"
Cohesion: 0.18
Nodes (16): APARTMENTS_SHEET, coerceRow(), num(), ParsedWorkbook, parseWorkbook(), rowsFromMatrix(), WorkbookError, zeroIfNaN() (+8 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.08
Nodes (47): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), ExportApartmentsInput, isoDate(), apartmentColumns(), ApartmentValue (+39 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.05
Nodes (77): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+69 more)

### Community 4 - "format.ts"
Cohesion: 0.13
Nodes (18): bottomFloorRule(), DELTA_THRESHOLD, Insight, INSIGHT_RULES, InsightContext, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO (+10 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "renderApp.tsx"
Cohesion: 0.14
Nodes (13): @testing-library/react, App(), Providers(), AppRoutes(), startApp(), renderWithList(), HEADER, useMyListStore (+5 more)

### Community 7 - "useUiStore"
Cohesion: 0.36
Nodes (8): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount()

### Community 8 - "Plan-model schema (Zod) & room checks"
Cohesion: 0.14
Nodes (22): COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue, ModelMethod, modelSize() (+14 more)

### Community 9 - "types.ts"
Cohesion: 0.17
Nodes (18): ComparableUnit, computePeerComparisons(), MIN_PLAN_GROUP, BaseUnit, buildDataset(), compareBuildingIds(), computeBuildingStats(), parseStorage() (+10 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.12
Nodes (33): ALL_TABLES, addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql(), defaultSql() (+25 more)

### Community 11 - "SchematicTab.tsx"
Cohesion: 0.06
Nodes (53): zustand, mod(), dirName(), DIRS, isOrientation(), Orientation, ORIENTATIONS, formatSolarHour() (+45 more)

### Community 12 - "format.ts"
Cohesion: 0.27
Nodes (17): categoryLabel(), floorLabel(), floorName(), fmt(), kindLabel(), m2(), money(), outdoorLabel() (+9 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.15
Nodes (17): APARTMENTS_SHEET, SUMMARY_SHEET, expectedRead(), extractedFrom(), FIXTURE_BALCONIES, FIXTURE_WORKBOOK, LOADED_AT, realLoadSet() (+9 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.15
Nodes (21): PlanFurniture, PlanSide, addSplit(), boxGeo(), Bucket, buildFurniture(), buildPlanModelScene(), CLEAR_H (+13 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (26): devDependencies, eslint-import-resolver-typescript@^4.4.5, jsdom@^31.0.1, mysql2@^3.24.6, pdfjs-dist@^6.5.438, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3 (+18 more)

### Community 17 - "sort.ts"
Cohesion: 0.15
Nodes (23): BALCONY_ORDER, Comparator, comparatorFor(), compareNullable(), comparePlanType(), compareStrings(), DEFAULT_SORT, isSortField() (+15 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.15
Nodes (20): ApartmentSheet(), ApartmentLink(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams(), SheetExtras (+12 more)

### Community 20 - "actions.ts"
Cohesion: 0.13
Nodes (17): DataGate(), load(), DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, DatabaseSourceInfo (+9 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.13
Nodes (19): adapterNames(), ADAPTERS, createTarget(), positiveInt(), validateNoteChange(), toDatasetPayload(), @hono/node-server@^2.1.11, @hono/node-server (+11 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.05
Nodes (29): DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), config, file, started, { values, positionals } (+21 more)

### Community 23 - "BuildingTab.tsx"
Cohesion: 0.42
Nodes (6): sameFloorUnits(), samePlanUnits(), BuildingTab(), useOpenApartment(), UnitsTable(), TwoColumns()

### Community 24 - "notesStore.ts"
Cohesion: 0.09
Nodes (46): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentsOfType() (+38 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.21
Nodes (19): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+11 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (20): description, eslint@^9.39.5, husky@^9.1.7, lint-staged@^17.6.2, prettier@^3.10.1, typescript@~6.0.3, engines, node (+12 more)

### Community 28 - "extract-vector.mjs"
Cohesion: 0.31
Nodes (12): @napi-rs/canvas@^1.2.1, @napi-rs/canvas, distance(), extract(), label(), main(), rectangles(), renderMask() (+4 more)

### Community 29 - "ApartmentList.tsx"
Cohesion: 0.22
Nodes (10): ApartmentsPage(), ApartmentList(), Field(), FiltersPanel(), NumberInput(), downloadBlob(), Button(), ExportButton() (+2 more)

### Community 30 - "filtersStore.ts"
Cohesion: 0.30
Nodes (11): parseBudgetInput(), parseFloorInput(), pickSingleBuilding(), toggleIn(), addSortLevel(), moveSortLevel(), removeSortLevel(), setSortLevelField() (+3 more)

### Community 31 - "BuildingElevation.tsx"
Cohesion: 0.31
Nodes (7): unitsOnFloor(), BuildingElevation(), BuildingElevationProps, UnitTile(), UnitTileProps, Swatch(), useMyListIds()

### Community 32 - "Site map & selectors"
Cohesion: 0.25
Nodes (11): react, SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), BuildingHotspotProps, HighlightedSiteMap() (+3 more)

### Community 33 - "apartmentModel.ts"
Cohesion: 0.22
Nodes (12): three, addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun(), buildApartmentModel(), LIGHT_SCALE, makeLabel() (+4 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1 (+12 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.23
Nodes (16): hitsWall(), PlanModel, startPoint(), ApartmentModel, disposeModel(), ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable() (+8 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.21
Nodes (13): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+5 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "selectors.ts"
Cohesion: 0.31
Nodes (7): applyFilters(), countByBuilding(), matches(), d, [ground, mid, pent], useFilteredApartments(), useMatchCountsByBuilding()

### Community 39 - "stores.test.ts"
Cohesion: 0.22
Nodes (6): EMPTY_DATASET, PAGE_SIZE, DB_SOURCE, Toast, TOAST_MS, UiState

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

### Community 45 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 47 - "selectors.ts"
Cohesion: 0.18
Nodes (17): react-router, BuildingPlansPage(), NotFoundPage(), ExportButton(), MyListPage(), BuildingsTable(), loadedAtLabel(), ProjectDataPage() (+9 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 51 - "pipeline.mjs"
Cohesion: 0.26
Nodes (10): applyBalconyDirections(), BALCONY_HEADERS, DIRECTIONS, parseBalconyCsv(), readBalconyFile(), splitCsvLine(), extractFile(), extractWorkbook() (+2 more)

### Community 52 - "he.ts"
Cohesion: 0.13
Nodes (17): ListRow, r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey() (+9 more)

### Community 53 - "filters.ts"
Cohesion: 0.14
Nodes (20): BALCONY_FILTERS, CATEGORY_FILTERS, CategoryFilter, Filters, FLAG_FILTERS, FlagFilter, ROOM_FILTERS, RoomsFilter (+12 more)

### Community 55 - "notes.mjs"
Cohesion: 0.25
Nodes (11): createMemoryTarget(), aptKey(), effectiveNotes(), NoteReadOnlyError, planNoteChange(), APARTMENTS, apply(), locked() (+3 more)

### Community 56 - "Content.tsx"
Cohesion: 0.19
Nodes (16): gaugePosition(), getInsights(), InsightsTab(), PriceGauge(), ApartmentCard, StarIcon(), cx(), Fact() (+8 more)

### Community 57 - "models.test.ts"
Cohesion: 0.11
Nodes (18): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+10 more)

### Community 58 - "vitest"
Cohesion: 0.17
Nodes (14): vitest, switchToUnmodelledApartment(), reset, switchToUnmodelledApartment(), walk, ChipGroup(), Single(), dataset() (+6 more)

### Community 59 - "search.ts"
Cohesion: 0.32
Nodes (8): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes, typeSuggestions(), TypeSearchInput(), controlClasses

### Community 60 - "filterSummary.ts"
Cohesion: 0.20
Nodes (10): DEFAULT_FILTERS, describeFilters(), describeSort(), describeSortLevel(), STORAGE_LABELS, SORT_PRESETS, SortKey, SortLevel (+2 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `useUiStore`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `renderApp.tsx`, `Plan-model schema (Zod) & room checks`, `Data layer: logical schema & MySQL/memory adapters`, `SchematicTab.tsx`, `format.ts`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `sort.ts`, `actions.ts`, `Read API server (Hono)`, `ref_node_fs`, `notesStore.ts`, `package.json`, `apartmentModel.ts`, `selectors.ts`, `stores.test.ts`, `NotesTab.test.tsx`, `pipeline.mjs`, `notes.mjs`, `models.test.ts`, `search.ts`, `filterSummary.ts`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.07966101694915254 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Site map & selectors` to `useUiStore`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `renderApp.tsx`, `useUiStore`, `SchematicTab.tsx`, `sort.ts`, `ApartmentSheet.tsx`, `actions.ts`, `notesStore.ts`, `package.json`, `ApartmentList.tsx`, `BuildingElevation.tsx`, `Runtime dependencies`, `ApartmentViewer.tsx`, `selectors.ts`, `main.tsx`, `filters.ts`, `Content.tsx`, `vitest`, `search.ts`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.051515151515151514 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `Dev dependencies (tooling, testing, PDF)` to `ESLint config & layer rules`, `Playwright e2e`, `package.json`, `extract-vector.mjs`, `@types/node@^24.19.4`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1341991341991342 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._