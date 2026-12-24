import {
  CityBuilding,
  CityData,
  CityPolygon,
  CityRoad,
  CityWaterway,
  GeoBounds,
  NormalizedPoint,
} from '../types/map';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const GREEN_LANDUSE = new Set([
  'grass',
  'forest',
  'meadow',
  'recreation_ground',
  'village_green',
  'park',
  'wood',
  'orchard',
  'allotments',
  'vineyard',
]);

const GREEN_LEISURE = new Set(['park', 'garden', 'pitch', 'nature_reserve']);

const GREEN_NATURAL = new Set(['wood', 'scrub', 'grassland']);

const MAJOR_HIGHWAYS = new Set(['motorway', 'trunk', 'primary', 'secondary']);

function isGreeneryTag(tags: Record<string, string>): boolean {
  return (
    (tags.leisure !== undefined && GREEN_LEISURE.has(tags.leisure)) ||
    (tags.natural !== undefined && GREEN_NATURAL.has(tags.natural)) ||
    (tags.landuse !== undefined && GREEN_LANDUSE.has(tags.landuse))
  );
}

export interface FeatureFetchOptions {
  includeBuildings?: boolean;
  includeMinorRoads?: boolean;
}

const ROAD_HIGHWAYS = new Set([
  'motorway',
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'residential',
  'living_street',
  'pedestrian',
  'unclassified',
]);

const LINEAR_WATERWAYS = new Set(['river', 'canal', 'stream']);

interface OverpassMember {
  type: 'way' | 'node' | 'relation';
  ref: number;
  role: string;
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassElement {
  type: 'way' | 'node' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: OverpassMember[];
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
}

function isWaterPolygonTag(tags: Record<string, string>): boolean {
  return (
    tags.natural === 'water' ||
    tags.waterway === 'riverbank' ||
    tags.landuse === 'reservoir' ||
    tags.landuse === 'basin' ||
    Boolean(tags.water)
  );
}

function pointsNear(a: NormalizedPoint, b: NormalizedPoint, eps = 1e-5): boolean {
  return Math.abs(a.x - b.x) <= eps && Math.abs(a.y - b.y) <= eps;
}

function assembleMultipolygonRings(
  segments: NormalizedPoint[][]
): NormalizedPoint[][] {
  const remaining: NormalizedPoint[][] = [];
  const rawRings: NormalizedPoint[][] = [];

  for (const seg of segments) {
    if (seg.length < 2) continue;
    if (seg.length >= 3 && pointsNear(seg[0], seg[seg.length - 1])) {
      rawRings.push(seg);
    } else {
      remaining.push(seg.slice());
    }
  }

  while (remaining.length > 0) {
    const ring = remaining.shift()!;
    let extended = true;
    while (extended && !pointsNear(ring[0], ring[ring.length - 1])) {
      extended = false;
      const tail = ring[ring.length - 1];
      const head = ring[0];
      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        const cStart = cand[0];
        const cEnd = cand[cand.length - 1];
        if (pointsNear(tail, cStart)) {
          ring.push(...cand.slice(1));
          remaining.splice(i, 1);
          extended = true;
          break;
        }
        if (pointsNear(tail, cEnd)) {
          const rev = cand.slice().reverse();
          ring.push(...rev.slice(1));
          remaining.splice(i, 1);
          extended = true;
          break;
        }
        if (pointsNear(head, cEnd)) {
          ring.unshift(...cand.slice(0, -1));
          remaining.splice(i, 1);
          extended = true;
          break;
        }
        if (pointsNear(head, cStart)) {
          const rev = cand.slice().reverse();
          ring.unshift(...rev.slice(0, -1));
          remaining.splice(i, 1);
          extended = true;
          break;
        }
      }
    }
    if (ring.length >= 3) {
      rawRings.push(ring);
    }
  }

