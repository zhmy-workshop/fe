import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AlertTriangle,
  Box,
  Eye,
  Grid3x3,
  Loader2,
  Palette,
  RotateCcw,
} from 'lucide-react';
import {
  FabricationSettings,
  FrameSize,
  ReliefMaterial,
  WoodFinish,
} from '../types/map';
import { Dictionary } from '../i18n/translations';
import { DecodedPreviewModel } from '../services/previewDecoder';

interface Preview3DProps {
  t: Dictionary;
  frame: FrameSize;
  wood: WoodFinish;
  material: ReliefMaterial;
  settings: FabricationSettings;
  previewModel: DecodedPreviewModel | null;
  isLoading: boolean;
  errorMessage: string | null;
  onToggleFrame: () => void;
  onToggleWireframe: () => void;
  onToggleColorStyle: () => void;
}

function createWoodTexture(baseHex: string, grainHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 42; i++) {
      ctx.globalAlpha = 0.08 + (i % 5) * 0.035;
      ctx.lineWidth = 1 + (i % 3);
      const y = (i / 42) * canvas.height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= canvas.width; x += 32) {
        const wave = Math.sin(x * 0.02 + i * 0.7) * 3.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(
  title: string,
  subtitle: string,
  woodHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = woodHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const c = new THREE.Color(woodHex);
    const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    const ink = lum < 0.28 ? '#ede4d5' : '#261a10';

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '600 46px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      (title || 'ŽMI RADIONICA').slice(0, 42).toUpperCase(),
      512,
      62,
      940
    );

    ctx.globalAlpha = 0.78;
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText((subtitle || '').slice(0, 56), 512, 114, 940);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Preview3D({
  t,
  frame,
  wood,
  material,
  settings,
  previewModel,
  isLoading,
  errorMessage,
  onToggleFrame,
  onToggleWireframe,
  onToggleColorStyle,
}: Preview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const requestRenderRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#efe9dd');

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.05,
      100
    );
    camera.position.set(0, 3.8, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.6;
    controls.maxDistance = 11;
    controls.maxPolarAngle = Math.PI / 2.02;

    const hemi = new THREE.HemisphereLight('#fffdf8', '#c6b49c', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 1.45);
    keyLight.position.set(4.5, 6.5, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#d8e6ef', 0.45);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    const tablePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    tablePlane.rotation.x = -Math.PI / 2;
    tablePlane.position.y = -0.02;
    tablePlane.receiveShadow = true;
    scene.add(tablePlane);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);

    sceneRef.current = scene;
    cameraRef.current = camera;
    controlsRef.current = controls;
    modelRootRef.current = modelRoot;

    // On-demand rendering (SIG-034): only render on camera change/damping settle, resize, or model updates
    let rafId = 0;
    let isDisposed = false;
    const renderFrame = () => {
      rafId = 0;
      if (isDisposed) return;
      const moved = controls.update();
      renderer.render(scene, camera);
      if (moved) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    const requestRender = () => {
      if (isDisposed || rafId !== 0) return;
      rafId = requestAnimationFrame(renderFrame);
    };
    requestRenderRef.current = requestRender;

    const handleControlChange = () => requestRender();
    controls.addEventListener('change', handleControlChange);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    // Initial frame
    requestRender();

    return () => {
      isDisposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      requestRenderRef.current = () => undefined;
      controls.removeEventListener('change', handleControlChange);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;

    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];

    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }

    const SCALE = 0.01;
    const zUpGroup = new THREE.Group();
    zUpGroup.scale.set(SCALE, SCALE, SCALE);
    zUpGroup.rotation.x = -Math.PI / 2;
    root.add(zUpGroup);

    const longestMm = Math.max(frame.innerWidthMm, frame.innerHeightMm);

    // 1. Decoded Tier 1 open-shell preview scaled to fit flush inside the solid wood frame
    if (previewModel) {
      const isNatural = settings.colorStyle === 'natural';
      const hasVertColors = Boolean(previewModel.baseGeometry.getAttribute('color'));
      const useVertColors = isNatural && hasVertColors;

      const baseMat = new THREE.MeshStandardMaterial({
        color: useVertColors ? '#ffffff' : material.hex,
        vertexColors: useVertColors,
        roughness: material.roughness,
        metalness: 0.03,
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
      });
      const waterMat = new THREE.MeshStandardMaterial({
        color: isNatural ? '#2a7ab8' : material.waterHex,
        roughness: isNatural ? 0.16 : 0.38,
        metalness: isNatural ? 0.15 : 0.08,
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
      });
      const parkMat = new THREE.MeshStandardMaterial({
        color: isNatural ? '#5a8f54' : material.parkHex,
        roughness: 0.85,
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
      });
      const roadMat = new THREE.MeshStandardMaterial({
        color: isNatural ? '#5e646c' : material.roadHex,
        roughness: 0.74,
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
      });
      const bldgMat = new THREE.MeshStandardMaterial({
        color: isNatural ? '#9ea4ac' : material.hex,
        roughness: Math.max(0.45, material.roughness - 0.12),
        metalness: 0.04,
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
      });
      disposableMaterials.push(baseMat, waterMat, parkMat, roadMat, bldgMat);

      const previewGroup = new THREE.Group();
      previewGroup.scale.set(longestMm, longestMm, longestMm);

      const parts: Array<[THREE.BufferGeometry, THREE.Material]> = [
        [previewModel.baseGeometry, baseMat],
        [previewModel.parksGeometry, parkMat],
        [previewModel.waterGeometry, waterMat],
        [previewModel.roadsGeometry, roadMat],
        [previewModel.buildingsGeometry, bldgMat],
      ];

      for (const [geom, mat] of parts) {
        const pos = geom.getAttribute('position');
        if (!pos || pos.count === 0) continue;
        const m = new THREE.Mesh(geom, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        previewGroup.add(m);
      }
      zUpGroup.add(previewGroup);

      // Glossy blue backing sheet sitting beneath water cutout through-holes
      if (previewModel.hasWaterCutout) {
        const glossyGeom = new THREE.PlaneGeometry(
          frame.innerWidthMm - 0.4,
          frame.innerHeightMm - 0.4
        );
        glossyGeom.translate(0, 0, 0.08);
        const glossyMat = new THREE.MeshStandardMaterial({
          color: '#1767a3',
          roughness: 0.08,
          metalness: 0.25,
        });
        disposableGeometries.push(glossyGeom);
        disposableMaterials.push(glossyMat);
        const glossySheet = new THREE.Mesh(glossyGeom, glossyMat);
        glossySheet.receiveShadow = true;
        zUpGroup.add(glossySheet);
      }
    }

    // 2. Handcrafted Solid Wood Frame around the preview
    if (settings.showFrame) {
      const woodTex = createWoodTexture(wood.hex, wood.grainHex);
      disposableTextures.push(woodTex);

      const woodMat = new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.62,
        metalness: 0.04,
      });
      disposableMaterials.push(woodMat);

      const iw = frame.innerWidthMm;
      const ih = frame.innerHeightMm;
      const b = frame.borderMm;
      const depth = Math.max(
        frame.depthMm,
        settings.baseThicknessMm + settings.maxReliefHeightMm + 4
      );
      const bottomRailExtra = 18;

      const backingGeom = new THREE.BoxGeometry(
        iw + b * 1.4,
        ih + b * 1.4 + bottomRailExtra,
        3
      );
      backingGeom.translate(0, -bottomRailExtra / 2, -1.6);
      disposableGeometries.push(backingGeom);
      const backingMesh = new THREE.Mesh(backingGeom, woodMat);
      backingMesh.receiveShadow = true;
      zUpGroup.add(backingMesh);

      const topGeom = new THREE.BoxGeometry(iw + b * 2, b, depth);
      topGeom.translate(0, ih / 2 + b / 2, depth / 2 - 2);
      disposableGeometries.push(topGeom);
      const topMesh = new THREE.Mesh(topGeom, woodMat);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      zUpGroup.add(topMesh);

      const bottomRailH = b + bottomRailExtra;
      const botGeom = new THREE.BoxGeometry(iw + b * 2, bottomRailH, depth);
      botGeom.translate(0, -(ih / 2 + bottomRailH / 2), depth / 2 - 2);
      disposableGeometries.push(botGeom);
      const botMesh = new THREE.Mesh(botGeom, woodMat);
      botMesh.castShadow = true;
      botMesh.receiveShadow = true;
      zUpGroup.add(botMesh);

      const leftGeom = new THREE.BoxGeometry(b, ih, depth);
      leftGeom.translate(-(iw / 2 + b / 2), 0, depth / 2 - 2);
      disposableGeometries.push(leftGeom);
      const leftMesh = new THREE.Mesh(leftGeom, woodMat);
      leftMesh.castShadow = true;
      leftMesh.receiveShadow = true;
      zUpGroup.add(leftMesh);

      const rightGeom = new THREE.BoxGeometry(b, ih, depth);
      rightGeom.translate(iw / 2 + b / 2, 0, depth / 2 - 2);
      disposableGeometries.push(rightGeom);
      const rightMesh = new THREE.Mesh(rightGeom, woodMat);
      rightMesh.castShadow = true;
      rightMesh.receiveShadow = true;
      zUpGroup.add(rightMesh);

      const plaqueTex = createPlaqueTexture(
        settings.plaqueTitle,
        settings.plaqueSubtitle,
        wood.hex
      );
      disposableTextures.push(plaqueTex);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.68,
      });
      disposableMaterials.push(plaqueMat);

      const plaqueGeom = new THREE.PlaneGeometry(iw * 0.9, bottomRailH * 0.72);
      plaqueGeom.translate(0, -(ih / 2 + bottomRailH / 2), depth - 1.85);
      disposableGeometries.push(plaqueGeom);
      const plaqueMesh = new THREE.Mesh(plaqueGeom, plaqueMat);
      zUpGroup.add(plaqueMesh);
    }

    requestRenderRef.current();

    return () => {
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((tx) => tx.dispose());
      disposableGeometries.forEach((g) => g.dispose());
    };
  }, [frame, wood, material, settings, previewModel]);

  const resetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dist = Math.max(frame.outerWidthMm, frame.outerHeightMm) * 0.0145;
    cam.position.set(0, dist * 0.9, dist * 1.05);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
    requestRenderRef.current();
  };

  const stats = previewModel?.stats ?? null;

  return (
    <div className="panel-card preview-card">
      <div className="panel-header">
        <h3 className="panel-title">
          <Box size={18} />
          <span>{t.step2Title}</span>
        </h3>
        <div className="preview-toolbar">
          <button
            type="button"
            className={`tool-chip ${settings.colorStyle === 'natural' ? 'active' : ''}`}
            onClick={onToggleColorStyle}
          >
            <Palette size={14} />
            <span>{t.naturalColorsToggle}</span>
          </button>
          <button
            type="button"
            className={`tool-chip ${settings.showFrame ? 'active' : ''}`}
            onClick={onToggleFrame}
          >
            <Eye size={14} />
            <span>{t.showFrame}</span>
          </button>
          <button
            type="button"
            className={`tool-chip ${settings.wireframe ? 'active' : ''}`}
            onClick={onToggleWireframe}
          >
            <Grid3x3 size={14} />
            <span>{t.wireframe}</span>
          </button>
          <button
            type="button"
            className="tool-chip"
            onClick={resetCamera}
            title="Reset 3D view"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="preview-error-banner">
          <AlertTriangle size={15} />
          <span>{errorMessage}</span>
        </div>
      )}

      {previewModel?.isFallback && (
        <div className="fallback-banner">
          <AlertTriangle size={15} />
          <span>{t.fallbackNotice}</span>
        </div>
      )}

      <div className="three-viewport" ref={mountRef}>
        {isLoading && (
          <div className="viewport-loading-overlay">
            <Loader2 size={20} className="spin" />
            <span>{t.previewLoading}</span>
          </div>
        )}
        {!isLoading && !previewModel && (
          <div className="viewport-empty-overlay">
            <strong>{t.previewEmptyTitle}</strong>
            <span>{t.previewEmptyDesc}</span>
          </div>
        )}
        <div className="viewport-overlay-bottom">
          <span>{t.previewHint}</span>
          {stats && <span className="source-pill">{stats.sourceLabel}</span>}
        </div>
      </div>

      {stats && (
        <div className="model-stats-grid">
          <div className="stat-box">
            <span className="stat-label">{t.statsPrintSize}</span>
            <strong>
              {frame.innerWidthMm} × {frame.innerHeightMm} mm
            </strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">{t.statsTriangles}</span>
            <strong>{stats.previewTriangles.toLocaleString('en-US')}</strong>
          </div>
          {stats.minElevM !== undefined && stats.maxElevM !== undefined ? (
            <div className="stat-box">
              <span className="stat-label">{t.statsElevation}</span>
              <strong>
                {Math.round(stats.minElevM)}m – {Math.round(stats.maxElevM)}m
              </strong>
            </div>
          ) : (
            <div className="stat-box">
              <span className="stat-label">{t.statsCityObjects}</span>
              <strong>
                {stats.buildingCount} / {stats.roadCount}
              </strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
