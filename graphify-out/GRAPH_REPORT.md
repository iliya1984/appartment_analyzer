# Graph Report - appartment_analyzer  (2026-11-29)

## Corpus Check
- 238 files · ~140,534 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1393 nodes · 4139 edges · 57 communities (54 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 47 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `459f1a47`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- debug.mjs
- ProjectDataPage.tsx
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
- ApartmentCard.tsx
- app.test.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- filters.ts
- CI workflow
- ApartmentSheet.tsx
- apartmentModel.ts
- Read API server (Hono)
- ref_node_fs
- airDirections.mjs
- notesStore.ts
- ETL workbook transform
- Plan build script & MySQL test runner
- package.json
- extract-vector.mjs
- react
- renderApp.tsx
- MyListItem.tsx
- Site map & selectors
- run.mjs
- Runtime dependencies
- ApartmentViewer.tsx
- extract-vector.mjs
- ESLint config & layer rules
- FiltersPanel.tsx
- stores.test.ts
- furnish.mjs
- format.ts
- Playwright e2e
- build-measured.mjs
- Prettier config
- BuildingTab.tsx
- Root tsconfig
- useUiStore
- main.tsx
- Grid
- ApartmentsPage.test.tsx
- pipeline.mjs
- he.ts
- NotesTab.test.tsx
- search.ts
- Content.tsx
- models.test.ts

## God Nodes (most connected - your core abstractions)
1. `he` - 52 edges
2. `vitest` - 52 edges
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
- `parseAirDirectionsCsv()` --indirect_call--> `normLabel()`  [INFERRED]
  data/etls/core/airDirections.mjs → data/etls/core/transform.mjs
- `parseBalconyCsv()` --indirect_call--> `normLabel()`  [INFERRED]
  data/etls/core/balconies.mjs → data/etls/core/transform.mjs
- `createRepository()` --calls--> `toDatasetPayload()`  [EXTRACTED]
  server/repository.mjs → data/layer/rawRows.mjs
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs

## Import Cycles
- None detected.

## Communities (57 total, 3 thin omitted)

### Community 0 - "debug.mjs"
Cohesion: 0.15
Nodes (19): pdfjs-dist@^6.5.438, pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS (+11 more)

### Community 1 - "ProjectDataPage.tsx"
Cohesion: 0.46
Nodes (6): BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo(), WorkbookUpload(), TableScroll()

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.06
Nodes (60): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), ExportApartmentsInput, isoDate(), apartmentColumns(), ApartmentValue (+52 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.05
Nodes (82): BuildingPlansPage(), buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap (+74 more)

### Community 4 - "format.ts"
Cohesion: 0.16
Nodes (14): bottomFloorRule(), DELTA_THRESHOLD, Insight, INSIGHT_RULES, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO, outdoorRule() (+6 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.13
Nodes (18): zustand, safeStorage, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable(), SAVE_DELAY_MS (+10 more)

### Community 7 - "sort.ts"
Cohesion: 0.13
Nodes (26): addSortLevel(), BALCONY_ORDER, Comparator, comparatorFor(), compareNullable(), comparePlanType(), compareStrings(), isSortField() (+18 more)

### Community 8 - "vitest"
Cohesion: 0.16
Nodes (13): @testing-library/react, vitest, planRows(), switchToUnmodelledApartment(), reset, switchToUnmodelledApartment(), walk, renderWithList() (+5 more)

### Community 9 - "types.ts"
Cohesion: 0.11
Nodes (34): DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, ComparableUnit, computePeerComparisons(), MIN_PLAN_GROUP, BaseUnit (+26 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.09
Nodes (44): ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql() (+36 more)

### Community 11 - "golden.test.ts"
Cohesion: 0.09
Nodes (37): mod(), dirName(), DIRS, isOrientation(), ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS (+29 more)

### Community 12 - "ApartmentCard.tsx"
Cohesion: 0.21
Nodes (11): fmt(), money(), getGaugeLabels(), getKpis(), ApartmentCard, ApartmentCardProps, StarIcon(), Tag() (+3 more)

### Community 13 - "app.test.mjs"
Cohesion: 0.18
Nodes (14): APARTMENTS_SHEET, SUMMARY_SHEET, expectedRead(), extractedFrom(), FIXTURE_BALCONIES, FIXTURE_WORKBOOK, LOADED_AT, realLoadSet() (+6 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.14
Nodes (22): PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket, buildFurniture(), buildPlanModelScene() (+14 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (27): devDependencies, eslint@^9.39.5, lint-staged@^17.6.2, mysql2@^3.24.6, prettier@^3.10.1, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3 (+19 more)

### Community 17 - "filters.ts"
Cohesion: 0.13
Nodes (26): CATEGORY_FILTERS, CategoryFilter, DEFAULT_FILTERS, Filters, FlagFilter, parseBudgetInput(), parseFloorInput(), pickSingleBuilding() (+18 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.16
Nodes (19): ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams(), SheetExtras (+11 more)

### Community 20 - "apartmentModel.ts"
Cohesion: 0.15
Nodes (19): three, hitsWall(), startPoint(), addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun(), buildApartmentModel() (+11 more)

### Community 21 - "Read API server (Hono)"
Cohesion: 0.12
Nodes (18): positiveInt(), validateNoteChange(), toDatasetPayload(), @hono/node-server@^2.1.11, @hono/node-server, createApp(), dataset(), notes() (+10 more)

### Community 22 - "ref_node_fs"
Cohesion: 0.07
Nodes (19): outDir, root, viewports, dist, html, initial, app, bootAt (+11 more)

### Community 23 - "airDirections.mjs"
Cohesion: 0.15
Nodes (13): AIR_COLUMNS, AIR_DIRECTIONS_CODE, AIR_HEADERS, applyAirDirectionNotes(), YES_NO, setComputedNotes(), applyViewTypeNotes(), HIGH_RISE (+5 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.09
Nodes (47): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentsOfType() (+39 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.17
Nodes (21): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+13 more)

### Community 26 - "Plan build script & MySQL test runner"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (20): description, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, @vitejs/plugin-react@^6.3.0, @vitest/coverage-v8@^5.1.2, engines, node (+12 more)

### Community 28 - "extract-vector.mjs"
Cohesion: 0.30
Nodes (13): @napi-rs/canvas@^1.2.1, @napi-rs/canvas, distance(), extract(), label(), main(), rectangles(), renderMask() (+5 more)

### Community 29 - "react"
Cohesion: 0.14
Nodes (18): react, ApartmentsPage(), describeFilters(), describeSort(), describeSortLevel(), STORAGE_LABELS, unitsOnFloor(), SortLevel (+10 more)

### Community 30 - "renderApp.tsx"
Cohesion: 0.22
Nodes (9): react-router, App(), NotFoundPage(), Providers(), AppRoutes(), startApp(), HEADER, LocationProbe() (+1 more)

### Community 31 - "MyListItem.tsx"
Cohesion: 0.28
Nodes (8): ApartmentLink(), PlanLink(), ExportButton(), MyListItem(), MyListItemProps, MyListPage(), PlanIcon(), ListHead()

### Community 32 - "Site map & selectors"
Cohesion: 0.21
Nodes (15): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, applyFilters(), countByBuilding(), BuildingHotspot(), BuildingHotspotProps (+7 more)

### Community 33 - "run.mjs"
Cohesion: 0.14
Nodes (15): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), VIEW_TYPE_CODE, config, file (+7 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1 (+12 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.30
Nodes (12): Orientation, PlanModel, ApartmentModel, ApartmentViewerProps, SceneHandle, SceneOptions, ViewMode, ApartmentViewer() (+4 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.19
Nodes (12): checkImage(), DEBUG_DIR, HEIGHTS, main(), nb4(), OUT_DIR, regionAt(), ROOT (+4 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.17
Nodes (14): BALCONY_FILTERS, FLAG_FILTERS, typeSuggestions(), BALCONY_ITEMS, CATEGORY_ITEMS, Field(), FiltersPanel(), FLAG_ITEMS (+6 more)

### Community 39 - "stores.test.ts"
Cohesion: 0.21
Nodes (9): DataGate(), load(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), EMPTY_DATASET, useDatasetStore, DB_SOURCE (+1 more)

### Community 40 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 41 - "format.ts"
Cohesion: 0.36
Nodes (11): categoryLabel(), floorLabel(), floorName(), kindLabel(), outdoorLabel(), pct(), storageLevelLabel(), PriceCategory (+3 more)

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
Cohesion: 0.26
Nodes (9): m2(), sameFloorUnits(), samePlanUnits(), BuildingTab(), UnitsTable(), UnitsTableProps, buildingPlansPath(), tableClasses (+1 more)

### Community 47 - "useUiStore"
Cohesion: 0.22
Nodes (13): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListStore (+5 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 51 - "pipeline.mjs"
Cohesion: 0.23
Nodes (13): applyAirDirections(), parseAirDirectionsCsv(), readAirDirectionsFile(), applyBalconyDirections(), BALCONY_HEADERS, DIRECTIONS, parseBalconyCsv(), readBalconyFile() (+5 more)

### Community 52 - "he.ts"
Cohesion: 0.18
Nodes (13): r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom (+5 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "search.ts"
Cohesion: 0.62
Nodes (5): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes

### Community 56 - "Content.tsx"
Cohesion: 0.31
Nodes (10): gaugePosition(), getInsights(), outdoorName(), InsightsTab(), PriceGauge(), Fact(), Facts(), Kpi() (+2 more)

### Community 57 - "models.test.ts"
Cohesion: 0.07
Nodes (41): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+33 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `format.ts`, `myListStore.ts`, `sort.ts`, `types.ts`, `Data layer: logical schema & MySQL/memory adapters`, `golden.test.ts`, `app.test.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `apartmentModel.ts`, `Read API server (Hono)`, `ref_node_fs`, `airDirections.mjs`, `notesStore.ts`, `package.json`, `renderApp.tsx`, `stores.test.ts`, `format.ts`, `ApartmentsPage.test.tsx`, `pipeline.mjs`, `NotesTab.test.tsx`, `search.ts`, `models.test.ts`?**
  _High betweenness centrality (0.263) - this node is a cross-community bridge._
- **Should `debug.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.14624505928853754 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `Site map & selectors`, `Runtime dependencies`, `PlanBrowser.tsx`, `Workbook export (xlsx table, results, My List)`, `ApartmentViewer.tsx`, `FiltersPanel.tsx`, `stores.test.ts`, `sort.ts`, `vitest`, `golden.test.ts`, `ApartmentCard.tsx`, `useUiStore`, `main.tsx`, `ApartmentSheet.tsx`, `notesStore.ts`, `Content.tsx`, `package.json`, `renderApp.tsx`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.058747160012982795 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-vector.mjs` to `debug.mjs`, `Plan build script & MySQL test runner`, `package.json`, `extract-vector.mjs`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.051138294257560314 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._