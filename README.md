# žmi_radionica (`zhmy_workshop`)

Web storefront and interactive **3D Printed & CNC Wooden-Framed Map Studio** for **žmi_radionica** — a Serbian workshop crafting custom 3D printed & CNC maps in solid wood frames, educational toys, bespoke 3D prints, and custom kids furniture.

## Features (v1 — Framed 3D Map Studio)

- **Interactive Area Selection (Leaflet + OpenStreetMap + Nominatim Search)**
  - Search any city, mountain, river, or address worldwide, or pick curated Serbian/regional presets (Tara, Beograd, Kopaonik, Novi Sad, Uvac, Durmitor).
  - Aspect-ratio-locked viewfinder synchronized to the chosen wooden frame size (`20×20`, `30×30`, `30×40`, `40×50 cm`).
- **Dual Map Modes**
  - **Terrain / Topographic Relief**: Fetches real elevation tiles (AWS Terrarium DEM), applies bilinear resampling & smoothing, and builds a watertight solid relief mesh.
  - **City Map**: Fetches real OpenStreetMap roads, water, parks, and buildings via Overpass API and extrudes 3D city blocks with tiered road widths.
  - Graceful procedural fallback when offline or rate-limited.
- **Live 3D Wooden-Framed Preview (Three.js)**
  - Real-time orbit preview with solid wood frame finishes (Natural Oak, Dark Walnut, Nordic Ash, Charcoal Ash), 3D print / CNC materials, and live engraved plaque text.
- **Production-Ready Fabrication Exports (True Millimeter Scale)**
  - **Binary `.STL`**: Watertight Z-up manifold solid scaled in exact millimeters for Bambu Studio, PrusaSlicer, Cura, Vectric Aspire, or Fusion 360.
  - **16-bit Grayscale `.PNG` Heightmap**: 65,535 smooth elevation levels for stair-step-free 3D CNC relief carving.
  - **Layered `.SVG`**: True-millimeter marching-squares elevation contour slices (Terrain mode) or separated vector layers (City mode) for 2.5D CNC routing and laser cutting.
  - **Workshop Job Sheet `.JSON`**: Frame cut list, rabbet dimensions, geo-bounds, engraving copy, and fabrication metadata.
- **Bilingual Storefront (`SR` / `EN`) & Dual Currency (`RSD` / `EUR`)** + Order Summary Drawer.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
