# Graph Report - appartment_analyzer  (2026-11-30)

## Corpus Check
- 247 files · ~147,531 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .example 2, .csv 2)

## Summary
- 1472 nodes · 4475 edges · 53 communities (51 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `53a95503`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- search.ts
- BuildingTab.tsx
- Workbook export (xlsx table, results, My List)
- PlanBrowser.tsx
- panZoom.test.ts
- TypeScript configs
- myListStore.ts
- sort.ts
- vitest
- types.ts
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
- notes.test.mjs
- Read API server (Hono)
- build.mjs
- run.mjs
- notesStore.ts
- ETL workbook transform
- check-bundle-size.mjs
- package.json
- ProjectDataPage.tsx
- domain/notes.ts
- routes.tsx
- uiStore.ts
- BuildingElevation.tsx
- plan-models/index.ts
- Runtime dependencies
- ApartmentViewer.tsx
- extract-vector.mjs
- ESLint config & layer rules
- FiltersPanel.tsx
- ApartmentSheet.test.tsx
- he.ts
- format.ts
- Playwright e2e
- vite
- Prettier config
- insights.ts
- Root tsconfig
- useUiStore
- main.tsx
- pipeline.mjs
- he.ts
- NotesTab.test.tsx
- models.test.ts

## God Nodes (most connected - your core abstractions)
1. `he` - 56 edges
2. `vitest` - 56 edges
3. `Apartment` - 48 edges
4. `react` - 39 edges
5. `useFiltersStore` - 37 edges
6. `cx()` - 32 edges
7. `useDataset()` - 32 edges
8. `useUiStore` - 28 edges
9. `m2()` - 26 edges
10. `scripts` - 26 edges

## Surprising Connections (you probably didn't know these)
- `createApp()` --calls--> `validateNoteChange()`  [EXTRACTED]
  server/app.mjs → data/layer/notes.mjs
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `UnitsTableProps` --references--> `Apartment`  [EXTRACTED]
  src/features/apartment-detail/UnitsTable.tsx → src/domain/types.ts
- `UnitTileProps` --references--> `Apartment`  [EXTRACTED]
  src/features/elevation/UnitTile.tsx → src/domain/types.ts
- `typeSuggestions()` --indirect_call--> `comparePlanType()`  [INFERRED]
  src/domain/search.ts → src/domain/sort.ts

## Import Cycles
- None detected.

## Communities (53 total, 2 thin omitted)

### Community 0 - "search.ts"
Cohesion: 0.62
Nodes (5): matchesTypeQuery(), normalizeCode(), parseTypeQuery(), planCode(), planCodes

### Community 1 - "BuildingTab.tsx"
Cohesion: 0.31
Nodes (9): sameFloorUnits(), samePlanUnits(), BuildingTab(), useOpenApartment(), UnitsTable(), UnitsTableProps, Fact(), Facts() (+1 more)

### Community 2 - "Workbook export (xlsx table, results, My List)"
Cohesion: 0.09
Nodes (42): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, balconyColumns() (+34 more)

### Community 3 - "PlanBrowser.tsx"
Cohesion: 0.05
Nodes (78): react, BuildingPlansPage(), buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point (+70 more)

### Community 4 - "panZoom.test.ts"
Cohesion: 0.27
Nodes (16): clampView(), fitScale(), fitView(), focusView(), MAX_ZOOM, panBy(), relativeZoom(), Size (+8 more)

### Community 5 - "TypeScript configs"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 6 - "myListStore.ts"
Cohesion: 0.13
Nodes (19): zustand, Orientation, safeStorage, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage, isThenable() (+11 more)

### Community 7 - "sort.ts"
Cohesion: 0.12
Nodes (30): addSortLevel(), BALCONY_ORDER, BaseSortField, Comparator, comparatorFor(), comparePlanType(), compareStrings(), DEFAULT_SORT (+22 more)

### Community 8 - "vitest"
Cohesion: 0.13
Nodes (13): @testing-library/react, vitest, PREFERRED_VIEWS, reset, walk, renderWithList(), HEADER, useMyListStore (+5 more)

### Community 9 - "types.ts"
Cohesion: 0.07
Nodes (49): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, APARTMENTS_SHEET, coerceRow(), num() (+41 more)

### Community 10 - "Data layer: logical schema & MySQL/memory adapters"
Cohesion: 0.10
Nodes (38): ADAPTERS, ALL_TABLES, createMemoryTarget(), addColumnSql(), assertIdentifier(), columnSql(), columnType(), createStatements() (+30 more)

### Community 11 - "SchematicTab.tsx"
Cohesion: 0.11
Nodes (32): mod(), dirName(), DIRS, isOrientation(), ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS (+24 more)

### Community 12 - "Apartment"
Cohesion: 0.16
Nodes (11): ApartmentCard, ApartmentTableProps, Cell(), Row, noteTags(), TableColumn, StarIcon(), Tag() (+3 more)

### Community 13 - "helpers.mjs"
Cohesion: 0.15
Nodes (16): APARTMENTS_SHEET, SUMMARY_SHEET, expectedRead(), extractedFrom(), FIXTURE_AIR, LOADED_AT, realLoadSet(), realSheets() (+8 more)

### Community 14 - "3D plan-model scene & furniture meshes"
Cohesion: 0.14
Nodes (26): PlanFurniture, addEnvironment(), addNorthMarker(), applyNeutralLight(), buildApartmentModel(), makeLabel(), Opening, addSplit() (+18 more)

### Community 15 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 16 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (25): devDependencies, eslint@^9.39.5, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, jsdom@^31.0.1, @napi-rs/canvas@^1.2.1, @testing-library/dom@^10.4.2, @testing-library/jest-dom@^8.0.0 (+17 more)

### Community 17 - "filters.ts"
Cohesion: 0.13
Nodes (26): applyFilters(), CategoryFilter, countByBuilding(), DEFAULT_FILTERS, Filters, FlagFilter, matches(), matchesRooms() (+18 more)

### Community 18 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 19 - "ApartmentSheet.tsx"
Cohesion: 0.15
Nodes (20): ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams(), SheetExtras (+12 more)

### Community 20 - "notes.test.mjs"
Cohesion: 0.29
Nodes (7): positiveInt(), validateNoteChange(), APARTMENTS, locked(), NOW, OF_P, row()

### Community 21 - "Read API server (Hono)"
Cohesion: 0.09
Nodes (24): FIXTURE_BALCONIES, memory(), adapterNames(), createTarget(), NoteReadOnlyError, toDatasetPayload(), @hono/node-server@^2.1.11, @hono/node-server (+16 more)

### Community 22 - "build.mjs"
Cohesion: 0.05
Nodes (30): { status }, vitest, outDir, root, viewports, app, bootAt, context (+22 more)

### Community 23 - "run.mjs"
Cohesion: 0.11
Nodes (25): DEFAULT_AIR_DIRECTIONS, DEFAULT_BALCONIES, DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), applyBuildingHeightNotes(), BUILDING_HEIGHT_CODE, BUILDING_HEIGHTS (+17 more)

