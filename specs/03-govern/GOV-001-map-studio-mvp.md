---
id: GOV-001
title: Framed 3D Printed & CNC Map Studio v1 Implementation
status: verified
epic: EPIC-001
stories:
  - STORY-001
  - STORY-002
  - STORY-003
tasks:
  - TASK-001
  - TASK-002
  - TASK-003
  - TASK-004
  - TASK-005
  - TASK-006
  - TASK-007
  - TASK-008
  - TASK-009
  - TASK-010
implementer: "@zhy1co"
branch: main
date: 2026-12-16
---

# GOV-001: Framed 3D Printed & CNC Map Studio v1 Implementation

## Summary of Changes
Built the v1 **žmi_radionica** Vite + React + TypeScript storefront with an interactive 3D/CNC Framed Map Studio supporting both topographic elevation reliefs and city street/building models, live wooden-framed 3D preview, and true-millimeter fabrication exports.

## Key Technical / Fabrication Decisions
1. **Native Z-up Millimeter Geometry:** All meshes in `src/engine/meshBuilder.ts` are built in Z-up physical millimeters (`Z = 0` build plate bottom, `X/Y` matched to frame insert dimensions). Three.js simply rotates the group `-90°` around X for preview, ensuring zero axis-flip errors in slicers/CAM.
2. **Watertight Perimeter-Fan Bottom Cap:** Terrain solids seal the bottom plate (`Z = 0`) using a perimeter-to-center fan sharing exact boundary vertices with the four side walls — strictly manifold with zero T-junctions.
3. **Zero-Dependency 16-bit Grayscale PNG Encoder:** Implemented a pure TypeScript 16-bit PNG encoder (`src/engine/heightmapExporter.ts`, bit depth 16, grayscale type 0, IEEE CRC32 + Adler-32 zlib blocks) to avoid 8-bit CNC relief stair-stepping.
4. **Aspect-Locked Viewfinder Selection:** Buyers pan/zoom a Leaflet map beneath a centered frame overlay whose aspect ratio tracks the selected wooden frame (`20×20`, `30×30`, `30×40`, `40×50 cm`).
5. **Offline / Rate-Limit Resilience:** Both DEM elevation (`elevation.ts`) and OpenStreetMap Overpass (`overpass.ts`) degrade gracefully to deterministic procedural geometry with a visible UI indicator.

## Files Touched
- `src/types/map.ts`, `src/i18n/translations.ts`, `src/data/catalog.ts`
- `src/services/geocoder.ts`, `src/services/elevation.ts`, `src/services/overpass.ts`
- `src/engine/meshBuilder.ts`, `src/engine/stlExporter.ts`, `src/engine/heightmapExporter.ts`, `src/engine/svgExporter.ts`, `src/engine/specExporter.ts`
- `src/components/Header.tsx`, `HeroBanner.tsx`, `MapSelector.tsx`, `Preview3D.tsx`, `ConfigPanel.tsx`, `ExportPanel.tsx`, `WorkshopShowcase.tsx`, `OrderDrawer.tsx`
- `src/App.tsx`, `src/index.css`, `vite.config.ts`

## Verification Checklist
- [x] `tsc --noEmit && vite build` passed cleanly (`0` errors, manual chunks for `three` and `leaflet`)
- [x] Binary STL export verified (`3510` triangles, exact `84 + N*50` byte length)
- [x] 16-bit PNG export verified (valid PNG signature, `IHDR` bitDepth=16, colorType=0)
- [x] Layered SVG export verified (true-mm `width="270mm" height="270mm"`, marching-squares contour layers)
- [x] Linked to [`EVO-001`](../04-evolve/EVO-001-map-studio-v1.md) for workshop & buyer outcome tracking
