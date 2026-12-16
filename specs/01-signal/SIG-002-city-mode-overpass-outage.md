---
id: SIG-002
title: City mode falls back to procedural preview when Overpass mirrors fail
type: problem
status: promoted
reported_by: "@milicaglumicic-speedstep"
date: 2026-12-16
area: 3d-maps
---

# SIG-002: City mode falls back to procedural preview when Overpass mirrors fail

## What did we observe? (Problem or Idea)
In city mode ("street view" / urban relief), clicking „Generiši" displays the warning:
`"Spoljni servis trenutno nije odgovorio — prikazan je proceduralni pregled. Klikni ponovo „Generiši” za ponovni pokušaj."`
and renders a synthetic procedural city instead of real buildings, roads, water, and parks.

## Who is affected?
- Buyers / parents / gift shoppers (cannot preview their real neighborhood or city)
- 3D printer / CNC operator (would receive procedural placeholder geometry instead of real city exports)

## Why does it matter?
Framed city relief maps are a core product; if real OpenStreetMap data fails to load, buyers see a fake grid city and lose trust before ordering, while the workshop cannot fabricate real city maps.

## Evidence / Examples
- `overpass-api.de/api/interpreter` returned HTTP 406 / 502.
- `overpass.kumi.systems/api/interpreter` returned an HTML error page: `runtime error: open64: 2 No such file or directory /opt/osm/db//osm3s_osm_base`.
- `api.openstreetmap.org/api/0.6/map` returned HTTP 200 with real OSM JSON data (~20 s for a `0.008° × 0.01°` urban bounding box).

## Next Step
- [x] Review and promote to `02-explore/` (`EPIC-001` / `STORY-007`)
