# Graph Report - appartment_analyzer  (2026-11-30)

## Corpus Check
- 249 files · ~149,206 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1488 nodes · 4536 edges · 59 communities (58 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 49 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4c6644c0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- search.ts
- BuildingTab.tsx
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- notesStore.test.ts
- TypeScript configs
- myListStore.ts
- sort.ts
- vitest
- dataset.ts
- Data layer: logical schema & MySQL/memory adapters
- SchematicTab.tsx
- Apartment
- helpers.mjs
- 3D plan-model scene & furniture meshes
- npm scripts
- Dev dependencies (tooling, testing, PDF)
- filters.ts
- CI workflow
- ApartmentSheet.tsx
- types.ts
- app.mjs
- build.mjs
- run.mjs
- notesStore.ts
- ETL workbook transform
- ref_node_fs
- package.json
- InsightsTab.tsx
- domain/notes.ts
- routes.tsx
- he.ts
- useDataset
- extract-model.mjs
- Runtime dependencies
- ApartmentViewer.tsx
- debug.mjs
- ESLint config & layer rules
- FiltersPanel.tsx
- ApartmentSheet.test.tsx
- he.ts
- format.ts
- Playwright e2e
- parseWorkbook.ts
- Prettier config
- insights.ts
- Root tsconfig
- useUiStore
- main.tsx
- generate-legacy-fixtures.mjs
- extract-vector.mjs
- pipeline.mjs
- SunControls.tsx
- NotesTab.test.tsx
- furnish.mjs
- ApartmentSheet.test.tsx
- build-measured.mjs
- models.test.ts
- ui.test.tsx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 57 edges
2. `he` - 56 edges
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
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `UnitsTableProps` --references--> `Apartment`  [EXTRACTED]
  src/features/apartment-detail/UnitsTable.tsx → src/domain/types.ts
- `RowInput` --references--> `BalconyDirection`  [EXTRACTED]
  src/test/factories.ts → src/domain/types.ts
- `UnitTileProps` --references--> `Apartment`  [EXTRACTED]
  src/features/elevation/UnitTile.tsx → src/domain/types.ts

## Import Cycles
- None detected.

## Communities (59 total, 1 thin omitted)

### Community 0 - "search.ts"
Cohesion: 0.36
Nodes (7): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes, typeSuggestions(), TypeSearchInput()

### Community 1 - "BuildingTab.tsx"
Cohesion: 0.20
Nodes (16): m2(), sameFloorUnits(), samePlanUnits(), BuildingTab(), useOpenApartment(), UnitsTable(), UnitsTableProps, BuildingsTable() (+8 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.07
Nodes (51): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), ExportApartmentsInput, isoDate(), apartmentColumns(), ApartmentValue (+43 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.05
Nodes (76): BuildingPlansPage(), buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap (+68 more)

### Community 4 - "notesStore.test.ts"
Cohesion: 0.14
Nodes (8): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, DatabaseSourceInfo, datasetPayloadSchema, T5C

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.15
Nodes (17): zustand, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable(), SAVE_DELAY_MS, entrySchema (+9 more)

### Community 7 - "sort.ts"
Cohesion: 0.12
Nodes (26): noteHasValues(), addSortLevel(), BALCONY_ORDER, BaseSortField, Comparator, comparatorFor(), compareNullable(), comparePlanType() (+18 more)

### Community 8 - "vitest"
Cohesion: 0.14
Nodes (12): @testing-library/react, vitest, reset, walk, renderWithList(), HEADER, useMyListStore, currentLocation (+4 more)

### Community 9 - "dataset.ts"
Cohesion: 0.15
Nodes (20): ParsedWorkbook, computePeerComparisons(), BaseUnit, buildDataset(), compareBuildingIds(), computeBuildingStats(), parseStorage(), toBaseUnit() (+12 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.09
Nodes (44): ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql() (+36 more)

### Community 11 - "SchematicTab.tsx"
Cohesion: 0.12
Nodes (26): dirName(), DIRS, isOrientation(), ORIENTATIONS, PlanRoomsTable(), ModelState, PlanModelStage(), SchematicStage() (+18 more)

### Community 12 - "Apartment"
Cohesion: 0.22
Nodes (7): ApartmentCard, noteTags(), StarIcon(), Tag(), Tags(), StarButton(), StarButtonProps

### Community 13 - "helpers.mjs"
Cohesion: 0.12
Nodes (20): APARTMENTS_SHEET, SUMMARY_SHEET, xlsx(), expectedRead(), extractedFrom(), FIXTURE_BALCONIES, FIXTURE_RAMP, LOADED_AT (+12 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.13
Nodes (28): three, PlanFurniture, PlanSide, addEnvironment(), addNorthMarker(), applyNeutralLight(), buildApartmentModel(), makeLabel() (+20 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (27): devDependencies, eslint-import-resolver-typescript@^4.4.5, lint-staged@^17.6.2, mysql2@^3.24.6, @napi-rs/canvas@^1.2.1, prettier@^3.10.1, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0 (+19 more)

### Community 17 - "filters.ts"
Cohesion: 0.11
Nodes (32): CATEGORY_FILTERS, CategoryFilter, countByBuilding(), DEFAULT_FILTERS, Filters, FlagFilter, matches(), matchesRooms() (+24 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.17
Nodes (21): ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readPlanParams(), readSheetParams() (+13 more)

### Community 20 - "types.ts"
Cohesion: 0.14
Nodes (13): ComparableUnit, MIN_PLAN_GROUP, DELTA_THRESHOLD, ApartmentKind, PeerComparison, PriceCategory, StorageFloor, Cell() (+5 more)

### Community 21 - "app.mjs"
Cohesion: 0.17
Nodes (14): positiveInt(), validateNoteChange(), toDatasetPayload(), createApp(), dataset(), notes(), etagOf(), message() (+6 more)

### Community 22 - "build.mjs"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 23 - "run.mjs"
Cohesion: 0.13
Nodes (21): ABOVE_RAMP_VALUES, applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS, buildingHeightOf(), HIGH_RISE, setComputedNotes(), applyGardenApartmentNotes() (+13 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.07
Nodes (59): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentNoteDisplays() (+51 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.19
Nodes (20): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+12 more)

### Community 26 - "ref_node_fs"
Cohesion: 0.08
Nodes (16): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_RAMP, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), outDir, root (+8 more)

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (20): description, eslint@^9.39.5, husky@^9.1.7, jsdom@^31.0.1, @types/react-dom@^19.3.0, @types/three@^0.187.0, engines, node (+12 more)

### Community 28 - "InsightsTab.tsx"
Cohesion: 0.29
Nodes (12): fmt(), money(), gaugePosition(), getInsights(), outdoorName(), InsightsTab(), PriceGauge(), getGaugeLabels() (+4 more)

### Community 29 - "domain/notes.ts"
Cohesion: 0.15
Nodes (22): describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel(), sortFieldLabel(), STORAGE_LABELS (+14 more)

### Community 30 - "routes.tsx"
Cohesion: 0.44
Nodes (6): react-router, @testing-library/user-event, App(), Providers(), AppRoutes(), startApp()

### Community 31 - "he.ts"
Cohesion: 0.18
Nodes (10): NotFoundPage(), r1(), RoomsTable(), UnitTileProps, NoPlanNotice(), BuildingHotspotProps, APARTMENT_HEAD, he (+2 more)

### Community 32 - "useDataset"
Cohesion: 0.29
Nodes (10): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, BuildingHotspot(), HighlightedSiteMap(), SiteImage(), SiteMap() (+2 more)

### Community 33 - "extract-model.mjs"
Cohesion: 0.25
Nodes (12): @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles(), renderMask() (+4 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.09
Nodes (22): dependencies, hono@^4.13.23, @hono/node-server@^2.1.11, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1 (+14 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.15
Nodes (22): Orientation, hitsWall(), PlanModel, startPoint(), ApartmentModel, disposeModel(), LIGHT_SCALE, ApartmentViewer() (+14 more)

### Community 36 - "debug.mjs"
Cohesion: 0.15
Nodes (19): pdfjs-dist@^6.5.438, pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS (+11 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.11
Nodes (28): react, ApartmentsPage(), applyFilters(), BALCONY_FILTERS, FLAG_FILTERS, isPreferredViewKey(), PREFERRED_VIEW_KEYS, preferredViewOf() (+20 more)

### Community 39 - "ApartmentSheet.test.tsx"
Cohesion: 0.22
Nodes (11): DataGate(), load(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), DatasetStatus, DataSource, EMPTY_DATASET (+3 more)

### Community 40 - "he.ts"
Cohesion: 0.33
Nodes (7): ApartmentLink(), PlanLink(), ExportButton(), MyListItem(), MyListItemProps, MyListPage(), ListHead()

### Community 41 - "format.ts"
Cohesion: 0.47
Nodes (8): categoryLabel(), kindLabel(), outdoorLabel(), pct(), storageLevelLabel(), CardTag, cardTags(), TagTone

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 43 - "parseWorkbook.ts"
Cohesion: 0.26
Nodes (10): APARTMENTS_SHEET, coerceRow(), num(), parseWorkbook(), rowsFromMatrix(), WorkbookError, zeroIfNaN(), GOOD (+2 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "insights.ts"
Cohesion: 0.15
Nodes (17): bottomFloorRule(), Insight, INSIGHT_RULES, InsightContext, InsightRule, InsightTone, LARGE_OUTDOOR_RATIO, outdoorRule() (+9 more)

### Community 47 - "useUiStore"
Cohesion: 0.16
Nodes (17): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), safeStorage (+9 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 49 - "generate-legacy-fixtures.mjs"
Cohesion: 0.14
Nodes (11): app, bootAt, context, data, dest, elements, harness, html (+3 more)

### Community 50 - "extract-vector.mjs"
Cohesion: 0.21
Nodes (13): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+5 more)

### Community 51 - "pipeline.mjs"
Cohesion: 0.12
Nodes (31): ABOVE_RAMP_CODE, applyAboveRampNotes(), cell(), parseRampBuffer(), parseRampWorkbook(), RAMP_HEADERS, readRampFile(), YES_NO (+23 more)

### Community 52 - "SunControls.tsx"
Cohesion: 0.11
Nodes (25): mod(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom (+17 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 55 - "ApartmentSheet.test.tsx"
Cohesion: 0.27
Nodes (8): planRows(), switchToUnmodelledApartment(), switchToUnmodelledApartment(), dataset(), row(), LegacyFixture, legacyFixture(), LegacyUnit

### Community 56 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 57 - "models.test.ts"
Cohesion: 0.07
Nodes (40): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+32 more)

### Community 58 - "ui.test.tsx"
Cohesion: 0.27
Nodes (4): downloadBlob(), ErrorBoundary, Props, Single()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `search.ts`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `notesStore.test.ts`, `myListStore.ts`, `sort.ts`, `dataset.ts`, `Data layer: logical schema & MySQL/memory adapters`, `helpers.mjs`, `3D plan-model scene & furniture meshes`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `app.mjs`, `run.mjs`, `notesStore.ts`, `ref_node_fs`, `package.json`, `domain/notes.ts`, `routes.tsx`, `ApartmentViewer.tsx`, `ApartmentSheet.test.tsx`, `format.ts`, `parseWorkbook.ts`, `insights.ts`, `pipeline.mjs`, `SunControls.tsx`, `NotesTab.test.tsx`, `ApartmentSheet.test.tsx`, `models.test.ts`, `ui.test.tsx`?**
  _High betweenness centrality (0.253) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.07390873015873016 - nodes in this community are weakly interconnected._
- **Why does `react` connect `FiltersPanel.tsx` to `search.ts`, `BuildingTab.tsx`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `vitest`, `SchematicTab.tsx`, `Apartment`, `ApartmentSheet.tsx`, `types.ts`, `notesStore.ts`, `package.json`, `domain/notes.ts`, `routes.tsx`, `he.ts`, `useDataset`, `Runtime dependencies`, `ApartmentViewer.tsx`, `ApartmentSheet.test.tsx`, `parseWorkbook.ts`, `useUiStore`, `main.tsx`, `SunControls.tsx`, `ui.test.tsx`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05491268672417421 - nodes in this community are weakly interconnected._
- **Why does `Apartment` connect `Workbook export (xlsx table, results, My List)` to `search.ts`, `BuildingTab.tsx`, `PlanBrowser.tsx`, `sort.ts`, `dataset.ts`, `SchematicTab.tsx`, `Apartment`, `3D plan-model scene & furniture meshes`, `filters.ts`, `ApartmentSheet.tsx`, `types.ts`, `notesStore.ts`, `InsightsTab.tsx`, `he.ts`, `ApartmentViewer.tsx`, `FiltersPanel.tsx`, `he.ts`, `format.ts`, `insights.ts`, `SunControls.tsx`, `models.test.ts`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `notesStore.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14035087719298245 - nodes in this community are weakly interconnected._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._