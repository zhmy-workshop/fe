import { GeoBounds, TerrainGrid } from '../types/map';

const TILE_SIZE = 256;

function lngToTileX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * Math.pow(2, zoom);
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return (
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
    Math.pow(2, zoom)
  );
}

function chooseOptimalZoom(bounds: GeoBounds, targetCols: number): number {
  for (let z = 14; z >= 5; z--) {
    const x0 = Math.floor(lngToTileX(bounds.west, z));
    const x1 = Math.floor(lngToTileX(bounds.east, z));
    const y0 = Math.floor(latToTileY(bounds.north, z));
    const y1 = Math.floor(latToTileY(bounds.south, z));
    const tilesX = x1 - x0 + 1;
    const tilesY = y1 - y0 + 1;
    if (tilesX * tilesY <= 12 && tilesX * TILE_SIZE >= targetCols * 0.7) {
      return z;
    }
    if (tilesX * tilesY <= 9) {
      return z;
    }
  }
  return 8;
}

function loadTileImage(z: number, x: number, y: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      reject(new Error(`Tile timeout ${z}/${x}/${y}`));
    }, 9000);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error(`Failed tile ${z}/${x}/${y}`));
    };
    img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  });
}

function decodeTerrarium(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

export function smoothGrid(
  source: Float32Array,
  width: number,
  height: number,
  passes: number
): Float32Array {
  let current = new Float32Array(source);
  let next = new Float32Array(source.length);

  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let weight = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = Math.min(height - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.min(width - 1, Math.max(0, x + dx));
            const w = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
            sum += current[ny * width + nx] * w;
            weight += w;
          }
        }
        next[y * width + x] = sum / weight;
      }
    }
    const tmp = current;
    current = next;
    next = tmp;
  }

  return current;
}

function generateProceduralTerrain(
  bounds: GeoBounds,
  cols: number,
  rows: number
): TerrainGrid {
  const seed =
    Math.abs(Math.sin(bounds.north * 12.9898 + bounds.west * 78.233)) * 1000;
  const elevations = new Float32Array(cols * rows);
  let minElevation = Infinity;
  let maxElevation = -Infinity;

  const hash = (x: number, y: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453;
    return h - Math.floor(h);
  };

  const valueNoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      // Multi-octave ridged mountain + winding river canyon
      let h = 0;
      let amp = 520;
      let freq = 2.6;
      for (let oct = 0; oct < 5; oct++) {
        const n = valueNoise(u * freq + oct * 3.1, v * freq + oct * 1.7);
        const ridge = 1 - Math.abs(n * 2 - 1);
        h += ridge * ridge * amp;
        amp *= 0.48;
        freq *= 2.08;
      }
      // Subtle canyon carve across the middle
      const riverCenter = 0.5 + 0.14 * Math.sin(u * Math.PI * 2.2 + 0.6);
      const dist = Math.abs(v - riverCenter);
      const canyon = Math.exp(-Math.pow(dist / 0.085, 2)) * 280;
      const elev = Math.max(120, 340 + h - canyon);
      elevations[r * cols + c] = elev;
      if (elev < minElevation) minElevation = elev;
      if (elev > maxElevation) maxElevation = elev;
    }
  }

  return {
    width: cols,
    height: rows,
    elevations,
    minElevation,
    maxElevation,
    bounds,
    source: 'procedural-fallback',
  };
}

export async function fetchTerrainGrid(
  bounds: GeoBounds,
  targetLongestSide: number,
  aspectRatio: number
): Promise<TerrainGrid> {
  const cols =
    aspectRatio >= 1
      ? targetLongestSide
      : Math.max(32, Math.round(targetLongestSide * aspectRatio));
  const rows =
    aspectRatio >= 1
      ? Math.max(32, Math.round(targetLongestSide / aspectRatio))
      : targetLongestSide;

  try {
    const zoom = chooseOptimalZoom(bounds, Math.max(cols, rows));
    const minTileX = Math.floor(lngToTileX(bounds.west, zoom));
    const maxTileX = Math.floor(lngToTileX(bounds.east, zoom));
    const minTileY = Math.floor(latToTileY(bounds.north, zoom));
    const maxTileY = Math.floor(latToTileY(bounds.south, zoom));

    const tilesWide = maxTileX - minTileX + 1;
    const tilesHigh = maxTileY - minTileY + 1;

    const canvas = document.createElement('canvas');
    canvas.width = tilesWide * TILE_SIZE;
    canvas.height = tilesHigh * TILE_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D unavailable');

    const tilePromises: Promise<void>[] = [];
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        const dx = (tx - minTileX) * TILE_SIZE;
        const dy = (ty - minTileY) * TILE_SIZE;
        tilePromises.push(
          loadTileImage(zoom, tx, ty).then((img) => {
            ctx.drawImage(img, dx, dy);
          })
        );
      }
    }

    await Promise.all(tilePromises);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    const sampleElevation = (px: number, py: number): number => {
      const cx = Math.min(canvas.width - 1, Math.max(0, px));
      const cy = Math.min(canvas.height - 1, Math.max(0, py));
      const x0 = Math.floor(cx);
      const y0 = Math.floor(cy);
      const x1 = Math.min(canvas.width - 1, x0 + 1);
      const y1 = Math.min(canvas.height - 1, y0 + 1);
      const fx = cx - x0;
      const fy = cy - y0;

      const at = (ix: number, iy: number) => {
        const idx = (iy * canvas.width + ix) * 4;
        return decodeTerrarium(imgData[idx], imgData[idx + 1], imgData[idx + 2]);
      };

      const v00 = at(x0, y0);
      const v10 = at(x1, y0);
      const v01 = at(x0, y1);
      const v11 = at(x1, y1);

      const top = v00 + (v10 - v00) * fx;
      const bottom = v01 + (v11 - v01) * fx;
      return top + (bottom - top) * fy;
    };

    const elevations = new Float32Array(cols * rows);
    let minElevation = Infinity;
    let maxElevation = -Infinity;

    for (let r = 0; r < rows; r++) {
      const lat = bounds.north - (r / (rows - 1)) * (bounds.north - bounds.south);
      const py = (latToTileY(lat, zoom) - minTileY) * TILE_SIZE;

      for (let c = 0; c < cols; c++) {
        const lng = bounds.west + (c / (cols - 1)) * (bounds.east - bounds.west);
        const px = (lngToTileX(lng, zoom) - minTileX) * TILE_SIZE;
        const elev = sampleElevation(px, py);
        elevations[r * cols + c] = elev;
        if (elev < minElevation) minElevation = elev;
        if (elev > maxElevation) maxElevation = elev;
      }
    }

    return {
      width: cols,
      height: rows,
      elevations,
      minElevation,
      maxElevation,
      bounds,
      source: 'aws-terrarium',
    };
  } catch (err) {
    console.warn('Elevation tile fetch failed, using procedural terrain fallback:', err);
    return generateProceduralTerrain(bounds, cols, rows);
  }
}
