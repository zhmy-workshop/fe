import {
  CityBuilding,
  CityData,
  CityPolygon,
  CityRoad,
  GeoBounds,
  NormalizedPoint,
} from '../types/map';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

interface OverpassElement {
  type: 'way' | 'node' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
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

function clampPoint(p: NormalizedPoint): NormalizedPoint {
  return {
    x: Math.min(1, Math.max(0, p.x)),
    y: Math.min(1, Math.max(0, p.y)),
  };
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
  // OSM /api/0.6/map has a 50,000-node limit, so clamp to a focused urban window
  const maxSpanLat = 0.012;
  const maxSpanLng = 0.016;
  const cLat = (bounds.north + bounds.south) / 2;
  const cLng = (bounds.east + bounds.west) / 2;
  const qBounds: GeoBounds = {
    south: Math.max(bounds.south, cLat - maxSpanLat / 2),
    north: Math.min(bounds.north, cLat + maxSpanLat / 2),
    west: Math.max(bounds.west, cLng - maxSpanLng / 2),
    east: Math.min(bounds.east, cLng + maxSpanLng / 2),
  };

  const bbox = `${qBounds.west.toFixed(6)},${qBounds.south.toFixed(6)},${qBounds.east.toFixed(6)},${qBounds.north.toFixed(6)}`;
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${bbox}`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!response.ok) return null;

    const json = (await response.json()) as { elements?: OverpassElement[] };
    const elements = json.elements ?? [];
    if (elements.length === 0) return null;

    const nodeMap = new Map<number, { lat: number; lon: number }>();
    for (const el of elements) {
      if (el.type === 'node' && el.lat !== undefined && el.lon !== undefined) {
        nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
      }
    }

    const buildings: CityBuilding[] = [];
    const roads: CityRoad[] = [];
    const water: CityPolygon[] = [];
    const parks: CityPolygon[] = [];

    for (const el of elements) {
      if (el.type !== 'way' || !el.nodes || el.nodes.length < 2 || !el.tags) {
        continue;
      }
      const rawPts: NormalizedPoint[] = [];
      for (const nid of el.nodes) {
        const pt = nodeMap.get(nid);
        if (pt) rawPts.push(project(pt.lat, pt.lon, qBounds));
      }
      if (rawPts.length < 2 || !isInsideOrOverlaps(rawPts)) continue;

      const tags = el.tags;
      if (tags.building && rawPts.length >= 3 && buildings.length < 2200) {
        buildings.push({
          id: `b-${el.id}`,
          polygon: rawPts.map(clampPoint),
          heightMeters: parseBuildingHeight(tags),
        });
      } else if (tags.highway && roads.length < 1800) {
        roads.push({
          id: `r-${el.id}`,
          points: rawPts.map(clampPoint),
          tier: classifyRoad(tags.highway),
        });
      } else if (
        (tags.natural === 'water' || tags.waterway === 'riverbank') &&
        rawPts.length >= 3 &&
        water.length < 200
      ) {
        water.push({
          id: `w-${el.id}`,
          polygon: rawPts.map(clampPoint),
        });
      } else if (
        (tags.leisure === 'park' || tags.landuse) &&
        rawPts.length >= 3 &&
        parks.length < 250
      ) {
        parks.push({
          id: `p-${el.id}`,
          polygon: rawPts.map(clampPoint),
        });
      }
    }

    if (buildings.length > 0 || roads.length > 0) {
      return {
        bounds: qBounds,
        buildings,
        roads,
        water,
        parks,
        source: 'osm-overpass',
      };
    }
  } catch {
    window.clearTimeout(timeout);
  }
  return null;
}

export async function fetchCityData(bounds: GeoBounds): Promise<CityData> {
  // Clamp huge bounding boxes around center using a latitude-aware km window (covers <= 4.0 km viewfinders edge-to-edge)
  const qBounds = clampBoundsToMaxKm(bounds, 4.5);

  const bbox = `${qBounds.south.toFixed(6)},${qBounds.west.toFixed(6)},${qBounds.north.toFixed(6)},${qBounds.east.toFixed(6)}`;
  const query = `
[out:json][timeout:14];
(
  way["building"](${bbox});
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|living_street|pedestrian|unclassified)$"](${bbox});
  way["natural"="water"](${bbox});
  way["waterway"="riverbank"](${bbox});
  way["leisure"="park"](${bbox});
  way["landuse"~"^(grass|forest|meadow|recreation_ground)$"](${bbox});
);
out tags geom;
`;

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
      const parks: CityPolygon[] = [];

      for (const el of elements) {
        if (el.type !== 'way' || !el.geometry || el.geometry.length < 2 || !el.tags) {
          continue;
        }
        const rawPts = el.geometry.map((g) => project(g.lat, g.lon, qBounds));
        if (!isInsideOrOverlaps(rawPts)) continue;

        const tags = el.tags;
        if (tags.building && rawPts.length >= 3 && buildings.length < 2200) {
          const ring = rawPts.map(clampPoint);
          buildings.push({
            id: `b-${el.id}`,
            polygon: ring,
            heightMeters: parseBuildingHeight(tags),
          });
        } else if (tags.highway && roads.length < 1800) {
          roads.push({
            id: `r-${el.id}`,
            points: rawPts.map(clampPoint),
            tier: classifyRoad(tags.highway),
          });
        } else if (
          (tags.natural === 'water' || tags.waterway === 'riverbank') &&
          rawPts.length >= 3 &&
          water.length < 200
        ) {
          water.push({
            id: `w-${el.id}`,
            polygon: rawPts.map(clampPoint),
          });
        } else if (
          (tags.leisure === 'park' || tags.landuse) &&
          rawPts.length >= 3 &&
          parks.length < 250
        ) {
          parks.push({
            id: `p-${el.id}`,
            polygon: rawPts.map(clampPoint),
          });
        }
      }

      if (buildings.length > 0 || roads.length > 0) {
        return {
          bounds: qBounds,
          buildings,
          roads,
          water,
          parks,
          source: 'osm-overpass',
        };
      }
    } catch {
      window.clearTimeout(timeout);
    }
  }

  const osmFallback = await fetchFromOsmMapApi(bounds);
  if (osmFallback) return osmFallback;

  return generateProceduralCity(bounds);
}
