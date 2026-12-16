---
id: EVO-001
title: Framed 3D Map Studio v1 — Workshop & Buyer Outcomes
status: observing
epic: EPIC-001
govern_refs:
  - GOV-001
owner: "@zhy1co"
started: 2026-12-16
last_reviewed: 2026-12-16
---

# EVO-001: Framed 3D Map Studio v1 — Workshop & Buyer Outcomes

## Target Outcomes & Success Metrics
| Metric | Target | Current | Notes |
|---|---|---|---|
| Map-to-slicer prep time per order | < 3 min | Observing | Previously 30–90 min manual GIS prep |
| First physical 3D print test (PLA, 180×180 mm) | Manifold, zero slicing repair errors | Pending test | Slice in Bambu Studio / PrusaSlicer |
| First CNC relief test (16-bit PNG, beech) | Smooth slopes, no 8-bit stair-steps | Pending test | Test in Aspire / VCarve / Fusion 360 |
| First laser/2.5D CNC contour test (SVG) | Accurate mm fit inside wood frame | Pending test | Check +0.5 mm rabbet clearance |
| Buyer usability (pick place → 3D preview → order) | Smooth on desktop & mobile | Pending feedback | Collect from first 5 test users |

## Physical Test Log (Update as you print & carve!)
- **Test #1 — Terrain STL (Planina Tara, 20×20 cm):** _Not yet printed — record nozzle, layer height, print time, and fit inside oak frame._
- **Test #2 — City STL (Beograd — Kalemegdan, 20×20 cm):** _Not yet printed — check minimum road/building wall thickness with 0.4 mm nozzle._
- **Test #3 — CNC 16-bit Heightmap (Beech wood):** _Not yet carved — record bit size, stepover, and carving duration._

## Follow-Up Signals Spawned
When real prints, CNC carves, or early buyers reveal improvements, log them in `specs/01-signal/` and link them here:
- [ ] _Example: `SIG-002`: Minimum road/building thickness guard for 0.4 mm FDM nozzles_
- [ ] _Example: `SIG-003`: Online order submission to email/Viber + saved STL job archive_
