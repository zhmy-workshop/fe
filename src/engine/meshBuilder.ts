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

export interface UnifiedBuildResult {
  baseGeometry: THREE.BufferGeometry;
  waterGeometry: THREE.BufferGeometry;
  parksGeometry: THREE.BufferGeometry;
  roadsGeometry: THREE.BufferGeometry;
  buildingsGeometry: THREE.BufferGeometry;
  allExportGeometries: THREE.BufferGeometry[];
  normalizedHeights: Float32Array;
  width: number;
  height: number;
  triangles: number;
  totalThicknessMm: number;
  waterCutoutCells: number;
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
  depth: number,
  holes?: NormalizedPoint[][]
): THREE.BufferGeometry | null {
  if (polygon.length < 3 || depth <= 0.05) return null;

  const toCleanVec2 = (ring: NormalizedPoint[]): THREE.Vector2[] => {
    const out: THREE.Vector2[] = [];
    for (const p of ring) {
      const x = (p.x - 0.5) * widthMm;
      const y = (0.5 - p.y) * heightMm;
      const prev = out[out.length - 1];
      if (!prev || Math.hypot(prev.x - x, prev.y - y) > 0.15) {
        out.push(new THREE.Vector2(x, y));
      }
    }
    if (out.length >= 2 && out[0].distanceTo(out[out.length - 1]) < 0.15) {
      out.pop();
    }
    return out;
  };

  // Deduplicate adjacent identical vertices
  const pts = toCleanVec2(polygon);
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
  if (holes && holes.length > 0) {
    for (const holeRing of holes) {
      const holePts = toCleanVec2(holeRing);
      if (holePts.length >= 3) {
        shape.holes.push(new THREE.Path(holePts));
      }
    }
  }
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

interface PolyBBox {
  poly: NormalizedPoint[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function toPolyBBox(poly: NormalizedPoint[]): PolyBBox {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { poly, minX, maxX, minY, maxY };
}

function pointInPolyBBox(x: number, y: number, pb: PolyBBox): boolean {
  if (x < pb.minX || x > pb.maxX || y < pb.minY || y > pb.maxY) return false;
  const poly = pb.poly;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const ex = px - (ax + t * dx);
  const ey = py - (ay + t * dy);
  return ex * ex + ey * ey;
}

const ELEV_STOPS: Array<{ t: number; c: THREE.Color }> = [
  { t: 0.0, c: new THREE.Color('#7aa367') }, // lowland valley green
  { t: 0.25, c: new THREE.Color('#5f8c4f') }, // forest green
  { t: 0.52, c: new THREE.Color('#8a8659') }, // highland olive / brown
  { t: 0.72, c: new THREE.Color('#877f76') }, // alpine rock
  { t: 0.87, c: new THREE.Color('#b6b8ba') }, // high grey stone
  { t: 1.0, c: new THREE.Color('#f2f5f8') }, // snow peak
];

const COLOR_GREENERY = new THREE.Color('#5a8f54');
const COLOR_URBAN_BASE = new THREE.Color('#d4d3ce');

function sampleHypsometricColor(norm: number, out: THREE.Color): void {
  const t = Math.max(0, Math.min(1, norm));
  for (let i = 0; i < ELEV_STOPS.length - 1; i++) {
    const a = ELEV_STOPS[i];
    const b = ELEV_STOPS[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / Math.max(1e-6, b.t - a.t);
      out.copy(a.c).lerp(b.c, f);
      return;
    }
  }
  out.copy(ELEV_STOPS[ELEV_STOPS.length - 1].c);
}

function createSlopedRoadRibbon(
  points: NormalizedPoint[],
  widthMm: number,
  heightMm: number,
  roadWidthMm: number,
  sampleZ: (nx: number, ny: number) => number,
  heightAboveMm: number,
  sinkBelowMm = 0.5
): THREE.BufferGeometry | null {
  if (points.length < 2) return null;
  const halfW = roadWidthMm / 2;
  const segTris: number[] = [];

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
    segTris.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const ax = (p0.x - 0.5) * widthMm;
    const ay = (0.5 - p0.y) * heightMm;
    const bx = (p1.x - 0.5) * widthMm;
    const by = (0.5 - p1.y) * heightMm;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 0.2) continue;

    const nx = (-dy / len) * halfW;
    const ny = (dx / len) * halfW;
    const ex = (dx / len) * (halfW * 0.35);
    const ey = (dy / len) * (halfW * 0.35);

    const za = sampleZ(p0.x, p0.y);
    const zb = sampleZ(p1.x, p1.y);
    const zaTop = za + heightAboveMm;
    const zaBot = Math.max(0.05, za - sinkBelowMm);
    const zbTop = zb + heightAboveMm;
    const zbBot = Math.max(0.05, zb - sinkBelowMm);

    // 4 corners at start (aL, aR) and end (bL, bR)
    const aLx = ax - ex + nx;
    const aLy = ay - ey + ny;
    const aRx = ax - ex - nx;
    const aRy = ay - ey - ny;
    const bLx = bx + ex + nx;
    const bLy = by + ey + ny;
    const bRx = bx + ex - nx;
    const bRy = by + ey - ny;

    // Top face (CCW looking from +Z)
    pushTri(aLx, aLy, zaTop, aRx, aRy, zaTop, bRx, bRy, zbTop);
    pushTri(aLx, aLy, zaTop, bRx, bRy, zbTop, bLx, bLy, zbTop);
    // Bottom face (CW looking from +Z)
    pushTri(aLx, aLy, zaBot, bRx, bRy, zbBot, aRx, aRy, zaBot);
    pushTri(aLx, aLy, zaBot, bLx, bLy, zbBot, bRx, bRy, zbBot);
    // Left side wall
    pushTri(aLx, aLy, zaTop, bLx, bLy, zbTop, bLx, bLy, zbBot);
    pushTri(aLx, aLy, zaTop, bLx, bLy, zbBot, aLx, aLy, zaBot);
    // Right side wall
    pushTri(aRx, aRy, zaTop, aRx, aRy, zaBot, bRx, bRy, zbBot);
    pushTri(aRx, aRy, zaTop, bRx, bRy, zbBot, bRx, bRy, zbTop);
    // Start cap
    pushTri(aLx, aLy, zaTop, aLx, aLy, zaBot, aRx, aRy, zaBot);
    pushTri(aLx, aLy, zaTop, aRx, aRy, zaBot, aRx, aRy, zaTop);
    // End cap
    pushTri(bLx, bLy, zbTop, bRx, bRy, zbBot, bLx, bLy, zbBot);
    pushTri(bLx, bLy, zbTop, bRx, bRy, zbTop, bRx, bRy, zbBot);
  }

  if (segTris.length === 0) return null;
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segTris), 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Option A Unified Map Mesh Builder:
 * Combines real DEM elevation with OSM water, greenery, roads, and 3D buildings,
 * vertex-painted natural colors (SIG-004), and optional watertight water through-hole cutouts (SIG-005).
 */
export function buildUnifiedMapMeshes(
  terrainGrid: TerrainGrid | null,
  cityData: CityData | null,
  frame: FrameSize,
  settings: FabricationSettings
): UnifiedBuildResult {
  const widthMm = frame.innerWidthMm;
  const heightMm = frame.innerHeightMm;
  const baseMm = settings.baseThicknessMm;
  const hasElevation = Boolean(settings.layers.elevation && terrainGrid);

  const cols = hasElevation
    ? terrainGrid!.width
    : 120;
  const rows = hasElevation
    ? terrainGrid!.height
    : Math.max(40, Math.round(120 * (heightMm / widthMm)));

  const normalizedHeights = new Float32Array(cols * rows);
  const heightsZ = new Float32Array(cols * rows);
  let elevSpanM = 0;
  let actualMaxZ = baseMm;

  if (hasElevation && terrainGrid) {
    const smoothed =
      settings.smoothing > 0
        ? smoothGrid(terrainGrid.elevations, cols, rows, settings.smoothing)
        : terrainGrid.elevations;

    let minE = Infinity;
    let maxE = -Infinity;
    for (let i = 0; i < smoothed.length; i++) {
      const v = smoothed[i];
      if (v < minE) minE = v;
      if (v > maxE) maxE = v;
    }
    elevSpanM = Math.max(0, maxE - minE);
    const span = Math.max(1, elevSpanM);

    // Damp relief realistically when combined with 3D buildings on flat towns
    const reliefScale = settings.layers.buildings
      ? Math.min(1, Math.max(0.22, elevSpanM / 120))
      : 1;
    const effectiveMaxReliefMm = settings.maxReliefHeightMm * reliefScale;

    for (let i = 0; i < smoothed.length; i++) {
      const rawNorm = (smoothed[i] - minE) / span;
      const exag = Math.min(
        1,
        Math.pow(rawNorm, 1 / Math.max(0.5, Math.sqrt(settings.exaggeration))) *
          (0.72 + 0.28 * Math.min(1, settings.exaggeration / 2.2))
      );
      const clamped = Math.max(
        0,
        Math.min(1, settings.exaggeration === 1 ? rawNorm : exag)
      );
      normalizedHeights[i] = clamped;
      const z = baseMm + clamped * effectiveMaxReliefMm;
      heightsZ[i] = z;
      if (z > actualMaxZ) actualMaxZ = z;
    }
  } else {
    heightsZ.fill(baseMm);
    normalizedHeights.fill(0);
  }

  const sampleZ = (nx: number, ny: number): number => {
    const cx = Math.max(0, Math.min(1, nx)) * (cols - 1);
    const cy = Math.max(0, Math.min(1, ny)) * (rows - 1);
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const x1 = Math.min(cols - 1, x0 + 1);
    const y1 = Math.min(rows - 1, y0 + 1);
    const fx = cx - x0;
    const fy = cy - y0;
    const z00 = heightsZ[y0 * cols + x0];
    const z10 = heightsZ[y0 * cols + x1];
    const z01 = heightsZ[y1 * cols + x0];
    const z11 = heightsZ[y1 * cols + x1];
    return (
      z00 * (1 - fx) * (1 - fy) +
      z10 * fx * (1 - fy) +
      z01 * (1 - fx) * fy +
      z11 * fx * fy
    );
  };

  // Rasterize water cell mask (used when waterCutout is enabled)
  const cellCols = cols - 1;
  const cellRows = rows - 1;
  const waterCellMask = new Uint8Array(cellCols * cellRows);
  let waterCutoutCells = 0;

  if (settings.layers.water && settings.waterCutout && cityData) {
    const waterBoxes = cityData.water.map((w) => ({
      outer: toPolyBBox(w.polygon),
      holes: (w.holes ?? []).map(toPolyBBox),
    }));
    const minCell = Math.max(1 / cellCols, 1 / cellRows) * 0.85;
    const lineSegs = (cityData.waterLines ?? []).flatMap((wl) => {
      const r = Math.max(
        minCell,
        wl.tier === 'river' ? 0.012 : wl.tier === 'canal' ? 0.0085 : 0.006
      );
      const rSq = r * r;
      const out: Array<{
        ax: number;
        ay: number;
        bx: number;
        by: number;
        minX: number;
        maxX: number;
        minY: number;
        maxY: number;
        rSq: number;
      }> = [];
      for (let i = 0; i < wl.points.length - 1; i++) {
        const a = wl.points[i];
        const b = wl.points[i + 1];
        out.push({
          ax: a.x,
          ay: a.y,
          bx: b.x,
          by: b.y,
          minX: Math.min(a.x, b.x) - r,
          maxX: Math.max(a.x, b.x) + r,
          minY: Math.min(a.y, b.y) - r,
          maxY: Math.max(a.y, b.y) + r,
          rSq,
        });
      }
      return out;
    });

    if (waterBoxes.length > 0 || lineSegs.length > 0) {
      for (let r = 0; r < cellRows; r++) {
        const ny = (r + 0.5) / cellRows;
        for (let c = 0; c < cellCols; c++) {
          const nx = (c + 0.5) / cellCols;
          let hit = false;
          for (let i = 0; i < waterBoxes.length; i++) {
            const wb = waterBoxes[i];
            if (pointInPolyBBox(nx, ny, wb.outer)) {
              let inHole = false;
              for (let h = 0; h < wb.holes.length; h++) {
                if (pointInPolyBBox(nx, ny, wb.holes[h])) {
                  inHole = true;
                  break;
                }
              }
              if (!inHole) {
                hit = true;
                break;
              }
            }
          }
          if (!hit) {
            for (let i = 0; i < lineSegs.length; i++) {
              const s = lineSegs[i];
              if (
                nx >= s.minX &&
                nx <= s.maxX &&
                ny >= s.minY &&
                ny <= s.maxY &&
                distToSegSq(nx, ny, s.ax, s.ay, s.bx, s.by) <= s.rSq
              ) {
                hit = true;
                break;
              }
            }
          }
          if (hit) {
            waterCellMask[r * cellCols + c] = 1;
            waterCutoutCells++;
            // Zero cutout corners in heightmap export
            normalizedHeights[r * cols + c] = 0;
            normalizedHeights[r * cols + (c + 1)] = 0;
            normalizedHeights[(r + 1) * cols + c] = 0;
            normalizedHeights[(r + 1) * cols + (c + 1)] = 0;
          }
        }
      }
    }
  }

  // Rasterize greenery mask onto base vertices for natural slope painting (zero Z-fighting)
  const greenVertMask = new Uint8Array(cols * rows);
  if (settings.layers.greenery && cityData && cityData.parks.length > 0) {
    const parkBoxes = cityData.parks.map((p) => toPolyBBox(p.polygon));
    for (let r = 0; r < rows; r++) {
      const ny = r / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const nx = c / (cols - 1);
        for (let i = 0; i < parkBoxes.length; i++) {
          if (pointInPolyBBox(nx, ny, parkBoxes[i])) {
            greenVertMask[r * cols + c] = 1;
            break;
          }
        }
      }
    }
  }

  // Precompute vertex colors for baseGeometry
  const vertColorsR = new Float32Array(cols * rows);
  const vertColorsG = new Float32Array(cols * rows);
  const vertColorsB = new Float32Array(cols * rows);
  const tmpColor = new THREE.Color();
  const urbanBlend =
    hasElevation && settings.layers.buildings && elevSpanM < 60
      ? 1 - elevSpanM / 60
      : 0;

  for (let i = 0; i < cols * rows; i++) {
    if (greenVertMask[i] === 1) {
      tmpColor.copy(COLOR_GREENERY);
    } else if (hasElevation) {
      sampleHypsometricColor(normalizedHeights[i], tmpColor);
      if (urbanBlend > 0) {
        tmpColor.lerp(COLOR_URBAN_BASE, urbanBlend * 0.85);
      }
    } else {
      tmpColor.copy(COLOR_URBAN_BASE);
    }
    vertColorsR[i] = tmpColor.r;
    vertColorsG[i] = tmpColor.g;
    vertColorsB[i] = tmpColor.b;
  }

  const getX = (c: number) => (c / cellCols - 0.5) * widthMm;
  const getY = (r: number) => (0.5 - r / cellRows) * heightMm;

  const posOut: number[] = [];
  const colOut: number[] = [];
  const sideColor = new THREE.Color('#cfc9bc');

  const isCut = (r: number, c: number) =>
    r < 0 ||
    r >= cellRows ||
    c < 0 ||
    c >= cellCols ||
    waterCellMask[r * cellCols + c] === 1;

  const pushTriC = (
    ax: number,
    ay: number,
    az: number,
    ar: number,
    ag: number,
    ab: number,
    bx: number,
    by: number,
    bz: number,
    br: number,
    bg: number,
    bb: number,
    cx: number,
    cy: number,
    cz: number,
    cr: number,
    cg: number,
    cb: number
  ) => {
    posOut.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    colOut.push(ar, ag, ab, br, bg, bb, cr, cg, cb);
  };

  for (let r = 0; r < cellRows; r++) {
    const y0 = getY(r);
    const y1 = getY(r + 1);
    for (let c = 0; c < cellCols; c++) {
      if (waterCellMask[r * cellCols + c] === 1) continue;

      const x0 = getX(c);
      const x1 = getX(c + 1);
      const tl = r * cols + c;
      const tr = r * cols + (c + 1);
      const bl = (r + 1) * cols + c;
      const br = (r + 1) * cols + (c + 1);

      const zTL = heightsZ[tl];
      const zTR = heightsZ[tr];
      const zBL = heightsZ[bl];
      const zBR = heightsZ[br];

      // Top face (CCW looking from +Z)
      pushTriC(
        x0, y0, zTL, vertColorsR[tl], vertColorsG[tl], vertColorsB[tl],
        x0, y1, zBL, vertColorsR[bl], vertColorsG[bl], vertColorsB[bl],
        x1, y0, zTR, vertColorsR[tr], vertColorsG[tr], vertColorsB[tr]
      );
      pushTriC(
        x1, y0, zTR, vertColorsR[tr], vertColorsG[tr], vertColorsB[tr],
        x0, y1, zBL, vertColorsR[bl], vertColorsG[bl], vertColorsB[bl],
        x1, y1, zBR, vertColorsR[br], vertColorsG[br], vertColorsB[br]
      );

      // Bottom face at Z = 0 (CW looking from +Z)
      pushTriC(
        x0, y0, 0, sideColor.r, sideColor.g, sideColor.b,
        x1, y0, 0, sideColor.r, sideColor.g, sideColor.b,
        x0, y1, 0, sideColor.r, sideColor.g, sideColor.b
      );
      pushTriC(
        x1, y0, 0, sideColor.r, sideColor.g, sideColor.b,
        x1, y1, 0, sideColor.r, sideColor.g, sideColor.b,
        x0, y1, 0, sideColor.r, sideColor.g, sideColor.b
      );

      // Outward vertical walls along frame perimeter AND water cutout holes
      if (isCut(r - 1, c)) {
        // North (+Y)
        pushTriC(
          x0, y0, zTL, sideColor.r, sideColor.g, sideColor.b,
          x1, y0, zTR, sideColor.r, sideColor.g, sideColor.b,
          x1, y0, 0, sideColor.r, sideColor.g, sideColor.b
        );
        pushTriC(
          x0, y0, zTL, sideColor.r, sideColor.g, sideColor.b,
          x1, y0, 0, sideColor.r, sideColor.g, sideColor.b,
          x0, y0, 0, sideColor.r, sideColor.g, sideColor.b
        );
      }
      if (isCut(r + 1, c)) {
        // South (-Y)
        pushTriC(
          x0, y1, zBL, sideColor.r, sideColor.g, sideColor.b,
          x0, y1, 0, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, 0, sideColor.r, sideColor.g, sideColor.b
        );
        pushTriC(
          x0, y1, zBL, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, 0, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, zBR, sideColor.r, sideColor.g, sideColor.b
        );
      }
      if (isCut(r, c - 1)) {
        // West (-X)
        pushTriC(
          x0, y0, zTL, sideColor.r, sideColor.g, sideColor.b,
          x0, y0, 0, sideColor.r, sideColor.g, sideColor.b,
          x0, y1, 0, sideColor.r, sideColor.g, sideColor.b
        );
        pushTriC(
          x0, y0, zTL, sideColor.r, sideColor.g, sideColor.b,
          x0, y1, 0, sideColor.r, sideColor.g, sideColor.b,
          x0, y1, zBL, sideColor.r, sideColor.g, sideColor.b
        );
      }
      if (isCut(r, c + 1)) {
        // East (+X)
        pushTriC(
          x1, y0, zTR, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, zBR, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, 0, sideColor.r, sideColor.g, sideColor.b
        );
        pushTriC(
          x1, y0, zTR, sideColor.r, sideColor.g, sideColor.b,
          x1, y1, 0, sideColor.r, sideColor.g, sideColor.b,
          x1, y0, 0, sideColor.r, sideColor.g, sideColor.b
        );
      }
    }
  }

  const baseGeometry = new THREE.BufferGeometry();
  baseGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(posOut), 3)
  );
  baseGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(colOut), 3)
  );
  baseGeometry.computeVertexNormals();

  // Parks overlay: raised thin pads only on flat base (on terrain, greenery is vertex-painted into baseGeometry)
  const parkParts: THREE.BufferGeometry[] = [];
  if (settings.layers.greenery && !hasElevation && cityData) {
    for (const p of cityData.parks) {
      const g = createPolygonPrism(p.polygon, widthMm, heightMm, baseMm - 0.1, 0.45);
      if (g) parkParts.push(g);
    }
  }
  const parksGeometry = mergeNonIndexedGeometries(parkParts);
  parkParts.forEach((g) => g.dispose());

  // Water overlay (empty when waterCutout is active so glossy backing shows through the hole)
  const waterParts: THREE.BufferGeometry[] = [];
  if (settings.layers.water && !settings.waterCutout && cityData) {
    for (const w of cityData.water) {
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const p of w.polygon) {
        const z = sampleZ(p.x, p.y);
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const zBottom = Math.max(0.05, minZ - 0.5);
      const topZ = (hasElevation ? maxZ * 0.15 + minZ * 0.85 : baseMm) + 0.72;
      const g = createPolygonPrism(
        w.polygon,
        widthMm,
        heightMm,
        zBottom,
        Math.max(0.25, topZ - zBottom),
        w.holes
      );
      if (g) waterParts.push(g);
    }
    for (const wl of cityData.waterLines ?? []) {
      const wlW = wl.tier === 'river' ? 3.2 : wl.tier === 'canal' ? 2.2 : 1.4;
      const g = createSlopedRoadRibbon(
        wl.points,
        widthMm,
        heightMm,
        wlW,
        sampleZ,
        0.72,
        0.55
      );
      if (g) waterParts.push(g);
    }
  }
  const waterGeometry = mergeNonIndexedGeometries(waterParts);
  waterParts.forEach((g) => g.dispose());

  // Sloped road ribbons hugging the terrain (and bridging over water cutouts cleanly)
  const roadParts: THREE.BufferGeometry[] = [];
  if (settings.layers.roads && cityData) {
    for (const road of cityData.roads) {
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
          ? 1.65
          : road.tier === 'primary'
            ? 1.45
            : road.tier === 'secondary'
              ? 1.25
              : 1.05;
      const g = createSlopedRoadRibbon(
        road.points,
        widthMm,
        heightMm,
        roadW,
        sampleZ,
        roadH,
        0.5
      );
      if (g) roadParts.push(g);
    }
  }
  const roadsGeometry = mergeNonIndexedGeometries(roadParts);
  roadParts.forEach((g) => g.dispose());

  // Extruded 3D buildings anchored firmly into hillside terrain with flat horizontal roofs
  const buildingParts: THREE.BufferGeometry[] = [];
  if (settings.layers.buildings && cityData) {
    let maxBuildingH = 12;
    for (const b of cityData.buildings) {
      if (b.heightMeters > maxBuildingH) maxBuildingH = b.heightMeters;
    }
    const scaleFactor =
      (settings.maxReliefHeightMm / Math.max(15, maxBuildingH)) *
      settings.buildingScale;

    for (const b of cityData.buildings) {
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const p of b.polygon) {
        const z = sampleZ(p.x, p.y);
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const hMm = Math.min(
        settings.maxReliefHeightMm * 1.15,
        Math.max(2.0, b.heightMeters * scaleFactor)
      );
      const zBottom = Math.max(0.05, minZ - 0.6);
      const topZ = maxZ + hMm;
      const g = createPolygonPrism(
        b.polygon,
        widthMm,
        heightMm,
        zBottom,
        topZ - zBottom
      );
      if (g) {
        buildingParts.push(g);
        if (topZ > actualMaxZ) actualMaxZ = topZ;
      }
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
    normalizedHeights,
    width: cols,
    height: rows,
    triangles,
    totalThicknessMm: actualMaxZ,
    waterCutoutCells,
  };
}
