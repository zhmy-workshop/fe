import { CityData } from '../types/map';

// Standard IEEE 802.3 CRC32 lookup table
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

/**
 * Encodes raw scanlines into a valid zlib stream using uncompressed DEFLATE stored blocks.
 * Fast, deterministic, zero-dependency, accepted by all CNC CAM apps (Aspire, VCarve, Carveco, Fusion 360).
 */
function zlibStore(raw: Uint8Array): Uint8Array {
  const MAX_BLOCK = 65535;
  const numBlocks = Math.max(1, Math.ceil(raw.length / MAX_BLOCK));
  const out = new Uint8Array(2 + raw.length + numBlocks * 5 + 4);
  let pos = 0;

  // Zlib header: CMF=0x78 (deflate, 32K window), FLG=0x01 (check bits)
  out[pos++] = 0x78;
  out[pos++] = 0x01;

  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const remaining = raw.length - offset;
    const len = Math.min(MAX_BLOCK, remaining);
    const isFinal = b === numBlocks - 1 ? 1 : 0;

    out[pos++] = isFinal; // BFINAL=isFinal, BTYPE=00 (stored)
    out[pos++] = len & 0xff;
    out[pos++] = (len >>> 8) & 0xff;
    const nlen = ~len & 0xffff;
    out[pos++] = nlen & 0xff;
    out[pos++] = (nlen >>> 8) & 0xff;

    out.set(raw.subarray(offset, offset + len), pos);
    pos += len;
    offset += len;
  }

  const checksum = adler32(raw);
  const view = new DataView(out.buffer);
  view.setUint32(pos, checksum, false);
  return out;
}

/**
 * Encodes a Float32Array of normalized heights [0..1] into a true 16-bit Grayscale PNG.
 * 65,535 smooth elevation levels eliminate 8-bit CNC carving stair-steps.
 */
export function encode16BitGrayscalePng(
  normalizedHeights: Float32Array,
  width: number,
  height: number
): Blob {
  // Each scanline: 1 filter byte (0=None) + width * 2 bytes (big-endian uint16)
  const stride = 1 + width * 2;
  const raw = new Uint8Array(stride * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const h = Math.max(0, Math.min(1, normalizedHeights[y * width + x]));
      const u16 = Math.round(h * 65535);
      raw[rowStart + 1 + x * 2] = (u16 >>> 8) & 0xff;
      raw[rowStart + 2 + x * 2] = u16 & 0xff;
    }
  }

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 16; // Bit depth = 16-bit
  ihdr[9] = 0; // Color type = 0 (Grayscale)
  ihdr[10] = 0; // Compression = deflate
  ihdr[11] = 0; // Filter = standard
  ihdr[12] = 0; // Interlace = none

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', zlibStore(raw));
  const iendChunk = makeChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(
    signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length
  );
  let p = 0;
  png.set(signature, p);
  p += signature.length;
  png.set(ihdrChunk, p);
  p += ihdrChunk.length;
  png.set(idatChunk, p);
  p += idatChunk.length;
  png.set(iendChunk, p);

  return new Blob([png], { type: 'image/png' });
}

/**
 * Rasterizes city geometry (water, parks, roads, height-scaled buildings)
 * onto a clean Float32Array [0..1] grid so City mode also exports a CNC 16-bit relief heightmap.
 */
export function rasterizeCityHeightmap(
  city: CityData,
  width: number,
  height: number
): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const out = new Float32Array(width * height);
  if (!ctx) return out;

  // Base terrain level (20% height so water can carve slightly lower)
  ctx.fillStyle = 'rgb(45, 45, 45)';
  ctx.fillRect(0, 0, width, height);

  // Water carved lower (5% height)
  ctx.fillStyle = 'rgb(10, 10, 10)';
  for (const w of city.water) {
    if (w.polygon.length < 3) continue;
    ctx.beginPath();
    w.polygon.forEach((pt, idx) => {
      const px = pt.x * width;
      const py = pt.y * height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Parks gently elevated (25%)
  ctx.fillStyle = 'rgb(62, 62, 62)';
  for (const park of city.parks) {
    if (park.polygon.length < 3) continue;
    ctx.beginPath();
    park.polygon.forEach((pt, idx) => {
      const px = pt.x * width;
      const py = pt.y * height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Roads (32%–38%)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of city.roads) {
    if (road.points.length < 2) continue;
    ctx.strokeStyle =
      road.tier === 'motorway' || road.tier === 'primary'
        ? 'rgb(96, 96, 96)'
        : 'rgb(80, 80, 80)';
    ctx.lineWidth =
      road.tier === 'motorway'
        ? Math.max(4, width * 0.012)
        : road.tier === 'primary'
          ? Math.max(3, width * 0.0085)
          : Math.max(1.8, width * 0.005);
    ctx.beginPath();
    road.points.forEach((pt, idx) => {
      const px = pt.x * width;
      const py = pt.y * height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  // Buildings encoded by height (45%..100%)
  let maxH = 15;
  for (const b of city.buildings) {
    if (b.heightMeters > maxH) maxH = b.heightMeters;
  }
  for (const b of city.buildings) {
    if (b.polygon.length < 3) continue;
    const norm = Math.min(1, b.heightMeters / maxH);
    const v = Math.round(115 + norm * 140);
    ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    ctx.beginPath();
    b.polygon.forEach((pt, idx) => {
      const px = pt.x * width;
      const py = pt.y * height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < width * height; i++) {
    out[i] = data[i * 4] / 255;
  }
  return out;
}
