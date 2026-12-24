export type Language = 'sr' | 'en';
export type Currency = 'RSD' | 'EUR';
export type MapMode = 'terrain' | 'city';
export type ColorStyle = 'material' | 'natural';

export interface MapLayers {
  elevation: boolean;
  water: boolean;
  greenery: boolean;
  roads: boolean;
  buildings: boolean;
}

export interface GeoBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface FrameSize {
  id: string;
  labelSr: string;
  labelEn: string;
  /** Outer wooden frame dimensions in mm */
  outerWidthMm: number;
  outerHeightMm: number;
  /** Inner 3D map insert dimensions in mm (what gets 3D printed / CNC carved) */
  innerWidthMm: number;
  innerHeightMm: number;
  /** Frame border width in mm */
  borderMm: number;
  /** Frame depth in mm */
  depthMm: number;
  /** Base price in Serbian Dinars (RSD) */
  priceRsd: number;
}

export interface WoodFinish {
  id: string;
  nameSr: string;
  nameEn: string;
  hex: string;
  grainHex: string;
  priceDeltaRsd: number;
}

export interface ReliefMaterial {
  id: string;
  nameSr: string;
  nameEn: string;
  process: '3d-print' | 'cnc';
  hex: string;
  waterHex: string;
  roadHex: string;
  parkHex: string;
  roughness: number;
  priceDeltaRsd: number;
}

export interface MapPreset {
  id: string;
  nameSr: string;
  nameEn: string;
  subtitle: string;
  mode: MapMode;
  center: [number, number]; // [lat, lng]
  zoom: number;
}

export interface FabricationSettings {
  mode: MapMode;
  frameSizeId: string;
  woodFinishId: string;
  reliefMaterialId: string;
  /** Base plate thickness in mm */
  baseThicknessMm: number;
  /** Maximum relief height above base plate in mm */
  maxReliefHeightMm: number;
  /** Vertical exaggeration factor for terrain */
  exaggeration: number;
  /** Smoothing passes for terrain mesh (0-4) */
  smoothing: number;
  /** Grid resolution along longest side (for terrain STL & heightmap) */
  resolution: number;
  /** Number of topographic contour layers for SVG laser/CNC export */
  contourLayers: number;
  /** Building height scale for city mode */
  buildingScale: number;
  /** Custom plaque title */
  plaqueTitle: string;
  /** Custom plaque subtitle (e.g. coordinates or dedication) */
  plaqueSubtitle: string;
  /** Show wooden frame in 3D viewport */
  showFrame: boolean;
  /** Wireframe inspection mode */
  wireframe: boolean;
  /** Option A: unified layer toggles combining elevation + OSM city features */
  layers: MapLayers;
  /** Color mode: single filament/wood material vs natural/thematic painted preview */
  colorStyle: ColorStyle;
  /** When true, cut water areas completely through to Z=0 so a glossy backing layer sits beneath */
  waterCutout: boolean;
}

export interface TerrainGrid {
  width: number;
  height: number;
  /** Row-major elevation values in meters (row 0 = north, row height-1 = south) */
  elevations: Float32Array;
  minElevation: number;
  maxElevation: number;
  bounds: GeoBounds;
  source: 'aws-terrarium' | 'procedural-fallback';
}

export interface NormalizedPoint {
  /** 0..1 west -> east */
  x: number;
  /** 0..1 north -> south */
  y: number;
}

export interface CityBuilding {
  id: string;
  /** Closed polygon ring in normalized [0..1] coords */
  polygon: NormalizedPoint[];
  /** Estimated height in meters */
  heightMeters: number;
}

export interface CityRoad {
  id: string;
  points: NormalizedPoint[];
  /** Width weight 1..4 */
  tier: 'motorway' | 'primary' | 'secondary' | 'residential';
}

export interface CityPolygon {
  id: string;
  polygon: NormalizedPoint[];
  holes?: NormalizedPoint[][];
}

export interface CityWaterway {
  id: string;
  points: NormalizedPoint[];
  tier: 'river' | 'canal' | 'stream';
}

export interface CityData {
  bounds: GeoBounds;
  buildings: CityBuilding[];
  roads: CityRoad[];
  water: CityPolygon[];
  waterLines?: CityWaterway[];
  parks: CityPolygon[];
  source: 'osm-overpass' | 'procedural-fallback';
}

export interface GeneratedModelStats {
  triangles: number;
  widthMm: number;
  heightMm: number;
  totalThicknessMm: number;
  minElevM?: number;
  maxElevM?: number;
  buildingCount?: number;
  roadCount?: number;
  sourceLabel: string;
}

export interface OrderItem {
  id: string;
  createdAt: string;
  title: string;
  subtitle: string;
  mode: MapMode;
  frameSizeLabel: string;
  woodFinishLabel: string;
  materialLabel: string;
  bounds: GeoBounds;
  priceRsd: number;
  dimensionsMm: string;
}
