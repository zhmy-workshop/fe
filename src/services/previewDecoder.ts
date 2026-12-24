import * as THREE from 'three';
import {
  Tier1PreviewLayer,
  Tier1PreviewResponse,
  Tier1PreviewStats,
} from '../types/map';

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

function decodeBase64Float32(base64: string): Float32Array {
  if (!base64) return new Float32Array(0);
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const usableLength = bytes.byteLength - (bytes.byteLength % 4);
  return new Float32Array(bytes.buffer, 0, usableLength / 4);
}

function buildBufferGeometry(layer: Tier1PreviewLayer): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const positions = decodeBase64Float32(layer.positionsBase64);
  if (positions.length === 0) {
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    return geom;
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  if (layer.colorsBase64) {
    const colors = decodeBase64Float32(layer.colorsBase64);
    if (colors.length === positions.length) {
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Decodes a Tier 1 open-shell preview response from `be` into Three.js BufferGeometries.
 */
export function decodeTier1Preview(
  response: Tier1PreviewResponse
): DecodedPreviewModel {
  const baseGeometry = buildBufferGeometry(response.layers.base);
  const waterGeometry = buildBufferGeometry(response.layers.water);
  const parksGeometry = buildBufferGeometry(response.layers.parks);
  const roadsGeometry = buildBufferGeometry(response.layers.roads);
  const buildingsGeometry = buildBufferGeometry(response.layers.buildings);

  return {
    baseGeometry,
    waterGeometry,
    parksGeometry,
    roadsGeometry,
    buildingsGeometry,
    allGeometries: [
      baseGeometry,
      waterGeometry,
      parksGeometry,
      roadsGeometry,
      buildingsGeometry,
    ],
    unitBounds: response.unitBounds,
    hasWaterCutout: response.hasWaterCutout,
    waterCutoutCells: response.waterCutoutCells,
    isFallback: response.isFallback,
    estimatedPriceRsd: response.estimatedPriceRsd,
    stats: response.stats,
  };
}
