import * as THREE from 'three';
import {
  CityData,
  FabricationSettings,
  FrameSize,
  NormalizedPoint,
  TerrainGrid,
} from '../types/map';
import { smoothGrid } from '../services/elevation';

export interface TerrainBuildResult {
  geometry: THREE.BufferGeometry;
  normalizedHeights: Float32Array;
  width: number;
  height: number;
  triangles: number;
  totalThicknessMm: number;
}

export interface CityBuildResult {
  baseGeometry: THREE.BufferGeometry;
  waterGeometry: THREE.BufferGeometry;
  parksGeometry: THREE.BufferGeometry;
  roadsGeometry: THREE.BufferGeometry;
  buildingsGeometry: THREE.BufferGeometry;
  allExportGeometries: THREE.BufferGeometry[];
  triangles: number;
  totalThicknessMm: number;
}

/**
 * Builds a 100% watertight, Z-up millimeter manifold solid for 3D printing & CNC.
 * X: [-widthMm/2, +widthMm/2] (West -> East)
 * Y: [-heightMm/2, +heightMm/2] (South -> North)
 * Z: [0, baseThicknessMm + maxReliefHeightMm] (Flat build plate at Z = 0)
 */
export function buildTerrainSolidGeometry(
  grid: TerrainGrid,
  frame: FrameSize,
  settings: FabricationSettings
): TerrainBuildResult {
  const cols = grid.width;
  const rows = grid.height;
  const widthMm = frame.innerWidthMm;
  const heightMm = frame.innerHeightMm;
  const baseMm = settings.baseThicknessMm;
  const maxReliefMm = settings.maxReliefHeightMm;

  const smoothed =
    settings.smoothing > 0
      ? smoothGrid(grid.elevations, cols, rows, settings.smoothing)
      : grid.elevations;

  let minE = Infinity;
  let maxE = -Infinity;
  for (let i = 0; i < smoothed.length; i++) {
    const v = smoothed[i];
    if (v < minE) minE = v;
    if (v > maxE) maxE = v;
  }
  const span = Math.max(1, maxE - minE);

  // Normalized 0..1 relief values (with exaggeration curve clamped smoothly)
  const normalizedHeights = new Float32Array(cols * rows);
  const heightsZ = new Float32Array(cols * rows);
  let actualMaxZ = baseMm;

  for (let i = 0; i < smoothed.length; i++) {
    const rawNorm = (smoothed[i] - minE) / span;
    // Apply vertical exaggeration gently while preserving peak ceiling
    const exag = Math.min(1, Math.pow(rawNorm, 1 / Math.max(0.5, Math.sqrt(settings.exaggeration))) * (0.72 + 0.28 * Math.min(1, settings.exaggeration / 2.2)));
    const clamped = Math.max(0, Math.min(1, settings.exaggeration === 1 ? rawNorm : exag));
    normalizedHeights[i] = clamped;
    const z = baseMm + clamped * maxReliefMm;
    heightsZ[i] = z;
    if (z > actualMaxZ) actualMaxZ = z;
  }

  // Helper to get X, Y in mm for grid (c, r) where r=0 is North (+Y)
  const getX = (c: number) => (c / (cols - 1) - 0.5) * widthMm;
  const getY = (r: number) => (0.5 - r / (rows - 1)) * heightMm;

  const topTriCount = (cols - 1) * (rows - 1) * 2;
  const sideTriCount = ((cols - 1) * 2 + (rows - 1) * 2) * 2;
  const bottomTriCount = (cols - 1) * 2 + (rows - 1) * 2;
  const totalTriangles = topTriCount + sideTriCount + bottomTriCount;

  const positions = new Float32Array(totalTriangles * 9);
  let ptr = 0;

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    positions[ptr++] = ax;
    positions[ptr++] = ay;
    positions[ptr++] = az;
    positions[ptr++] = bx;
    positions[ptr++] = by;
    positions[ptr++] = bz;
    positions[ptr++] = cx;
    positions[ptr++] = cy;
    positions[ptr++] = cz;
  };

  // 1. Top terrain surface (CCW looking from +Z)
  for (let r = 0; r < rows - 1; r++) {
    const y0 = getY(r);
    const y1 = getY(r + 1);
    for (let c = 0; c < cols - 1; c++) {
      const x0 = getX(c);
      const x1 = getX(c + 1);

      const z00 = heightsZ[r * cols + c];
      const z10 = heightsZ[r * cols + (c + 1)];
      const z01 = heightsZ[(r + 1) * cols + c];
      const z11 = heightsZ[(r + 1) * cols + (c + 1)];

      // Triangle 1: (x0,y0) -> (x0,y1) -> (x1,y0)  (y1 < y0 so CCW in XY)
      pushTri(x0, y0, z00, x0, y1, z01, x1, y0, z10);
      // Triangle 2: (x1,y0) -> (x0,y1) -> (x1,y1)
      pushTri(x1, y0, z10, x0, y1, z01, x1, y1, z11);
    }
  }

  // 2. Side walls (outward normals)
  // North edge (r = 0, normal +Y)
  const yNorth = getY(0);
  for (let c = 0; c < cols - 1; c++) {
    const x0 = getX(c);
    const x1 = getX(c + 1);
    const z0 = heightsZ[c];
    const z1 = heightsZ[c + 1];
    pushTri(x0, yNorth, z0, x1, yNorth, z1, x1, yNorth, 0);
    pushTri(x0, yNorth, z0, x1, yNorth, 0, x0, yNorth, 0);
  }

  // South edge (r = rows - 1, normal -Y)
  const ySouth = getY(rows - 1);
  for (let c = 0; c < cols - 1; c++) {
    const x0 = getX(c);
    const x1 = getX(c + 1);
    const z0 = heightsZ[(rows - 1) * cols + c];
    const z1 = heightsZ[(rows - 1) * cols + (c + 1)];
    pushTri(x0, ySouth, z0, x0, ySouth, 0, x1, ySouth, 0);
    pushTri(x0, ySouth, z0, x1, ySouth, 0, x1, ySouth, z1);
  }

  // West edge (c = 0, normal -X)
  const xWest = getX(0);
  for (let r = 0; r < rows - 1; r++) {
    const y0 = getY(r);
    const y1 = getY(r + 1);
    const z0 = heightsZ[r * cols];
    const z1 = heightsZ[(r + 1) * cols];
    pushTri(xWest, y0, z0, xWest, y0, 0, xWest, y1, 0);
    pushTri(xWest, y0, z0, xWest, y1, 0, xWest, y1, z1);
  }

  // East edge (c = cols - 1, normal +X)
  const xEast = getX(cols - 1);
  for (let r = 0; r < rows - 1; r++) {
    const y0 = getY(r);
    const y1 = getY(r + 1);
    const z0 = heightsZ[r * cols + (cols - 1)];
    const z1 = heightsZ[(r + 1) * cols + (cols - 1)];
    pushTri(xEast, y0, z0, xEast, y1, z1, xEast, y1, 0);
    pushTri(xEast, y0, z0, xEast, y1, 0, xEast, y0, 0);
  }

  // 3. Watertight bottom cap at Z = 0 (fan from (0,0,0) to every perimeter segment, normal -Z)
  // North perimeter (x0 -> x1)
  for (let c = 0; c < cols - 1; c++) {
    pushTri(0, 0, 0, getX(c), yNorth, 0, getX(c + 1), yNorth, 0);
  }
  // East perimeter (y0 -> y1, downward)
  for (let r = 0; r < rows - 1; r++) {
    pushTri(0, 0, 0, xEast, getY(r), 0, xEast, getY(r + 1), 0);
  }
  // South perimeter (x1 -> x0)
  for (let c = cols - 1; c > 0; c--) {
    pushTri(0, 0, 0, getX(c), ySouth, 0, getX(c - 1), ySouth, 0);
  }
  // West perimeter (y1 -> y0, upward)
  for (let r = rows - 1; r > 0; r--) {
    pushTri(0, 0, 0, xWest, getY(r), 0, xWest, getY(r - 1), 0);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  return {
    geometry,
    normalizedHeights,
    width: cols,
    height: rows,
    triangles: totalTriangles,
    totalThicknessMm: actualMaxZ,
  };
}

