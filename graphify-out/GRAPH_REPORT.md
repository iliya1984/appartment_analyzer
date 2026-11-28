# Graph Report - appartment_analyzer  (2026-11-28)

## Corpus Check
- 204 files · ~105,976 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 7, .example 1)

## Summary
- 1181 nodes · 3397 edges · 45 communities (43 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `376cdbbc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- floor-plans/index.tsx
- Floor-plan sheets: manifest, browser, pan/zoom
- Workbook import/export (xlsx table, parse, My List)
- TypeScript config
- 3D viewer: plan-model meshes & schematic fallback
- Plan-model schema (Zod) & model registry tests
- selectors.ts
- Apartment detail navigation & sheet
- transform.mjs
- sort.ts
- App-level component tests (renderApp)
- Domain types, dataset & comparison
- myListStore.ts
- CI workflow
- Runtime dependencies
- Dev dependencies (tooling, testing, PDF)
- parseWorkbook.ts
- ApartmentSheet.test.tsx
- package.json metadata, types, lint-staged
- npm scripts
- Apartment
- Vector plan tracing: PDF parse & debug
- Plan-model extraction from PDF
- Plan build script
- Measured plan build & bundle-size check
- 3D scene: renderer, cameras, viewer component
- ESLint config & layer rules
- panZoom.test.ts
- Legacy golden-fixture generator
- PlanBrowser.tsx
- SunControls.tsx
- Automatic furniture placement
- main.tsx
- he.ts
- App shell: layout, header, chrome
- viewer3d.test.tsx
- schematic.ts
- Legacy Python data export
- Plan-model registry (index.ts)
- capture-screenshots.mjs
- SchematicTab.tsx
- Prettier config
- Root tsconfig
- ChipGroup.tsx
- ref_node_fs

## God Nodes (most connected - your core abstractions)
1. `he` - 50 edges
2. `Apartment` - 40 edges
3. `vitest` - 38 edges
4. `react` - 33 edges
5. `useFiltersStore` - 33 edges
6. `useDataset()` - 30 edges
7. `cx()` - 29 edges
8. `scripts` - 26 edges
9. `m2()` - 25 edges
10. `useUiStore` - 23 edges

## Surprising Connections (you probably didn't know these)
- `ListRow` --references--> `Apartment`  [EXTRACTED]
  src/data/workbook/exportMyList.ts → src/domain/types.ts
- `memory()` --calls--> `createTarget()`  [EXTRACTED]
  data/etls/__tests__/pipeline.test.mjs → data/etls/adapters/index.mjs
- `colOf()` --calls--> `normLabel()`  [EXTRACTED]
  data/etls/__tests__/transform.test.mjs → data/etls/core/transform.mjs
- `main()` --calls--> `checkSpec()`  [EXTRACTED]
  scripts/plans/extract-vector.mjs → scripts/plans/build-measured.mjs
- `main()` --calls--> `buildModel()`  [EXTRACTED]
  scripts/plans/extract-vector.mjs → scripts/plans/build-measured.mjs

## Import Cycles
- None detected.

## Communities (45 total, 2 thin omitted)

### Community 0 - "floor-plans/index.tsx"
Cohesion: 0.20
Nodes (20): react-router, ApartmentsPage(), BuildingPlansPage(), NotFoundPage(), AppRoutes(), readPlanParams(), useOpenApartment(), PlansTab() (+12 more)

### Community 1 - "Floor-plan sheets: manifest, browser, pan/zoom"
Cohesion: 0.13
Nodes (20): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+12 more)

### Community 2 - "Workbook import/export (xlsx table, parse, My List)"
Cohesion: 0.07
Nodes (51): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), ExportApartmentsInput, isoDate(), apartmentColumns(), ApartmentValue (+43 more)

### Community 3 - "TypeScript config"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 4 - "3D viewer: plan-model meshes & schematic fallback"
Cohesion: 0.13
Nodes (21): PlanFurniture, PlanSide, apt(), addSplit(), boxGeo(), Bucket, buildFurniture(), CLEAR_H (+13 more)

### Community 5 - "Plan-model schema (Zod) & model registry tests"
Cohesion: 0.11
Nodes (25): modelledPlanTypes(), COUNTED_TYPES, COUNTED, countedRooms(), dimsDeviation(), FurnitureKind, MIRROR_SIDE, ModelIssue (+17 more)

### Community 6 - "selectors.ts"
Cohesion: 0.20
Nodes (15): react, SITE_H, SITE_IMAGE, SITE_PTS, SITE_W, ExportButton(), MyListPage(), BuildingHotspot() (+7 more)

### Community 7 - "Apartment detail navigation & sheet"
Cohesion: 0.14
Nodes (22): ApartmentSheet(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams(), SheetExtras, sheetSearch() (+14 more)

### Community 8 - "transform.mjs"
Cohesion: 0.05
Nodes (71): adapterNames(), ADAPTERS, createTarget(), createMemoryTarget(), assertIdentifier(), columnType(), createStatements(), createTableSql() (+63 more)

### Community 9 - "sort.ts"
Cohesion: 0.05
Nodes (79): applyFilters(), CATEGORY_FILTERS, CategoryFilter, countByBuilding(), DEFAULT_FILTERS, Filters, FLAG_FILTERS, FlagFilter (+71 more)

### Community 10 - "App-level component tests (renderApp)"
Cohesion: 0.16
Nodes (10): @testing-library/react, vitest, reset, walk, renderWithList(), HEADER, currentLocation, LocationProbe() (+2 more)

### Community 11 - "Domain types, dataset & comparison"
Cohesion: 0.15
Nodes (22): ParsedWorkbook, ComparableUnit, computePeerComparisons(), MIN_PLAN_GROUP, BaseUnit, buildDataset(), compareBuildingIds(), computeBuildingStats() (+14 more)

### Community 12 - "myListStore.ts"
Cohesion: 0.13
Nodes (20): zustand, isOrientation(), Orientation, safeStorage, createMyListStore(), MyListState, createDebouncedPersistStorage(), DebouncedPersistStorage (+12 more)

### Community 13 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 14 - "Runtime dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1, react-router@^8.5.3, three@^0.187.0 (+8 more)

### Community 15 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.07
Nodes (28): devDependencies, eslint@^9.39.5, jsdom@^31.0.1, lint-staged@^17.6.2, mysql2@^3.24.6, @napi-rs/canvas@^1.2.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3 (+20 more)

### Community 16 - "parseWorkbook.ts"
Cohesion: 0.17
Nodes (16): APARTMENTS_SHEET, coerceRow(), finite, num(), parseWorkbook(), rawRowSchema, rowsFromMatrix(), WorkbookError (+8 more)

### Community 17 - "ApartmentSheet.test.tsx"
Cohesion: 0.42
Nodes (6): builtInDataset, Dataset, DatasetState, DataSource, useDatasetStore, useMyListStore

### Community 18 - "package.json metadata, types, lint-staged"
Cohesion: 0.09
Nodes (22): description, eslint-import-resolver-typescript@^4.4.5, husky@^9.1.7, prettier@^3.10.1, @testing-library/jest-dom@^8.0.0, @types/react-dom@^19.3.0, @vitest/coverage-v8@^5.1.2, engines (+14 more)

### Community 19 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, data:export, dev, e2e, etl, etl:test, etl:test:mysql (+18 more)

### Community 20 - "Apartment"
Cohesion: 0.06
Nodes (70): categoryLabel(), floorLabel(), floorName(), fmt(), kindLabel(), m2(), money(), outdoorLabel() (+62 more)

### Community 21 - "Vector plan tracing: PDF parse & debug"
Cohesion: 0.11
Nodes (29): pdfjs-dist@^6.5.438, pdfjs-dist, checkImage(), DEBUG_DIR, HEIGHTS, main(), nb4(), OUT_DIR (+21 more)

### Community 22 - "Plan-model extraction from PDF"
Cohesion: 0.25
Nodes (13): @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles(), renderMask() (+5 more)

### Community 23 - "Plan build script"
Cohesion: 0.14
Nodes (14): CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR, pdfFor(), pickAnchors() (+6 more)

### Community 24 - "Measured plan build & bundle-size check"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 25 - "3D scene: renderer, cameras, viewer component"
Cohesion: 0.23
Nodes (13): PlanModel, ApartmentModel, ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable(), SceneHandle, SceneOptions, ViewMode (+5 more)

### Community 26 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 27 - "panZoom.test.ts"
Cohesion: 0.31
Nodes (15): clampView(), fitScale(), fitView(), focusView(), MAX_ZOOM, panBy(), relativeZoom(), Size (+7 more)

### Community 28 - "Legacy golden-fixture generator"
Cohesion: 0.10
Nodes (13): { status }, vitest, app, bootAt, context, data, dest, elements (+5 more)

### Community 29 - "PlanBrowser.tsx"
Cohesion: 0.19
Nodes (19): adjacentSheet(), floorOnSheet(), PlanPoint, PlanSheet, FloorLabel(), FloorRail(), PlanBrowser(), sheetCaption() (+11 more)

### Community 30 - "SunControls.tsx"
Cohesion: 0.21
Nodes (17): mod(), dirName(), DIRS, ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS, SeasonKey (+9 more)

### Community 31 - "Automatic furniture placement"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 32 - "main.tsx"
Cohesion: 0.15
Nodes (11): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, @radix-ui/react-direction@^1.2.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, @radix-ui/react-direction, react-dom (+3 more)

### Community 33 - "he.ts"
Cohesion: 0.17
Nodes (13): sheetForFloor(), sheetsForBuilding(), unitsOnFloor(), BuildingElevation(), BuildingElevationProps, UnitTile(), buildingPlansPath(), APARTMENT_HEAD (+5 more)

### Community 34 - "App shell: layout, header, chrome"
Cohesion: 0.35
Nodes (9): AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), countTarget(), useMyListCount() (+1 more)

### Community 35 - "viewer3d.test.tsx"
Cohesion: 0.20
Nodes (19): three, r1(), hitsWall(), startPoint(), addEnvironment(), addNorthMarker(), applyNeutralLight(), applySun() (+11 more)

### Community 36 - "schematic.ts"
Cohesion: 0.20
Nodes (10): ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom, ROOM_COLOR (+2 more)

### Community 38 - "Plan-model registry (index.ts)"
Cohesion: 0.18
Nodes (10): files, loadPlanModel(), MIRRORED, MODELLED, planModelSchema, pt, rect, room (+2 more)

### Community 39 - "capture-screenshots.mjs"
Cohesion: 0.20
Nodes (5): HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 40 - "SchematicTab.tsx"
Cohesion: 0.25
Nodes (14): hasPlanModel(), PlanRoomsTable(), RoomsTable(), ModelState, PlanModelStage(), SchematicStage(), SchematicTab(), SourceBadge() (+6 more)

### Community 41 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 43 - "ChipGroup.tsx"
Cohesion: 0.16
Nodes (9): chipClasses, ChipGroup(), ChipGroupProps, ChipItem, CommonProps, ToggleChipProps, ErrorBoundary, Props (+1 more)

### Community 44 - "ref_node_fs"
Cohesion: 0.15
Nodes (6): outDir, root, viewports, dist, html, initial

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `App-level component tests (renderApp)` to `Floor-plan sheets: manifest, browser, pan/zoom`, `Workbook import/export (xlsx table, parse, My List)`, `viewer3d.test.tsx`, `3D viewer: plan-model meshes & schematic fallback`, `Plan-model schema (Zod) & model registry tests`, `transform.mjs`, `sort.ts`, `Domain types, dataset & comparison`, `ChipGroup.tsx`, `myListStore.ts`, `Dev dependencies (tooling, testing, PDF)`, `parseWorkbook.ts`, `ApartmentSheet.test.tsx`, `package.json metadata, types, lint-staged`, `Apartment`, `panZoom.test.ts`, `Legacy golden-fixture generator`, `SunControls.tsx`?**
  _High betweenness centrality (0.197) - this node is a cross-community bridge._
- **Should `Floor-plan sheets: manifest, browser, pan/zoom` be split into smaller, more focused modules?**
  _Cohesion score 0.1339031339031339 - nodes in this community are weakly interconnected._
- **Why does `react` connect `selectors.ts` to `main.tsx`, `he.ts`, `App shell: layout, header, chrome`, `floor-plans/index.tsx`, `Workbook import/export (xlsx table, parse, My List)`, `Apartment detail navigation & sheet`, `SchematicTab.tsx`, `sort.ts`, `App-level component tests (renderApp)`, `ChipGroup.tsx`, `Runtime dependencies`, `parseWorkbook.ts`, `package.json metadata, types, lint-staged`, `Apartment`, `3D scene: renderer, cameras, viewer component`, `panZoom.test.ts`, `PlanBrowser.tsx`, `SunControls.tsx`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Should `Workbook import/export (xlsx table, parse, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.06804214223002635 - nodes in this community are weakly interconnected._
- **Why does `@napi-rs/canvas` connect `Plan-model extraction from PDF` to `package.json metadata, types, lint-staged`, `Plan build script`, `Vector plan tracing: PDF parse & debug`, `Dev dependencies (tooling, testing, PDF)`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `TypeScript config` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Should `3D viewer: plan-model meshes & schematic fallback` be split into smaller, more focused modules?**
  _Cohesion score 0.12666666666666668 - nodes in this community are weakly interconnected._