### Community 24 - "notesStore.ts"
Cohesion: 0.08
Nodes (56): fetchNotes(), NOTES_URL, NotesError, NotesRequestOptions, request(), saveNote(), SaveNoteInput, apartmentNoteDisplays() (+48 more)

### Community 25 - "ETL workbook transform"
Cohesion: 0.21
Nodes (19): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+11 more)

### Community 26 - "check-bundle-size.mjs"
Cohesion: 0.33
Nodes (3): dist, html, initial

### Community 27 - "package.json"
Cohesion: 0.10
Nodes (20): description, lint-staged@^17.6.2, prettier@^3.10.1, @types/node@^24.19.4, @types/react@^19.3.3, @vitejs/plugin-react@^6.3.0, engines, node (+12 more)

### Community 28 - "ProjectDataPage.tsx"
Cohesion: 0.33
Nodes (9): fmt(), money(), getGaugeLabels(), getKpis(), BuildingsTable(), loadedAtLabel(), ProjectDataPage(), SourceInfo() (+1 more)

### Community 29 - "domain/notes.ts"
Cohesion: 0.15
Nodes (22): describeFilters(), describeSort(), describeSortLevel(), noteLabel(), noteOptionLabel(), sortDirLabel(), sortFieldLabel(), STORAGE_LABELS (+14 more)

### Community 30 - "routes.tsx"
Cohesion: 0.44
Nodes (6): react-router, App(), NotFoundPage(), Providers(), AppRoutes(), startApp()

### Community 31 - "uiStore.ts"
Cohesion: 0.16
Nodes (10): TABLE_COLUMNS, TABLE_HIDDEN_NOTES, tableColumns(), withNotes(), isResultsView(), RESULTS_VIEW_KEY, ResultsView, storedView() (+2 more)

### Community 32 - "BuildingElevation.tsx"
Cohesion: 0.14
Nodes (20): ApartmentsPage(), SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, unitsOnFloor(), BuildingElevation(), BuildingElevationProps (+12 more)

### Community 33 - "plan-models/index.ts"
Cohesion: 0.16
Nodes (14): files, hasPlanModel(), KEYS, loadPlanModel(), MIRRORED, MODELLED, planModelKey(), planModelSchema (+6 more)