function mergeNonIndexedGeometries(
  geometries: THREE.BufferGeometry[]
): THREE.BufferGeometry {
  if (geometries.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    return empty;
  }

  const normalized: THREE.BufferGeometry[] = [];
  let totalFloats = 0;

  for (const g of geometries) {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    const pos = nonIdx.getAttribute('position');
    if (pos && pos.count >= 3) {
      normalized.push(nonIdx);
      totalFloats += pos.count * 3;
    }
  }

  const mergedPositions = new Float32Array(totalFloats);
  let offset = 0;
  for (const g of normalized) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    mergedPositions.set(pos.array as Float32Array, offset);
    offset += pos.count * 3;
    if (!geometries.includes(g)) {
      g.dispose();
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(mergedPositions, 3));
  out.computeVertexNormals();
  return out;
}

function createPolygonPrism(
  polygon: NormalizedPoint[],
  widthMm: number,
  heightMm: number,
  zBottom: number,
  depth: number
): THREE.BufferGeometry | null {
  if (polygon.length < 3 || depth <= 0.05) return null;

  // Deduplicate adjacent identical vertices
  const pts: THREE.Vector2[] = [];
  for (const p of polygon) {
    const x = (p.x - 0.5) * widthMm;
    const y = (0.5 - p.y) * heightMm;
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(prev.x - x, prev.y - y) > 0.15) {
      pts.push(new THREE.Vector2(x, y));
    }
  }
  if (pts.length >= 2 && pts[0].distanceTo(pts[pts.length - 1]) < 0.15) {
    pts.pop();
  }
  if (pts.length < 3) return null;

  // Check signed area to reject degenerate slivers
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  if (Math.abs(area2) < 0.25) return null;

  const shape = new THREE.Shape(pts);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geom.translate(0, 0, zBottom);
  return geom;
}

