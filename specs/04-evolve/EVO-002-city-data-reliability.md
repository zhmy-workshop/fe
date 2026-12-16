---
id: EVO-002
title: City data reliability & Overpass fallback outcomes
status: observing
epic: EPIC-001
govern_refs:
  - GOV-002
owner: "@milicaglumicic-speedstep"
started: 2026-12-16
last_reviewed: 2026-12-16
---

# EVO-002: City data reliability & Overpass fallback outcomes

## Target Outcomes & Success Metrics
| Metric | Target | Current | Notes |
|---|---|---|---|
| City generations using live OSM data | ≥ 95% | TBD | Measured across Overpass + OSM API 0.6 fallback |
| Generation latency via OSM API fallback | < 25 s | TBD | Clamped `0.012 × 0.016°` urban bbox |
| Procedural fallback rate | < 5% | TBD | Should only trigger when offline or all live APIs fail |

## Real-World Workshop & Buyer Observations
- **What worked well:** TBD after user verification in local studio.
- **What caused friction or defects:** TBD.

## Physical Test Log (3D Print / CNC / Wood Frame)
- **Test #1 (2026-12-16, local API verification):** Overpass mirrors (`overpass-api.de`, `overpass.kumi.systems`) failed; `api.openstreetmap.org/api/0.6/map` returned HTTP 200 with real urban elements in ~20 s. Browser end-to-end click test pending user confirmation.

## Follow-Up Signals Spawned
Link any newly discovered improvements or bugs back to Stage 1 (`01-signal/`):
- [ ] `SIG-NNN`: Add a lightweight server-side proxy/cache for city map data so requests do not rely on `api.openstreetmap.org` rate limits.
- [ ] `SIG-NNN`: Display which live data source (`Overpass` vs `OSM Map API`) served the city preview in the UI stats bar.
