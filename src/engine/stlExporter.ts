import * as THREE from 'three';

/**
 * Serializes one or more Z-up millimeter BufferGeometries into a Binary STL file.
 * Ready for direct import into Bambu Studio, PrusaSlicer, Cura, Vectric Aspire, Fusion 360.
 */
export function buildBinaryStl(
  geometries: THREE.BufferGeometry[],
  headerNote = 'zmi_radionica 3D Map STL (mm)'
): ArrayBuffer {
  let totalTriangles = 0;
  const nonIndexed: THREE.BufferGeometry[] = [];
  const toDispose: THREE.BufferGeometry[] = [];

  for (const g of geometries) {
    const pos = g.getAttribute('position');
    if (!pos || pos.count < 3) continue;
    if (g.index) {
      const ni = g.toNonIndexed();
      nonIndexed.push(ni);
      toDispose.push(ni);
      totalTriangles += Math.floor(ni.getAttribute('position').count / 3);
    } else {
      nonIndexed.push(g);
      totalTriangles += Math.floor(pos.count / 3);
    }
  }

  const bufferLength = 84 + totalTriangles * 50;
  const buffer = new ArrayBuffer(bufferLength);
  const view = new DataView(buffer);

  // 80-byte ASCII header
  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(headerNote.slice(0, 79));
  const u8 = new Uint8Array(buffer, 0, 80);
  u8.set(headerBytes);

  // Triangle count (uint32 LE)
  view.setUint32(80, totalTriangles, true);

  let offset = 84;
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  for (const g of nonIndexed) {
    const pos = g.getAttribute('position');
    const count = pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      vA.fromBufferAttribute(pos, i);
      vB.fromBufferAttribute(pos, i + 1);
      vC.fromBufferAttribute(pos, i + 2);

      cb.subVectors(vC, vB);
      ab.subVectors(vA, vB);
      cb.cross(ab).normalize();

      // Normal
      view.setFloat32(offset, cb.x, true);
      view.setFloat32(offset + 4, cb.y, true);
      view.setFloat32(offset + 8, cb.z, true);

      // Vertex 1
      view.setFloat32(offset + 12, vA.x, true);
      view.setFloat32(offset + 16, vA.y, true);
      view.setFloat32(offset + 20, vA.z, true);

      // Vertex 2
      view.setFloat32(offset + 24, vB.x, true);
      view.setFloat32(offset + 28, vB.y, true);
      view.setFloat32(offset + 32, vB.z, true);

      // Vertex 3
      view.setFloat32(offset + 36, vC.x, true);
      view.setFloat32(offset + 40, vC.y, true);
      view.setFloat32(offset + 44, vC.z, true);

      // Attribute byte count
      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
  }

  for (const g of toDispose) {
    g.dispose();
  }

  return buffer;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