function createRoadRibbon(
  points: NormalizedPoint[],
  widthMm: number,
  heightMm: number,
  roadWidthMm: number,
  zBottom: number,
  roadHeightMm: number
): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const halfW = roadWidthMm / 2;

  for (let i = 0; i < points.length - 1; i++) {
    const ax = (points[i].x - 0.5) * widthMm;
    const ay = (0.5 - points[i].y) * heightMm;
    const bx = (points[i + 1].x - 0.5) * widthMm;
    const by = (0.5 - points[i + 1].y) * heightMm;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 0.2) continue;

    const nx = (-dy / len) * halfW;
    const ny = (dx / len) * halfW;
    // Slight endcap overlap so corners fuse cleanly
    const ex = (dx / len) * (halfW * 0.45);
    const ey = (dy / len) * (halfW * 0.45);

    const shape = new THREE.Shape([
      new THREE.Vector2(ax - ex + nx, ay - ey + ny),
      new THREE.Vector2(bx + ex + nx, by + ey + ny),
      new THREE.Vector2(bx + ex - nx, by + ey - ny),
      new THREE.Vector2(ax - ex - nx, ay - ey - ny),
    ]);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: roadHeightMm,
      bevelEnabled: false,
    });
    g.translate(0, 0, zBottom);
    out.push(g);
  }
  return out;
}