  const clippedRings: NormalizedPoint[][] = [];
  for (const ring of rawRings) {
    if (!isInsideOrOverlaps(ring)) continue;
    const clipped = clipPolygonToUnitSquare(ring);
    if (clipped.length >= 3) {
      clippedRings.push(clipped);
    }
  }
  return clippedRings;
}

function project(
  lat: number,
  lon: number,
  bounds: GeoBounds
): NormalizedPoint {
  const x = (lon - bounds.west) / (bounds.east - bounds.west);
  const y = (bounds.north - lat) / (bounds.north - bounds.south);
  return { x, y };
}

function clipPolygonAgainstEdge(
  poly: NormalizedPoint[],
  inside: (p: NormalizedPoint) => boolean,
  intersect: (a: NormalizedPoint, b: NormalizedPoint) => NormalizedPoint
): NormalizedPoint[] {
  if (poly.length === 0) return [];
  const out: NormalizedPoint[] = [];
  let prev = poly[poly.length - 1];
  let prevIn = inside(prev);
  for (const curr of poly) {
    const currIn = inside(curr);
    if (currIn) {
      if (!prevIn) out.push(intersect(prev, curr));
      out.push(curr);
    } else if (prevIn) {
      out.push(intersect(prev, curr));
    }
    prev = curr;
    prevIn = currIn;
  }
  return out;
}

function clipPolygonToUnitSquare(poly: NormalizedPoint[]): NormalizedPoint[] {
  let out = clipPolygonAgainstEdge(
    poly,
    (p) => p.x >= 0,
    (a, b) => {
      const t = (0 - a.x) / (b.x - a.x || 1e-12);
      return { x: 0, y: a.y + t * (b.y - a.y) };
    }
  );
  out = clipPolygonAgainstEdge(
    out,
    (p) => p.x <= 1,
    (a, b) => {
      const t = (1 - a.x) / (b.x - a.x || 1e-12);
      return { x: 1, y: a.y + t * (b.y - a.y) };
    }
  );
  out = clipPolygonAgainstEdge(
    out,
    (p) => p.y >= 0,
    (a, b) => {
      const t = (0 - a.y) / (b.y - a.y || 1e-12);
      return { x: a.x + t * (b.x - a.x), y: 0 };
    }
  );
  out = clipPolygonAgainstEdge(
    out,
    (p) => p.y <= 1,
    (a, b) => {
      const t = (1 - a.y) / (b.y - a.y || 1e-12);
      return { x: a.x + t * (b.x - a.x), y: 1 };
    }
  );
  return out.length >= 3 ? out : [];
}

function clipSegmentToUnitSquare(
  p0: NormalizedPoint,
  p1: NormalizedPoint
): [number, number] | null {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, p0.x],
    [dx, 1 - p0.x],
    [-dy, p0.y],
    [dy, 1 - p0.y],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return [t0, t1];
}

function clipPolylineToUnitSquare(
  points: NormalizedPoint[]
): NormalizedPoint[][] {
  const out: NormalizedPoint[][] = [];
  let current: NormalizedPoint[] | null = null;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const clipped = clipSegmentToUnitSquare(p0, p1);
    if (!clipped) {
      if (current && current.length >= 2) out.push(current);
      current = null;
      continue;
    }
    const [t0, t1] = clipped;
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const a: NormalizedPoint = { x: p0.x + t0 * dx, y: p0.y + t0 * dy };
    const b: NormalizedPoint = { x: p0.x + t1 * dx, y: p0.y + t1 * dy };

    if (t0 === 0 && current) {
      current.push(b);
    } else {
      if (current && current.length >= 2) out.push(current);
      current = [a, b];
    }

    if (t1 < 1) {
      if (current && current.length >= 2) out.push(current);
      current = null;
    }
  }

  if (current && current.length >= 2) out.push(current);
  return out;
}

function isInsideOrOverlaps(points: NormalizedPoint[]): boolean {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return maxX >= 0 && minX <= 1 && maxY >= 0 && minY <= 1;
}

