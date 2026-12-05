# Graph Report - appartment_analyzer  (2026-12-05)

## Corpus Check
- 256 files · ~152,189 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1516 nodes · 4622 edges · 61 communities (60 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 49 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8c9886b0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- search.ts
- BuildingTab.tsx
- exportMyList.ts
- PlanBrowser.tsx
- apartmentModel.ts
- TypeScript configs
- myListStore.ts
- sort.ts
- vitest
- dataset.ts
- Data layer: logical schema & MySQL/memory adapters
- SchematicTab.tsx
- Apartment
- parseWorkbook.ts
- 3D plan-model scene & furniture meshes
- npm scripts
- generate-legacy-fixtures.mjs
- filters.ts
- CI workflow
- ApartmentSheet.tsx
- FiltersPanel.tsx
- notes.mjs
- build.mjs
- run.mjs
- notesStore.ts
- ETL workbook transform
- app.test.mjs
- package.json
- domain/preferredViews.ts
- domain/notes.ts
- plan-models/index.ts
- ApartmentsPage.test.tsx
- ApartmentList.tsx
- extract-model.mjs
- Runtime dependencies
- ApartmentViewer.tsx
- debug.mjs
- ESLint config & layer rules
- he.ts
- stores.test.ts
- BuildingElevation.tsx
- notesStore.test.ts
- Playwright e2e
- exportTable.ts
- Prettier config
- format.ts
- Root tsconfig
- uiStore.ts
- extract-vector.mjs
- furnish.mjs
- DataGate.test.tsx
- pipeline.mjs
- schematic.ts
- NotesTab.test.tsx
- ChipGroup.tsx
- build-measured.mjs
- exportApartments.test.ts
- models.test.ts
- etls/config.mjs
- exportMyList.test.ts
- PlanModel

## God Nodes (most connected - your core abstractions)
1. `vitest` - 60 edges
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
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs
- `openNotes()` --calls--> `renderApp()`  [EXTRACTED]
  src/features/apartment-notes/__tests__/NotesTab.test.tsx → src/test/renderApp.tsx
- `ListRow` --references--> `Apartment`  [EXTRACTED]
  src/data/workbook/exportMyList.ts → src/domain/types.ts

## Import Cycles
- None detected.

## Communities (61 total, 1 thin omitted)

### Community 0 - "search.ts"
Cohesion: 0.36
Nodes (7): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes, typeSuggestions(), TypeSearchInput()

### Community 1 - "BuildingTab.tsx"
Cohesion: 0.24
Nodes (12): m2(), sameFloorUnits(), samePlanUnits(), BuildingTab(), useOpenApartment(), UnitsTable(), NoPlanNotice(), Button() (+4 more)

### Community 2 - "exportMyList.ts"
Cohesion: 0.19
Nodes (19): buildResultsTable(), ExportApartmentsInput, apartmentColumns(), ApartmentValue, balconyColumns(), noteColumns(), VALUES, apartmentOf() (+11 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.06
Nodes (66): BuildingPlansPage(), buildManifest(), generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+58 more)

### Community 4 - "apartmentModel.ts"
Cohesion: 0.20
Nodes (17): three, hitsWall(), startPoint(), addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun(), buildApartmentModel() (+9 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.13
Nodes (19): zustand, Orientation, safeStorage, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable() (+11 more)

### Community 7 - "sort.ts"
Cohesion: 0.10
Nodes (32): sortLevelSchema, addSortLevel(), BALCONY_ORDER, BaseSortField, Comparator, comparatorFor(), compareNullable(), comparePlanType() (+24 more)

### Community 8 - "vitest"
Cohesion: 0.16
Nodes (11): @testing-library/react, vitest, reset, walk, renderWithList(), HEADER, currentLocation, LocationProbe() (+3 more)

### Community 9 - "dataset.ts"
Cohesion: 0.17
Nodes (18): computePeerComparisons(), BaseUnit, buildDataset(), compareBuildingIds(), computeBuildingStats(), parseStorage(), toBaseUnit(), toKind() (+10 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.13
Nodes (31): ALL_TABLES, addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements(), createTableSql(), defaultSql() (+23 more)

### Community 11 - "SchematicTab.tsx"
Cohesion: 0.11
Nodes (31): mod(), dirName(), DIRS, isOrientation(), ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS (+23 more)

### Community 12 - "Apartment"
Cohesion: 0.12
Nodes (22): Apartment, UnitsTableProps, ApartmentCard, ApartmentCardProps, ApartmentTable(), ApartmentTableProps, Cell(), Row (+14 more)

### Community 13 - "parseWorkbook.ts"
Cohesion: 0.14
Nodes (18): APARTMENTS_SHEET, coerceRow(), num(), ParsedWorkbook, parseWorkbook(), rowsFromMatrix(), WorkbookError, zeroIfNaN() (+10 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.14
Nodes (22): PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket, buildFurniture(), buildPlanModelScene() (+14 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "generate-legacy-fixtures.mjs"
Cohesion: 0.10
Nodes (15): vite@^8.4.0, @vitejs/plugin-react@^6.3.0, vite, @vitejs/plugin-react, app, bootAt, context, data (+7 more)

### Community 17 - "filters.ts"
Cohesion: 0.15
Nodes (26): applyFilters(), CategoryFilter, countByBuilding(), Filters, FlagFilter, matches(), matchesRooms(), parseBudgetInput() (+18 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.16
Nodes (23): categoryLabel(), ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readPlanParams() (+15 more)

### Community 20 - "FiltersPanel.tsx"
Cohesion: 0.15
Nodes (17): BALCONY_FILTERS, CATEGORY_FILTERS, FLAG_FILTERS, compareFilterValues(), noteFilterOptions(), isSortKey(), BALCONY_ITEMS, CATEGORY_ITEMS (+9 more)

### Community 21 - "notes.mjs"
Cohesion: 0.13
Nodes (22): createMemoryTarget(), aptKey(), effectiveNotes(), NoteNotFoundError, NoteReadOnlyError, planNoteChange(), positiveInt(), validateNoteChange() (+14 more)

### Community 22 - "build.mjs"
Cohesion: 0.11
Nodes (16): { status }, vitest, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR (+8 more)

### Community 23 - "run.mjs"
Cohesion: 0.12
Nodes (22): ABOVE_RAMP_VALUES, applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS, buildingHeightOf(), HIGH_RISE, setComputedNotes(), applyGardenApartmentNotes() (+14 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.09
Nodes (53): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentNoteDisplays() (+45 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.11
Nodes (31): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+23 more)

### Community 26 - "app.test.mjs"
Cohesion: 0.08
Nodes (23): APARTMENTS_SHEET, xlsx(), workbookBuffer(), memory(), adapterNames(), ADAPTERS, createTarget(), NOTE_KINDS (+15 more)

### Community 27 - "package.json"
Cohesion: 0.06
Nodes (44): description, devDependencies, eslint@^9.39.5, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, lint-staged@^17.6.2, mysql2@^3.24.6 (+36 more)

### Community 28 - "domain/preferredViews.ts"
Cohesion: 0.13
Nodes (15): DEFAULT_FILTERS, ROOM_FILTERS, describe(), fileSchema, FLAGS, ParsedPreferredViews, parsePreferredViews(), PreferredView (+7 more)

### Community 29 - "domain/notes.ts"
Cohesion: 0.21
Nodes (14): describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel(), sortFieldLabel(), STORAGE_LABELS (+6 more)

### Community 30 - "plan-models/index.ts"
Cohesion: 0.11
Nodes (18): buildingModelKeys(), files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, modelledPlanTypes() (+10 more)

### Community 31 - "ApartmentsPage.test.tsx"
Cohesion: 0.17
Nodes (5): fetchPreferredViews(), PREFERRED_VIEWS_URL, PreferredViewsError, PreferredViewsStatus, usePreferredViewsStore

### Community 32 - "ApartmentList.tsx"
Cohesion: 0.24
Nodes (11): react, xlsx, loadXlsx(), XlsxModule, ApartmentListProps, VIEW_ITEMS, ExportButtonProps, downloadBlob() (+3 more)

### Community 33 - "extract-model.mjs"
Cohesion: 0.25
Nodes (12): @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles(), renderMask() (+4 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.08
Nodes (23): dependencies, @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, react@^19.3.1 (+15 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.17
Nodes (12): ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable(), SceneHandle, SceneOptions, ViewMode, ApartmentViewer(), LazyViewer (+4 more)

### Community 36 - "debug.mjs"
Cohesion: 0.16
Nodes (18): pdfjs-dist, debugType(), renderBackground(), ROOT, anchorOf(), cache, CLASS, DISK (+10 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "he.ts"
Cohesion: 0.13
Nodes (26): SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, ExportButton(), MyListPage(), BuildingsTable(), loadedAtLabel() (+18 more)

### Community 39 - "stores.test.ts"
Cohesion: 0.14
Nodes (16): DataGate(), load(), RemoteDataset, DatabaseSourceInfo, Dataset, activateDataset(), loadFromDatabase(), loadWorkbookRows() (+8 more)

### Community 40 - "BuildingElevation.tsx"
Cohesion: 0.18
Nodes (16): ApartmentsPage(), floorPlanManifest, pct(), unitsOnFloor(), ApartmentLink(), PlanLink(), ApartmentList(), BuildingElevation() (+8 more)

### Community 41 - "notesStore.test.ts"
Cohesion: 0.17
Nodes (5): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, T5C

### Community 42 - "Playwright e2e"
Cohesion: 0.12
Nodes (9): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test, outDir, root (+1 more)

### Community 43 - "exportTable.ts"
Cohesion: 0.17
Nodes (13): exportMyList(), CellObject, DEFAULT_WIDTH, ExportSheet, ExportTable, exportWorkbook(), toCsv(), toWorkbookBlob() (+5 more)

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "format.ts"
Cohesion: 0.09
Nodes (39): floorLabel(), floorName(), fmt(), kindLabel(), money(), outdoorLabel(), storageLevelLabel(), bottomFloorRule() (+31 more)

### Community 47 - "uiStore.ts"
Cohesion: 0.12
Nodes (21): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), TABLE_COLUMNS (+13 more)

### Community 48 - "extract-vector.mjs"
Cohesion: 0.21
Nodes (13): checkImage(), DEBUG_DIR, extractVector(), HEIGHTS, main(), nb4(), OUT_DIR, regionAt() (+5 more)

### Community 49 - "furnish.mjs"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 50 - "DataGate.test.tsx"
Cohesion: 0.38
Nodes (7): react-router, @testing-library/user-event, App(), NotFoundPage(), Providers(), AppRoutes(), startApp()

### Community 51 - "pipeline.mjs"
Cohesion: 0.11
Nodes (32): ABOVE_RAMP_CODE, applyAboveRampNotes(), cell(), parseRampBuffer(), parseRampWorkbook(), RAMP_HEADERS, readRampFile(), YES_NO (+24 more)

### Community 52 - "schematic.ts"
Cohesion: 0.12
Nodes (19): ComparableUnit, MIN_PLAN_GROUP, r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor() (+11 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.32
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 54 - "ChipGroup.tsx"
Cohesion: 0.18
Nodes (9): @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, @radix-ui/react-toggle, @radix-ui/react-toggle-group, chipClasses, ChipGroupProps, ChipItem, CommonProps (+1 more)

### Community 55 - "build-measured.mjs"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 56 - "exportApartments.test.ts"
Cohesion: 0.31
Nodes (7): buildSummaryTable(), exportApartments(), isoDate(), d, filters, list, now

### Community 57 - "models.test.ts"
Cohesion: 0.14
Nodes (22): COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue, ModelMethod, modelSize() (+14 more)

### Community 58 - "etls/config.mjs"
Cohesion: 0.29
Nodes (6): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_RAMP, DEFAULT_WORKBOOK, ENV_FILE, loadConfig()

### Community 59 - "exportMyList.test.ts"
Cohesion: 0.33
Nodes (3): toXlsxBlob(), d, entries

### Community 60 - "PlanModel"
Cohesion: 1.00
Nodes (3): PlanModel, ApartmentModel, PlanSceneModel

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `search.ts`, `PlanBrowser.tsx`, `apartmentModel.ts`, `myListStore.ts`, `sort.ts`, `dataset.ts`, `Data layer: logical schema & MySQL/memory adapters`, `SchematicTab.tsx`, `parseWorkbook.ts`, `3D plan-model scene & furniture meshes`, `generate-legacy-fixtures.mjs`, `filters.ts`, `notes.mjs`, `run.mjs`, `notesStore.ts`, `ETL workbook transform`, `app.test.mjs`, `package.json`, `domain/preferredViews.ts`, `domain/notes.ts`, `plan-models/index.ts`, `ApartmentsPage.test.tsx`, `stores.test.ts`, `notesStore.test.ts`, `exportTable.ts`, `format.ts`, `uiStore.ts`, `DataGate.test.tsx`, `pipeline.mjs`, `NotesTab.test.tsx`, `exportApartments.test.ts`, `models.test.ts`, `exportMyList.test.ts`?**
  _High betweenness centrality (0.293) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06310958118187034 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ApartmentList.tsx` to `search.ts`, `BuildingTab.tsx`, `PlanBrowser.tsx`, `sort.ts`, `vitest`, `dataset.ts`, `SchematicTab.tsx`, `Apartment`, `parseWorkbook.ts`, `ApartmentSheet.tsx`, `FiltersPanel.tsx`, `notesStore.ts`, `package.json`, `Runtime dependencies`, `ApartmentViewer.tsx`, `he.ts`, `stores.test.ts`, `BuildingElevation.tsx`, `format.ts`, `uiStore.ts`, `DataGate.test.tsx`, `ChipGroup.tsx`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-model.mjs` to `extract-vector.mjs`, `package.json`, `debug.mjs`, `build.mjs`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `myListStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `sort.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1006006006006006 - nodes in this community are weakly interconnected._