export function buildCityMeshes(
  city: CityData,
  frame: FrameSize,
  settings: FabricationSettings
): CityBuildResult {
  const widthMm = frame.innerWidthMm;
  const heightMm = frame.innerHeightMm;
  const baseMm = settings.baseThicknessMm;

  // 1. Solid rectangular base plate (Z = 0 .. baseMm)
  const baseRaw = new THREE.BoxGeometry(widthMm, heightMm, baseMm);
  baseRaw.translate(0, 0, baseMm / 2);
  const baseGeometry = mergeNonIndexedGeometries([baseRaw]);
  baseRaw.dispose();

  // 2. Park pads (subtle 0.40mm ground relief, BELOW water so lakes/rivers are never buried)
  const parkParts: THREE.BufferGeometry[] = [];
  for (const p of city.parks) {
    const g = createPolygonPrism(p.polygon, widthMm, heightMm, baseMm - 0.1, 0.5);
    if (g) parkParts.push(g);
  }
  const parksGeometry = mergeNonIndexedGeometries(parkParts);
  parkParts.forEach((g) => g.dispose());

  // 3. Water layer (0.75mm raised pad above parks + linear river/canal/stream ribbons)
  const waterParts: THREE.BufferGeometry[] = [];
  for (const w of city.water) {
    const g = createPolygonPrism(w.polygon, widthMm, heightMm, baseMm - 0.1, 0.85);
    if (g) waterParts.push(g);
  }
  for (const wl of city.waterLines ?? []) {
    const wlW = wl.tier === 'river' ? 3.2 : wl.tier === 'canal' ? 2.2 : 1.4;
    const segs = createRoadRibbon(
      wl.points,
      widthMm,
      heightMm,
      wlW,
      baseMm - 0.1,
      0.85
    );
    waterParts.push(...segs);
  }
  const waterGeometry = mergeNonIndexedGeometries(waterParts);
  waterParts.forEach((g) => g.dispose());

  // 4. Road ribbons (tiered widths and crisp 1.2..1.8mm relief above parks & water)
  const roadParts: THREE.BufferGeometry[] = [];
  for (const road of city.roads) {
    const roadW =
      road.tier === 'motorway'
        ? 2.8
        : road.tier === 'primary'
          ? 2.1
          : road.tier === 'secondary'
            ? 1.5
            : 1.0;
    const roadH =
      road.tier === 'motorway'
        ? 1.95
        : road.tier === 'primary'
          ? 1.75
          : road.tier === 'secondary'
            ? 1.55
            : 1.35;
    const segs = createRoadRibbon(
      road.points,
      widthMm,
      heightMm,
      roadW,
      baseMm - 0.15,
      roadH
    );
    roadParts.push(...segs);
  }
  const roadsGeometry = mergeNonIndexedGeometries(roadParts);
  roadParts.forEach((g) => g.dispose());

  // 5. Extruded 3D buildings scaled to maxReliefHeightMm
  const buildingParts: THREE.BufferGeometry[] = [];
  let maxBuildingH = 12;
  for (const b of city.buildings) {
    if (b.heightMeters > maxBuildingH) maxBuildingH = b.heightMeters;
  }
  const scaleFactor =
    (settings.maxReliefHeightMm / Math.max(15, maxBuildingH)) *
    settings.buildingScale;

  let actualMaxZ = baseMm + 2;
  for (const b of city.buildings) {
    const hMm = Math.min(
      settings.maxReliefHeightMm * 1.15,
      Math.max(2.0, b.heightMeters * scaleFactor)
    );
    const g = createPolygonPrism(
      b.polygon,
      widthMm,
      heightMm,
      baseMm - 0.2,
      hMm + 0.2
    );
    if (g) {
      buildingParts.push(g);
      if (baseMm + hMm > actualMaxZ) actualMaxZ = baseMm + hMm;
    }
  }
  const buildingsGeometry = mergeNonIndexedGeometries(buildingParts);
  buildingParts.forEach((g) => g.dispose());

  const allExportGeometries = [
    baseGeometry,
    waterGeometry,
    parksGeometry,
    roadsGeometry,
    buildingsGeometry,
  ];

  let triangles = 0;
  for (const g of allExportGeometries) {
    const pos = g.getAttribute('position');
    if (pos) triangles += Math.floor(pos.count / 3);
  }

  return {
    baseGeometry,
    waterGeometry,
    parksGeometry,
    roadsGeometry,
    buildingsGeometry,
    allExportGeometries,
    triangles,
    totalThicknessMm: actualMaxZ,
  };
}
