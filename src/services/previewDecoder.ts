import * as THREE from 'three';
import {
  Tier1PreviewLayer,
  Tier1PreviewResponse,
  Tier1PreviewStats,
} from '../types/map';

export class InvalidPreviewPayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPreviewPayloadError';
  }
}

export interface DecodedPreviewModel {
  baseGeometry: THREE.BufferGeometry;
  waterGeometry: THREE.BufferGeometry;
  parksGeometry: THREE.BufferGeometry;
  roadsGeometry: THREE.BufferGeometry;
  buildingsGeometry: THREE.BufferGeometry;
  allGeometries: THREE.BufferGeometry[];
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
}

function decodeBase64Float32(base64: string, label: string): Float32Array {
  if (!base64) return new Float32Array(0);
  if (typeof base64 !== 'string') {
    throw new InvalidPreviewPayloadError(`Malformed ${label} payload type`);
  }

  let binary: string;
  try {
    binary = window.atob(base64);
  } catch {
    throw new InvalidPreviewPayloadError(`Corrupted base64 in ${label} layer`);
  }

  if (binary.length % 4 !== 0) {
    throw new InvalidPreviewPayloadError(`Truncated float32 buffer in ${label} layer`);
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const floats = new Float32Array(bytes.buffer, 0, bytes.byteLength / 4);
  for (let i = 0; i < floats.length; i++) {
    if (!Number.isFinite(floats[i])) {
      throw new InvalidPreviewPayloadError(`Non-finite float value in ${label} layer`);
    }
  }
  return floats;
}

function buildBufferGeometry(
  layer: Tier1PreviewLayer | undefined,
  label: string
): THREE.BufferGeometry {
  if (!layer) {
    throw new InvalidPreviewPayloadError(`Missing ${label} layer in preview response`);
  }

  const geom = new THREE.BufferGeometry();
  const positions = decodeBase64Float32(layer.positionsBase64, `${label}.positions`);
  if (positions.length === 0) {
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    return geom;
  }

  if (positions.length % 9 !== 0) {
    throw new InvalidPreviewPayloadError(`Invalid triangle stride in ${label}.positions`);
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  if (layer.colorsBase64) {
    const colors = decodeBase64Float32(layer.colorsBase64, `${label}.colors`);
    if (colors.length !== positions.length) {
      throw new InvalidPreviewPayloadError(`Color/position length mismatch in ${label} layer`);
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Decodes and validates a Tier 1 open-shell preview response from `be` into Three.js BufferGeometries.
 * Throws InvalidPreviewPayloadError on corrupted base64, truncated buffers, or non-finite floats (SIG-028).
 */
export function decodeTier1Preview(
  response: Tier1PreviewResponse
): DecodedPreviewModel {
  if (!response || typeof response !== 'object' || !response.layers) {
    throw new InvalidPreviewPayloadError('Malformed preview response object');
  }

  const created: THREE.BufferGeometry[] = [];
  try {
    const baseGeometry = buildBufferGeometry(response.layers.base, 'base');
    created.push(baseGeometry);
    const waterGeometry = buildBufferGeometry(response.layers.water, 'water');
    created.push(waterGeometry);
    const parksGeometry = buildBufferGeometry(response.layers.parks, 'parks');
    created.push(parksGeometry);
    const roadsGeometry = buildBufferGeometry(response.layers.roads, 'roads');
    created.push(roadsGeometry);
    const buildingsGeometry = buildBufferGeometry(response.layers.buildings, 'buildings');
    created.push(buildingsGeometry);

    return {
      baseGeometry,
      waterGeometry,
      parksGeometry,
      roadsGeometry,
      buildingsGeometry,
      allGeometries: created,
      unitBounds: response.unitBounds,
      hasWaterCutout: response.hasWaterCutout,
      waterCutoutCells: response.waterCutoutCells,
      isFallback: response.isFallback,
      estimatedPriceRsd: response.estimatedPriceRsd,
      stats: response.stats,
    };
  } catch (err) {
    created.forEach((g) => g.dispose());
    throw err;
  }
}
