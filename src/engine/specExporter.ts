import {
  FabricationSettings,
  FrameSize,
  GeoBounds,
  ReliefMaterial,
  WoodFinish,
} from '../types/map';
import { computeBoundsDimensionsKm } from '../services/geocoder';

export function buildWorkshopJobSpec(params: {
  bounds: GeoBounds;
  frame: FrameSize;
  wood: WoodFinish;
  material: ReliefMaterial;
  settings: FabricationSettings;
  priceRsd: number;
}): string {
  const { bounds, frame, wood, material, settings, priceRsd } = params;
  const dimsKm = computeBoundsDimensionsKm(bounds);
  const mapScale = Math.round((dimsKm.widthKm * 1_000_000) / frame.innerWidthMm);

  const spec = {
    workshop: 'žmi_radionica (zhmy_workshop)',
    generatedAt: new Date().toISOString(),
    productType: 'framed-3d-map',
    mode: settings.mode,
    layers: settings.layers,
    colorStyle: settings.colorStyle,
    waterCutout: settings.waterCutout,
    waterBackingNote: settings.waterCutout && settings.layers.water
      ? 'Water features are cut completely through to Z=0. Place a glossy blue acrylic, foil, or epoxy backing sheet matching innerInsertWidthMm x innerInsertHeightMm beneath the relief.'
      : null,
    plaque: {
      title: settings.plaqueTitle,
      subtitle: settings.plaqueSubtitle,
    },
    geography: {
      bounds,
      center: { lat: dimsKm.centerLat, lng: dimsKm.centerLng },
      realWorldSizeKm: {
        width: Number(dimsKm.widthKm.toFixed(3)),
        height: Number(dimsKm.heightKm.toFixed(3)),
      },
      approximateScale: `1:${mapScale.toLocaleString('en-US')}`,
    },
    woodFrameCutListMm: {
      species: wood.nameEn,
      speciesSr: wood.nameSr,
      outerWidthMm: frame.outerWidthMm,
      outerHeightMm: frame.outerHeightMm,
      innerInsertWidthMm: frame.innerWidthMm,
      innerInsertHeightMm: frame.innerHeightMm,
      rabbetClearanceMm: 0.5,
      moldingWidthMm: frame.borderMm,
      frameDepthMm: frame.depthMm,
    },
    fabricationInsertMm: {
      material: material.nameEn,
      process: material.process,
      insertWidthMm: frame.innerWidthMm,
      insertHeightMm: frame.innerHeightMm,
      baseThicknessMm: settings.baseThicknessMm,
      maxReliefHeightMm: settings.maxReliefHeightMm,
      totalMaxThicknessMm: Number(
        (settings.baseThicknessMm + settings.maxReliefHeightMm).toFixed(2)
      ),
      exaggeration: settings.exaggeration,
      smoothingPasses: settings.smoothing,
      meshResolution: settings.resolution,
      svgContourLayers: settings.contourLayers,
      buildingScale: settings.buildingScale,
    },
    pricing: {
      estimatedPriceRsd: priceRsd,
      estimatedPriceEur: Math.round(priceRsd / 117.2),
    },
  };

  return JSON.stringify(spec, null, 2);
}

export function slugifyFilename(name: string): string {
  const ascii = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'zmi-radionica-map';
}
