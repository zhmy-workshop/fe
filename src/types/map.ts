export type Language = 'sr' | 'en';
export type Currency = 'RSD' | 'EUR';
export type MapMode = 'terrain' | 'city';
export type ColorStyle = 'material' | 'natural';
export type UserRole = 'CUSTOMER' | 'OPERATOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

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
  /** Inner 3D map insert dimensions in mm (display & frame proportions) */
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
  /** When true, cut water areas through so a glossy backing layer sits beneath */
  waterCutout: boolean;
}

export interface Tier1PreviewLayer {
  vertexCount: number;
  positionsBase64: string;
  colorsBase64?: string;
}

export interface Tier1PreviewStats {
  previewTriangles: number;
  gridWidth: number;
  gridHeight: number;
  sourceLabel: string;
  buildingCount: number;
  roadCount: number;
  minElevM?: number;
  maxElevM?: number;
}

export interface Tier1PreviewResponse {
  tier: 1;
  openShell: true;
  unitBounds: {
    width: number;
    height: number;
    maxZ: number;
  };
  hasWaterCutout: boolean;
  waterCutoutCells: number;
  isFallback: boolean;
  estimatedPriceRsd: number;
  stats: Tier1PreviewStats;
  layers: {
    base: Tier1PreviewLayer;
    water: Tier1PreviewLayer;
    parks: Tier1PreviewLayer;
    roads: Tier1PreviewLayer;
    buildings: Tier1PreviewLayer;
  };
}

export interface MapPreviewRequest {
  bounds: GeoBounds;
  mode: MapMode;
  frameSizeId: string;
  woodFinishId: string;
  reliefMaterialId: string;
  baseThicknessMm: number;
  maxReliefHeightMm: number;
  exaggeration: number;
  smoothing: number;
  buildingScale: number;
  plaqueTitle: string;
  plaqueSubtitle: string;
  layers: MapLayers;
  colorStyle: ColorStyle;
  waterCutout: boolean;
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
