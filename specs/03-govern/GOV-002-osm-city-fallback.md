---
id: GOV-002
title: OSM API 0.6 fallback for city mode when Overpass is down
status: in-review
epic: EPIC-001
stories:
  - STORY-007
tasks:
  - TASK-021
implementer: "@milicaglumicic-speedstep"
branch: fix/TASK-021-osm-city-fallback
date: 2026-12-16
---

# GOV-002: OSM API 0.6 fallback for city mode when Overpass is down

## Summary of Changes
Updated `fetchCityData` in `src/services/overpass.ts` so city mode degrades gracefully across multiple live OSM data sources before falling back to the synthetic procedural city:
- Added `https://overpass.private.coffee/api/interpreter` as a third Overpass mirror.
- Sent `Accept: application/json`, switched Overpass query output from `out body geom;` to lighter `out tags geom;`, and tightened the Overpass bounding-box clamp from `0.045 × 0.065°` to `0.025 × 0.035°`.
- Added `fetchFromOsmMapApi(bounds)` using `https://api.openstreetmap.org/api/0.6/map?bbox=...` (JSON) when all Overpass endpoints fail or return no data.

## Key Technical / Fabrication Decisions
- **OSM API 0.6 `/map` as secondary fallback:** Does not depend on Overpass instances and returns standard JSON (`elements` with `node` and `way` objects).
- **Bounding-box & client-side resolution trade-offs:** OSM `/api/0.6/map` enforces a 50,000-node limit, so queries are clamped to `0.012 × 0.016°` around the viewport center with a 25 s timeout, and `way.nodes` → coordinates are resolved client-side via a `nodeMap`.
- **Keep `source: 'osm-overpass'`:** Preserves the existing live-OSM status label in the UI without requiring translation or type changes.
- **Usage policy note:** `api.openstreetmap.org` is primarily an editing API with strict usage limits; it is invoked only after all Overpass mirrors fail, never as the primary endpoint.

## Files Touched
- `src/services/overpass.ts`

## Verification Checklist (Definition of Done)
- [x] `npm run build` (`tsc --noEmit && vite build`) passes with 0 errors
- [ ] Exported STL / PNG / SVG checked for dimensions & validity — N/A (data-fetching service only; geometry builders unchanged)
- [ ] Bilingual `SR` / `EN` copy verified — N/A (no UI copy changed)
- [ ] Responsive layout checked (desktop & mobile) — N/A (no layout or CSS changed)
- [x] Linked to [`EVO-002`](../04-evolve/EVO-002-city-data-reliability.md) for outcome tracking
