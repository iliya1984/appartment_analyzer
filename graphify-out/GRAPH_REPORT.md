# Graph Report - appartment_analyzer  (2026-11-28)

## Corpus Check
- 216 files · ~112,722 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 2)

## Summary
- 1231 nodes · 3573 edges · 44 communities (41 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f35fe6a5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- floor-plans/index.tsx
- PlanBrowser.tsx
- Workbook import/export (xlsx table, parse, My List)
- TypeScript config
- planModelScene.ts
- Plan-model schema (Zod) & model registry tests
- selectors.ts
- Apartment detail navigation & sheet
- transform.mjs
- sort.ts
- model.mjs
- types.ts
- vitest
- CI workflow
- Runtime dependencies
- Dev dependencies (tooling, testing, PDF)
- app.test.mjs
- selectors.ts
- package.json metadata, types, lint-staged
- npm scripts
- he
- Vector plan tracing: PDF parse & debug
- Plan-model extraction from PDF
- Plan build script
- Measured plan build & bundle-size check
- 3D scene: renderer, cameras, viewer component
- ESLint config & layer rules
- panZoom.test.ts
- Legacy golden-fixture generator
- BuildingTab.tsx
- SunControls.tsx
- Automatic furniture placement
- main.tsx
- he.ts
- helpers.mjs
- run.mjs
- schematic.ts
- eslint-import-resolver-typescript@^4.4.5
- @testing-library/jest-dom
- capture-screenshots.mjs
- Prettier config
- Root tsconfig
- ChipGroup.tsx
- ref_node_fs

## God Nodes (most connected - your core abstractions)
1. `he` - 51 edges
2. `vitest` - 43 edges
3. `Apartment` - 40 edges
4. `react` - 34 edges
5. `useFiltersStore` - 33 edges
6. `useDataset()` - 30 edges
7. `cx()` - 29 edges
8. `scripts` - 26 edges
9. `m2()` - 25 edges
10. `useUiStore` - 23 edges

## Surprising Connections (you probably didn't know these)
- `loadedMemory()` --calls--> `runEtl()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/etls/core/pipeline.mjs
- `loadedMemory()` --calls--> `createTarget()`  [EXTRACTED]
  server/__tests__/app.test.mjs → data/layer/adapters/index.mjs
- `createRepository()` --calls--> `toDatasetPayload()`  [EXTRACTED]
  server/repository.mjs → data/layer/rawRows.mjs
- `ListRow` --references--> `Apartment`  [EXTRACTED]
  src/data/workbook/exportMyList.ts → src/domain/types.ts
- `UnitTileProps` --references--> `Apartment`  [EXTRACTED]
  src/features/elevation/UnitTile.tsx → src/domain/types.ts

## Import Cycles
- None detected.

## Communities (44 total, 3 thin omitted)

### Community 0 - "floor-plans/index.tsx"
Cohesion: 0.23
Nodes (17): BuildingPlansPage(), readPlanParams(), useSetPlanParams(), useSetSheetTab(), PlansTab(), LazyBrowser, PlanBrowser(), Status() (+9 more)

### Community 1 - "PlanBrowser.tsx"
Cohesion: 0.09
Nodes (45): buildManifest(), floorPlanManifest, generatedSchema, GeneratedSheets, pageSchema, point, SheetMap, sheetMapSchema (+37 more)

### Community 2 - "Workbook import/export (xlsx table, parse, My List)"
Cohesion: 0.08
Nodes (45): xlsx, buildResultsTable(), buildSummaryTable(), exportApartments(), isoDate(), apartmentColumns(), ApartmentValue, VALUES (+37 more)

### Community 3 - "TypeScript config"
Cohesion: 0.04
Nodes (43): compilerOptions, composite, lib, tsBuildInfoFile, types, exclude, extends, include (+35 more)

### Community 4 - "planModelScene.ts"
Cohesion: 0.09
Nodes (41): three, hitsWall(), PlanFurniture, PlanSide, startPoint(), apt(), addEnvironment(), addNorthMarker() (+33 more)

### Community 5 - "Plan-model schema (Zod) & model registry tests"
Cohesion: 0.08
Nodes (34): files, MIRRORED, MODELLED, modelledPlanTypes(), planModelSchema, pt, rect, room (+26 more)

### Community 6 - "selectors.ts"
Cohesion: 0.14
Nodes (20): react, AppLayout(), ScrollToTop(), Footer(), Notice(), Toaster(), Header(), SITE_H (+12 more)

### Community 7 - "Apartment detail navigation & sheet"
Cohesion: 0.14
Nodes (19): ApartmentSheet(), SheetHeader(), ApartmentLinkProps, APT_PARAM, dropPlanParams(), PLAN_PARAMS, readSheetParams(), SheetExtras (+11 more)

### Community 8 - "transform.mjs"
Cohesion: 0.15
Nodes (25): APARTMENT_COLUMNS, buildBuildings(), findSheet(), integer(), isBlank(), NO, normLabel(), number() (+17 more)

### Community 9 - "sort.ts"
Cohesion: 0.06
Nodes (74): ExportApartmentsInput, applyFilters(), CATEGORY_FILTERS, CategoryFilter, countByBuilding(), DEFAULT_FILTERS, Filters, FLAG_FILTERS (+66 more)

### Community 10 - "model.mjs"
Cohesion: 0.15
Nodes (24): createMemoryTarget(), assertIdentifier(), columnType(), createStatements(), createTableSql(), dropStatements(), q(), TYPES (+16 more)

### Community 11 - "types.ts"
Cohesion: 0.05
Nodes (65): DATASET_URL, DatasetLoadError, fetchDataset(), LoadOptions, RemoteDataset, APARTMENTS_SHEET, coerceRow(), num() (+57 more)

### Community 12 - "vitest"
Cohesion: 0.06
Nodes (49): @testing-library/react, @testing-library/user-event, vitest, zustand, DataGate(), load(), Providers(), startApp() (+41 more)

### Community 13 - "CI workflow"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+15 more)

### Community 14 - "Runtime dependencies"
Cohesion: 0.10
Nodes (20): dependencies, hono@^4.13.23, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-direction@^1.2.0, @radix-ui/react-tabs@^1.2.1, @radix-ui/react-toggle@^1.2.1, @radix-ui/react-toggle-group@^1.2.1, react@^19.3.1 (+12 more)

### Community 15 - "Dev dependencies (tooling, testing, PDF)"
Cohesion: 0.08
Nodes (26): devDependencies, eslint@^9.39.5, husky@^9.1.7, jsdom@^31.0.1, lint-staged@^17.6.2, mysql2@^3.24.6, @napi-rs/canvas@^1.2.1, pdfjs-dist@^6.5.438 (+18 more)

### Community 16 - "app.test.mjs"
Cohesion: 0.12
Nodes (16): APARTMENTS_SHEET, toDatasetPayload(), @hono/node-server@^2.1.11, @hono/node-server, createApp(), dataset(), etagOf(), message() (+8 more)

### Community 17 - "selectors.ts"
Cohesion: 0.18
Nodes (13): react-router, App(), ApartmentsPage(), NotFoundPage(), AppRoutes(), useOpenApartment(), ApartmentList(), ExportButton() (+5 more)

### Community 18 - "package.json metadata, types, lint-staged"
Cohesion: 0.10
Nodes (20): description, prettier@^3.10.1, @types/react@^19.3.3, @types/react-dom@^19.3.0, @types/three@^0.187.0, @vitejs/plugin-react@^6.3.0, engines, node (+12 more)

### Community 19 - "npm scripts"
Cohesion: 0.08
Nodes (26): scripts, build, dev, e2e, etl, etl:test, etl:test:mysql, fixtures:legacy (+18 more)

### Community 20 - "he"
Cohesion: 0.18
Nodes (29): categoryLabel(), floorLabel(), fmt(), kindLabel(), m2(), money(), outdoorLabel(), pct() (+21 more)

### Community 21 - "Vector plan tracing: PDF parse & debug"
Cohesion: 0.12
Nodes (27): checkImage(), DEBUG_DIR, HEIGHTS, main(), nb4(), OUT_DIR, regionAt(), ROOT (+19 more)

### Community 22 - "Plan-model extraction from PDF"
Cohesion: 0.25
Nodes (13): @napi-rs/canvas, distance(), extract(), Grid, label(), main(), rectangles(), renderMask() (+5 more)

### Community 23 - "Plan build script"
Cohesion: 0.13
Nodes (15): pdfjs-dist, CROP, GENERATED, main(), MAP_FILE, OUT_DIR, PDF_DIR, pdfFor() (+7 more)

### Community 24 - "Measured plan build & bundle-size check"
Cohesion: 0.31
Nodes (9): area(), buildModel(), checkSpec(), labelPoint(), main(), OUT_DIR, overlap(), ROOT (+1 more)

### Community 25 - "3D scene: renderer, cameras, viewer component"
Cohesion: 0.25
Nodes (12): Orientation, PlanModel, ApartmentViewer(), ApartmentViewerProps, isWebGLAvailable(), SceneHandle, SceneOptions, ViewMode (+4 more)

### Community 26 - "ESLint config & layer rules"
Cohesion: 0.12
Nodes (14): @eslint/js@^9.39.5, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.14.0, typescript-eslint@^8.74.0, @eslint/js (+6 more)

### Community 27 - "panZoom.test.ts"
Cohesion: 0.31
Nodes (15): clampView(), fitScale(), fitView(), focusView(), MAX_ZOOM, panBy(), relativeZoom(), Size (+7 more)

### Community 28 - "Legacy golden-fixture generator"
Cohesion: 0.10
Nodes (13): { status }, vitest, app, bootAt, context, data, dest, elements (+5 more)

### Community 29 - "BuildingTab.tsx"
Cohesion: 0.18
Nodes (16): gaugePosition(), getInsights(), outdoorName(), sameFloorUnits(), BuildingTab(), InsightsTab(), PriceGauge(), getGaugeLabels() (+8 more)

### Community 30 - "SunControls.tsx"
Cohesion: 0.14
Nodes (22): mod(), dirName(), DIRS, ORIENTATIONS, formatSolarHour(), HAIFA_LAT, SEASON_KEYS, SeasonKey (+14 more)

### Community 31 - "Automatic furniture placement"
Cohesion: 0.27
Nodes (12): along(), bboxOf(), behind(), furnish(), grow(), insideUnion(), largest(), OPP (+4 more)

### Community 32 - "main.tsx"
Cohesion: 0.20
Nodes (7): @fontsource/assistant@^5.3.0, @fontsource/frank-ruhl-libre@^5.3.0, react-dom@^19.3.1, @fontsource/assistant, @fontsource/frank-ruhl-libre, react-dom, root

### Community 33 - "he.ts"
Cohesion: 0.19
Nodes (12): floorName(), unitsOnFloor(), BuildingElevation(), BuildingElevationProps, UnitTile(), UnitTileProps, APARTMENT_HEAD, Strings (+4 more)

### Community 34 - "helpers.mjs"
Cohesion: 0.23
Nodes (13): expectedRead(), FIXTURE_WORKBOOK, LOADED_AT, realLoadSet(), realSheets(), realWorkbookBuffer(), workbookBuffer(), memory() (+5 more)

### Community 35 - "run.mjs"
Cohesion: 0.18
Nodes (10): DEFAULT_WORKBOOK, ENV_FILE, loadConfig(), extractFile(), extractWorkbook(), runEtl(), config, file (+2 more)

### Community 36 - "schematic.ts"
Cohesion: 0.19
Nodes (12): r1(), ApartmentLayout, ASPECT, LAYOUT, LayoutCell, layoutFor(), layoutKey(), LayoutRoom (+4 more)

### Community 39 - "capture-screenshots.mjs"
Cohesion: 0.20
Nodes (5): HEADER, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.1, @axe-core/playwright, @playwright/test

### Community 41 - "Prettier config"
Cohesion: 0.40
Nodes (4): endOfLine, printWidth, singleQuote, trailingComma

### Community 43 - "ChipGroup.tsx"
Cohesion: 0.11
Nodes (23): hasPlanModel(), loadPlanModel(), isOrientation(), PlanRoomsTable(), ModelState, PlanModelStage(), SchematicStage(), SchematicTab() (+15 more)

### Community 44 - "ref_node_fs"
Cohesion: 0.13
Nodes (8): outDir, root, viewports, dist, html, initial, sourceFiles(), SRC

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `PlanBrowser.tsx`, `helpers.mjs`, `Workbook import/export (xlsx table, parse, My List)`, `planModelScene.ts`, `Plan-model schema (Zod) & model registry tests`, `transform.mjs`, `sort.ts`, `types.ts`, `ref_node_fs`, `ChipGroup.tsx`, `Dev dependencies (tooling, testing, PDF)`, `app.test.mjs`, `package.json metadata, types, lint-staged`, `he`, `panZoom.test.ts`, `Legacy golden-fixture generator`, `SunControls.tsx`?**
  _High betweenness centrality (0.234) - this node is a cross-community bridge._
- **Should `PlanBrowser.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08953418027828192 - nodes in this community are weakly interconnected._
- **Why does `react` connect `selectors.ts` to `floor-plans/index.tsx`, `he.ts`, `PlanBrowser.tsx`, `main.tsx`, `Workbook import/export (xlsx table, parse, My List)`, `Apartment detail navigation & sheet`, `sort.ts`, `ChipGroup.tsx`, `vitest`, `Runtime dependencies`, `selectors.ts`, `package.json metadata, types, lint-staged`, `he`, `3D scene: renderer, cameras, viewer component`, `panZoom.test.ts`, `SunControls.tsx`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `Workbook import/export (xlsx table, parse, My List)` be split into smaller, more focused modules?**
  _Cohesion score 0.07740112994350283 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `npm scripts` to `package.json metadata, types, lint-staged`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `TypeScript config` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Should `planModelScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0946938775510204 - nodes in this community are weakly interconnected._