function parseBuildingHeight(tags: Record<string, string>): number {
  if (tags.height) {
    const parsed = parseFloat(tags.height.replace(/[^0-9.]/g, ''));
    if (!Number.isNaN(parsed) && parsed > 2) return Math.min(140, parsed);
  }
  if (tags['building:levels']) {
    const levels = parseFloat(tags['building:levels']);
    if (!Number.isNaN(levels) && levels > 0) return Math.min(120, levels * 3.4);
  }
  const type = tags.building;
  if (type === 'apartments' || type === 'commercial' || type === 'office') return 16;
  if (type === 'church' || type === 'cathedral' || type === 'public') return 20;
  if (type === 'house' || type === 'residential' || type === 'detached') return 7.5;
  return 10.5;
}

function classifyRoad(highway: string): CityRoad['tier'] {
  if (highway === 'motorway' || highway === 'trunk') return 'motorway';
  if (highway === 'primary') return 'primary';
  if (highway === 'secondary' || highway === 'tertiary') return 'secondary';
  return 'residential';
}

function generateProceduralCity(bounds: GeoBounds): CityData {
  const seed = Math.abs(Math.sin(bounds.north * 45.2 + bounds.east * 19.8)) * 500;
  const rand = (n: number) => {
    const v = Math.sin(seed + n * 91.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const roads: CityRoad[] = [];
  const buildings: CityBuilding[] = [];
  const water: CityPolygon[] = [];
  const parks: CityPolygon[] = [];

  // River sweeping across lower-left to upper-right edge
  water.push({
    id: 'demo-river',
    polygon: [
      { x: 0.0, y: 0.22 },
      { x: 0.25, y: 0.16 },
      { x: 0.55, y: 0.25 },
      { x: 0.85, y: 0.15 },
      { x: 1.0, y: 0.19 },
      { x: 1.0, y: 0.3 },
      { x: 0.84, y: 0.27 },
      { x: 0.54, y: 0.36 },
      { x: 0.24, y: 0.28 },
      { x: 0.0, y: 0.34 },
    ],
  });

  // Central urban park
  parks.push({
    id: 'demo-park',
    polygon: [
      { x: 0.34, y: 0.44 },
      { x: 0.58, y: 0.44 },
      { x: 0.58, y: 0.64 },
      { x: 0.34, y: 0.64 },
    ],
  });

  // Avenues & streets
  const gridSteps = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.92];
  gridSteps.forEach((pos, idx) => {
    roads.push({
      id: `road-v-${idx}`,
      tier: idx % 3 === 0 ? 'primary' : 'residential',
      points: [
        { x: pos, y: 0.02 },
        { x: pos, y: 0.98 },
      ],
    });
    if (pos > 0.36 || pos < 0.14) {
      roads.push({
        id: `road-h-${idx}`,
        tier: idx === 3 || idx === 5 ? 'primary' : 'secondary',
        points: [
          { x: 0.02, y: pos },
          { x: 0.98, y: pos },
        ],
      });
    }
  });

  // City blocks filled with varied buildings
  let bIdx = 0;
  for (let gx = 0; gx < gridSteps.length - 1; gx++) {
    for (let gy = 0; gy < gridSteps.length - 1; gy++) {
      const x0 = gridSteps[gx] + 0.015;
      const x1 = gridSteps[gx + 1] - 0.015;
      const y0 = gridSteps[gy] + 0.015;
      const y1 = gridSteps[gy + 1] - 0.015;
      const cy = (y0 + y1) / 2;
      const cx = (x0 + x1) / 2;

      // Skip river band and park
      if (cy > 0.15 && cy < 0.36) continue;
      if (cx > 0.34 && cx < 0.58 && cy > 0.44 && cy < 0.64) continue;

      const subCols = 2;
      const subRows = 2;
      for (let sc = 0; sc < subCols; sc++) {
        for (let sr = 0; sr < subRows; sr++) {
          bIdx++;
          if (rand(bIdx) < 0.18) continue;
          const bx0 = x0 + (sc * (x1 - x0)) / subCols + 0.005;
          const bx1 = x0 + ((sc + 1) * (x1 - x0)) / subCols - 0.005;
          const by0 = y0 + (sr * (y1 - y0)) / subRows + 0.005;
          const by1 = y0 + ((sr + 1) * (y1 - y0)) / subRows - 0.005;
          const distFromCenter = Math.hypot(cx - 0.55, cy - 0.65);
          const baseH = distFromCenter < 0.25 ? 18 : 10;
          const heightMeters = baseH + rand(bIdx * 3) * 24;

          buildings.push({
            id: `demo-b-${bIdx}`,
            heightMeters,
            polygon: [
              { x: bx0, y: by0 },
              { x: bx1, y: by0 },
              { x: bx1, y: by1 },
              { x: bx0, y: by1 },
            ],
          });
        }
      }
    }
  }

  return {
    bounds,
    buildings,
    roads,
    water,
    waterLines: [],
    parks,
    source: 'procedural-fallback',
  };
}

function clampBoundsToMaxKm(bounds: GeoBounds, maxSpanKm: number): GeoBounds {
  const cLat = (bounds.north + bounds.south) / 2;
  const cLng = (bounds.east + bounds.west) / 2;
  const cosLat = Math.max(0.15, Math.cos((cLat * Math.PI) / 180));
  const maxSpanLat = maxSpanKm / 111.32;
  const maxSpanLng = maxSpanKm / (111.32 * cosLat);
  return {
    south: Math.max(bounds.south, cLat - maxSpanLat / 2),
    north: Math.min(bounds.north, cLat + maxSpanLat / 2),
    west: Math.max(bounds.west, cLng - maxSpanLng / 2),
    east: Math.min(bounds.east, cLng + maxSpanLng / 2),
  };
}

async function fetchFromOsmMapApi(bounds: GeoBounds): Promise<CityData | null> {
  // Match the same 4.5 km ceiling as Overpass, tiling requests so each tile stays under OSM's 50,000-node limit
  const qBounds = clampBoundsToMaxKm(bounds, 4.5);
  const TILE_MAX_LAT = 0.014;
  const TILE_MAX_LNG = 0.02;
  const spanLat = qBounds.north - qBounds.south;
  const spanLng = qBounds.east - qBounds.west;
  const rows = Math.min(3, Math.max(1, Math.ceil(spanLat / TILE_MAX_LAT)));
  const cols = Math.min(3, Math.max(1, Math.ceil(spanLng / TILE_MAX_LNG)));
  const stepLat = spanLat / rows;
  const stepLng = spanLng / cols;

  const tiles: GeoBounds[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tiles.push({
        south: qBounds.south + r * stepLat,
        north: qBounds.south + (r + 1) * stepLat,
        west: qBounds.west + c * stepLng,
        east: qBounds.west + (c + 1) * stepLng,
      });
    }
  }

  const nodeMap = new Map<number, { lat: number; lon: number }>();
  const wayMap = new Map<number, OverpassElement>();
  const allWayNodes = new Map<number, number[]>();
  const waterRelations = new Map<number, OverpassElement>();

  const fetchTile = async (tile: GeoBounds): Promise<void> => {
    const bbox = `${tile.west.toFixed(6)},${tile.south.toFixed(6)},${tile.east.toFixed(6)},${tile.north.toFixed(6)}`;
    const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${bbox}`;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      if (!response.ok) return;
      const json = (await response.json()) as { elements?: OverpassElement[] };
      for (const el of json.elements ?? []) {
        if (el.type === 'node' && el.lat !== undefined && el.lon !== undefined) {
          nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
        } else if (el.type === 'way' && el.nodes && el.nodes.length >= 2) {
          allWayNodes.set(el.id, el.nodes);
          if (el.tags) wayMap.set(el.id, el);
        } else if (
          el.type === 'relation' &&
          el.members &&
          el.tags &&
          isWaterPolygonTag(el.tags)
        ) {
          waterRelations.set(el.id, el);
        }
      }
    } catch {
      window.clearTimeout(timeout);
    }
  };

  try {
    // Fetch in polite batches of 2 so all tiles match the exact selected viewfinder
    for (let i = 0; i < tiles.length; i += 2) {
      await Promise.all(tiles.slice(i, i + 2).map(fetchTile));
    }
    if (wayMap.size === 0) return null;

    const buildings: CityBuilding[] = [];
    const roads: CityRoad[] = [];
    const water: CityPolygon[] = [];
    const waterLines: CityWaterway[] = [];
    const parks: CityPolygon[] = [];

    for (const el of wayMap.values()) {
      if (!el.nodes || el.nodes.length < 2 || !el.tags) {
        continue;
      }
      const rawPts: NormalizedPoint[] = [];
      for (const nid of el.nodes) {
        const pt = nodeMap.get(nid);
        if (pt) rawPts.push(project(pt.lat, pt.lon, qBounds));
      }
      if (rawPts.length < 2 || !isInsideOrOverlaps(rawPts)) continue;

      const tags = el.tags;
      if (tags.building && rawPts.length >= 3 && buildings.length < 4500) {
        const clipped = clipPolygonToUnitSquare(rawPts);
        if (clipped.length >= 3) {
          buildings.push({
            id: `b-${el.id}`,
            polygon: clipped,
            heightMeters: parseBuildingHeight(tags),
          });
        }
      } else if (
        tags.highway &&
        ROAD_HIGHWAYS.has(tags.highway) &&
        roads.length < 2200
      ) {
        const segs = clipPolylineToUnitSquare(rawPts);
        segs.forEach((pts, idx) => {
          if (roads.length < 2200) {
            roads.push({
              id: `r-${el.id}-${idx}`,
              points: pts,
              tier: classifyRoad(tags.highway),
            });
          }
        });
      } else if (
        (tags.natural === 'water' ||
          tags.waterway === 'riverbank' ||
          tags.landuse === 'reservoir' ||
          tags.landuse === 'basin' ||
          Boolean(tags.water)) &&
        rawPts.length >= 3 &&
        water.length < 300
      ) {
        const clipped = clipPolygonToUnitSquare(rawPts);
        if (clipped.length >= 3) {
          water.push({
            id: `w-${el.id}`,
            polygon: clipped,
          });
        }
      } else if (
        tags.waterway &&
        LINEAR_WATERWAYS.has(tags.waterway) &&
        waterLines.length < 300
      ) {
        const segs = clipPolylineToUnitSquare(rawPts);
        const tier = tags.waterway as CityWaterway['tier'];
        segs.forEach((pts, idx) => {
          if (waterLines.length < 300) {
            waterLines.push({
              id: `wl-${el.id}-${idx}`,
              points: pts,
              tier,
            });
          }
        });
      } else if (
        isGreeneryTag(tags) &&
        rawPts.length >= 3 &&
        parks.length < 400
      ) {
        const clipped = clipPolygonToUnitSquare(rawPts);
        if (clipped.length >= 3) {
          parks.push({
            id: `p-${el.id}`,
            polygon: clipped,
          });
        }
      }
    }

    // Parse OSM water multipolygon relations (wide rivers like Danube/Sava with island holes)
    for (const rel of waterRelations.values()) {
      if (water.length >= 300 || !rel.members) continue;
      const outerSegs: NormalizedPoint[][] = [];
      const innerSegs: NormalizedPoint[][] = [];
      for (const m of rel.members) {
        if (m.type !== 'way') continue;
        const nids = allWayNodes.get(m.ref);
        if (!nids || nids.length < 2) continue;
        const seg: NormalizedPoint[] = [];
        for (const nid of nids) {
          const pt = nodeMap.get(nid);
          if (pt) seg.push(project(pt.lat, pt.lon, qBounds));
        }
        if (seg.length < 2) continue;
        if (m.role === 'inner') innerSegs.push(seg);
        else if (m.role === 'outer' || m.role === '') outerSegs.push(seg);
      }
      const outerRings = assembleMultipolygonRings(outerSegs);
      const innerRings = assembleMultipolygonRings(innerSegs);
      outerRings.forEach((outer, idx) => {
        if (water.length < 300) {
          water.push({
            id: `wr-${rel.id}-${idx}`,
            polygon: outer,
            holes: innerRings.length > 0 ? innerRings : undefined,
          });
        }
      });
    }

    if (buildings.length > 0 || roads.length > 0) {
      return {
        bounds: qBounds,
        buildings,
        roads,
        water,
        waterLines,
        parks,
        source: 'osm-overpass',
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function fetchMapFeatures(
  bounds: GeoBounds,
  options: FeatureFetchOptions = {}
): Promise<CityData> {
  const includeBuildings = options.includeBuildings ?? true;
  const includeMinorRoads = options.includeMinorRoads ?? includeBuildings;
  const maxSpanKm = includeBuildings ? 4.5 : 25;
  const qBounds = clampBoundsToMaxKm(bounds, maxSpanKm);

  const bbox = `${qBounds.south.toFixed(6)},${qBounds.west.toFixed(6)},${qBounds.north.toFixed(6)},${qBounds.east.toFixed(6)}`;
  const highwayRegex = includeMinorRoads
    ? '^(motorway|trunk|primary|secondary|tertiary|residential|living_street|pedestrian|unclassified)$'
    : '^(motorway|trunk|primary|secondary)$';
  const query = includeBuildings
    ? `
[out:json][timeout:14];
(
  way["building"](${bbox});
  way["highway"~"${highwayRegex}"](${bbox});
  way["natural"~"^(water|wood|scrub|grassland)$"](${bbox});
  relation["natural"="water"](${bbox});
  way["waterway"~"^(river|canal|stream|riverbank)$"](${bbox});
  relation["waterway"="riverbank"](${bbox});
  way["leisure"~"^(park|garden|pitch|nature_reserve)$"](${bbox});
  way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green|orchard|allotments|vineyard|reservoir|basin)$"](${bbox});
);
out tags geom;
`
    : `
[out:json][timeout:14];
(
  way["highway"~"${highwayRegex}"](${bbox});
  way["natural"~"^(water|wood|scrub|grassland)$"](${bbox});
  relation["natural"="water"](${bbox});
  way["waterway"~"^(river|canal|stream|riverbank)$"](${bbox});
  relation["waterway"="riverbank"](${bbox});
  way["leisure"~"^(park|nature_reserve)$"](${bbox});
  way["landuse"~"^(grass|forest|meadow|recreation_ground|orchard|vineyard|reservoir|basin)$"](${bbox});
);
out tags geom;
`;

  const allowedHighways = includeMinorRoads ? ROAD_HIGHWAYS : MAJOR_HIGHWAYS;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 14000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      if (!response.ok) continue;

      const json = (await response.json()) as { elements?: OverpassElement[] };
      const elements = json.elements ?? [];
      if (elements.length === 0) continue;

      const buildings: CityBuilding[] = [];
      const roads: CityRoad[] = [];
      const water: CityPolygon[] = [];
      const waterLines: CityWaterway[] = [];
      const parks: CityPolygon[] = [];

      for (const el of elements) {
        if (el.type === 'relation' && el.members && el.tags && isWaterPolygonTag(el.tags)) {
          if (water.length >= 300) continue;
          const outerSegs: NormalizedPoint[][] = [];
          const innerSegs: NormalizedPoint[][] = [];
          for (const m of el.members) {
            if (m.type !== 'way' || !m.geometry || m.geometry.length < 2) continue;
            const seg = m.geometry.map((g) => project(g.lat, g.lon, qBounds));
            if (m.role === 'inner') innerSegs.push(seg);
            else if (m.role === 'outer' || m.role === '') outerSegs.push(seg);
          }
          const outerRings = assembleMultipolygonRings(outerSegs);
          const innerRings = assembleMultipolygonRings(innerSegs);
          outerRings.forEach((outer, idx) => {
            if (water.length < 300) {
              water.push({
                id: `wr-${el.id}-${idx}`,
                polygon: outer,
                holes: innerRings.length > 0 ? innerRings : undefined,
              });
            }
          });
          continue;
        }
        if (el.type !== 'way' || !el.geometry || el.geometry.length < 2 || !el.tags) {
          continue;
        }
        const rawPts = el.geometry.map((g) => project(g.lat, g.lon, qBounds));
        if (!isInsideOrOverlaps(rawPts)) continue;

        const tags = el.tags;
        if (
          includeBuildings &&
          tags.building &&
          rawPts.length >= 3 &&
          buildings.length < 4500
        ) {
          const clipped = clipPolygonToUnitSquare(rawPts);
          if (clipped.length >= 3) {
            buildings.push({
              id: `b-${el.id}`,
              polygon: clipped,
              heightMeters: parseBuildingHeight(tags),
            });
          }
        } else if (
          tags.highway &&
          allowedHighways.has(tags.highway) &&
          roads.length < 2200
        ) {
          const segs = clipPolylineToUnitSquare(rawPts);
          segs.forEach((pts, idx) => {
            if (roads.length < 2200) {
              roads.push({
                id: `r-${el.id}-${idx}`,
                points: pts,
                tier: classifyRoad(tags.highway),
              });
            }
          });
        } else if (
          (tags.natural === 'water' ||
            tags.waterway === 'riverbank' ||
            tags.landuse === 'reservoir' ||
            tags.landuse === 'basin' ||
            Boolean(tags.water)) &&
          rawPts.length >= 3 &&
          water.length < 300
        ) {
          const clipped = clipPolygonToUnitSquare(rawPts);
          if (clipped.length >= 3) {
            water.push({
              id: `w-${el.id}`,
              polygon: clipped,
            });
          }
        } else if (
          tags.waterway &&
          LINEAR_WATERWAYS.has(tags.waterway) &&
          waterLines.length < 300
        ) {
          const segs = clipPolylineToUnitSquare(rawPts);
          const tier = tags.waterway as CityWaterway['tier'];
          segs.forEach((pts, idx) => {
            if (waterLines.length < 300) {
              waterLines.push({
                id: `wl-${el.id}-${idx}`,
                points: pts,
                tier,
              });
            }
          });
        } else if (
          isGreeneryTag(tags) &&
          rawPts.length >= 3 &&
          parks.length < 400
        ) {
          const clipped = clipPolygonToUnitSquare(rawPts);
          if (clipped.length >= 3) {
            parks.push({
              id: `p-${el.id}`,
              polygon: clipped,
            });
          }
        }
      }

      const hasAny =
        buildings.length > 0 ||
        roads.length > 0 ||
        water.length > 0 ||
        waterLines.length > 0 ||
        parks.length > 0;
      if (hasAny) {
        return {
          bounds: qBounds,
          buildings,
          roads,
          water,
          waterLines,
          parks,
          source: 'osm-overpass',
        };
      }
    } catch {
      window.clearTimeout(timeout);
    }
  }

  if (includeBuildings) {
    const osmFallback = await fetchFromOsmMapApi(bounds);
    if (osmFallback) return osmFallback;
    return generateProceduralCity(bounds);
  }

  // Wide regional terrain view: return empty OSM overlay rather than fake demo city blocks
  return {
    bounds: qBounds,
    buildings: [],
    roads: [],
    water: [],
    waterLines: [],
    parks: [],
    source: 'osm-overpass',
  };
}

export async function fetchCityData(bounds: GeoBounds): Promise<CityData> {
  return fetchMapFeatures(bounds, {
    includeBuildings: true,
    includeMinorRoads: true,
  });
}