### Community 34 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1 (+12 more)

### Community 35 - "ApartmentViewer.tsx"
Cohesion: 0.13
Nodes (25): three, hitsWall(), PlanModel, startPoint(), apt(), ApartmentModel, applySun(), disposeModel() (+17 more)

### Community 36 - "extract-vector.mjs"
Cohesion: 0.06
Nodes (65): pdfjs-dist@^6.5.438, @napi-rs/canvas, pdfjs-dist, area(), buildModel(), checkSpec(), labelPoint(), main() (+57 more)

### Community 37 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 38 - "FiltersPanel.tsx"
Cohesion: 0.09
Nodes (24): BALCONY_FILTERS, CATEGORY_FILTERS, FLAG_FILTERS, isPreferredViewKey(), PREFERRED_VIEW_KEYS, preferredViewOf(), ROOM_FILTERS, typeSuggestions() (+16 more)

### Community 39 - "ApartmentSheet.test.tsx"
Cohesion: 0.21
Nodes (12): DataGate(), load(), WorkbookUpload(), activateDataset(), loadFromDatabase(), loadWorkbookRows(), DatasetStatus, DataSource (+4 more)

### Community 40 - "he.ts"
Cohesion: 0.26
Nodes (9): ApartmentLink(), PlanLink(), ExportButton(), MyListItem(), MyListPage(), APARTMENT_HEAD, he, Strings (+1 more)

### Community 41 - "format.ts"
Cohesion: 0.25
Nodes (14): categoryLabel(), floorLabel(), floorName(), kindLabel(), outdoorLabel(), pct(), storageLevelLabel(), DELTA_THRESHOLD (+6 more)

### Community 42 - "Playwright e2e"
Cohesion: 0.18
Nodes (6): Row, HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 44 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 45 - "insights.ts"
Cohesion: 0.13
Nodes (23): m2(), bottomFloorRule(), gaugePosition(), getInsights(), Insight, INSIGHT_RULES, InsightRule, InsightTone (+15 more)

### Community 47 - "useUiStore"
Cohesion: 0.35
Nodes (9): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount() (+1 more)

### Community 48 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 51 - "pipeline.mjs"
Cohesion: 0.15
Nodes (21): AIR_COLUMNS, AIR_DIRECTIONS_CODE, AIR_HEADERS, applyAirDirectionNotes(), applyAirDirections(), parseAirDirectionsCsv(), readAirDirectionsFile(), YES_NO (+13 more)

### Community 52 - "he.ts"
Cohesion: 0.13
Nodes (18): ExportApartmentsInput, ListRow, r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor() (+10 more)

### Community 53 - "NotesTab.test.tsx"
Cohesion: 0.28
Nodes (5): group(), noteBox(), openNotes(), T5C, typeBox()

### Community 57 - "models.test.ts"
Cohesion: 0.10
Nodes (28): buildingModelKeys(), modelledPlanTypes(), COUNTED_TYPES, COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE (+20 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `search.ts`, `Workbook export (xlsx table, results, My List)`, `PlanBrowser.tsx`, `panZoom.test.ts`, `myListStore.ts`, `sort.ts`, `types.ts`, `SchematicTab.tsx`, `helpers.mjs`, `Dev dependencies (tooling, testing, PDF)`, `filters.ts`, `notes.test.mjs`, `Read API server (Hono)`, `build.mjs`, `run.mjs`, `notesStore.ts`, `package.json`, `domain/notes.ts`, `routes.tsx`, `uiStore.ts`, `ApartmentViewer.tsx`, `ApartmentSheet.test.tsx`, `format.ts`, `insights.ts`, `pipeline.mjs`, `NotesTab.test.tsx`, `models.test.ts`?**
  _High betweenness centrality (0.256) - this node is a cross-community bridge._
- **Should `Workbook export (xlsx table, results, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.08525506638714186 - nodes in this community are weakly interconnected._
- **Why does `react` connect `PlanBrowser.tsx` to `BuildingElevation.tsx`, `Runtime dependencies`, `ApartmentViewer.tsx`, `panZoom.test.ts`, `FiltersPanel.tsx`, `ApartmentSheet.test.tsx`, `sort.ts`, `format.ts`, `vitest`, `SchematicTab.tsx`, `Apartment`, `useUiStore`, `main.tsx`, `ApartmentSheet.tsx`, `notesStore.ts`, `package.json`, `routes.tsx`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05193171608265948 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `extract-vector.mjs` to `Dev dependencies (tooling, testing, PDF)`, `package.json`, `build.mjs`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `TypeScript configs` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Should `myListStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12688172043010754 - nodes in this community are weakly interconnected._