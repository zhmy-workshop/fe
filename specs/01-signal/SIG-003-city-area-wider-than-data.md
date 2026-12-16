---
id: SIG-003
title: City relief renders as a small patch when selected area exceeds ~4 km
type: problem
status: new
reported_by: "@milicaglumicic-speedstep"
date: 2026-12-16
area: 3d-maps
---

# SIG-003: City relief renders as a small patch when selected area exceeds ~4 km

## What did we observe? (Problem or Idea)
When selecting an area wider than ~4 km in city mode (e.g. Bela Crkva inside a `460 × 360 mm` frame), the generated 3D city model only renders as a small dense cluster in the center of the wooden frame, leaving wide empty margins around it.

Proposed direction: limit the viewfinder in city mode so the frame fits at most ~4 km.

## Who is affected?
- Buyers / parents / gift shoppers (the 3D preview does not fill the framed area they selected)
- 3D printer / CNC operator (exports have empty baseplate margins around a miniature center cluster)

## Why does it matter?
Buyers expect the area inside the map viewfinder to fill the wooden frame edge-to-edge. When the fetched data window is smaller than the selected viewfinder bounds, projecting fetched features against the full bounds shrinks the city inside the frame.

## Evidence / Examples
- In `src/services/overpass.ts`, city data queries are clamped around the viewport center to stay within API limits, while `src/components/MapSelector.tsx` allows zooming out arbitrarily wide in city mode (only showing a passive text hint above 4.2 km).
- Observed on Bela Crkva (`460 × 360 mm` frame): buildings and streets clustered in the center with empty margins around them.

## Next Step
- [ ] Review and promote to `02-explore/` (link resulting `EPIC-NNN` / `STORY-NNN` here)
