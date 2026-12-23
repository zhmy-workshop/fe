import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CityData,
  Currency,
  FabricationSettings,
  GeoBounds,
  GeneratedModelStats,
  Language,
  MapLayers,
  MapPreset,
  OrderItem,
  TerrainGrid,
} from './types/map';
import { translations } from './i18n/translations';
import {
  FRAME_SIZES,
  MAP_PRESETS,
  RELIEF_MATERIALS,
  WOOD_FINISHES,
} from './data/catalog';
import { fetchTerrainGrid } from './services/elevation';
import { fetchMapFeatures } from './services/overpass';
import {
  buildUnifiedMapMeshes,
  UnifiedBuildResult,
} from './engine/meshBuilder';
import { buildBinaryStl, downloadBlob } from './engine/stlExporter';
import { encode16BitGrayscalePng } from './engine/heightmapExporter';
import { buildUnifiedSvg } from './engine/svgExporter';
import { buildWorkshopJobSpec, slugifyFilename } from './engine/specExporter';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { MapSelector } from './components/MapSelector';
import { Preview3D } from './components/Preview3D';
import { ConfigPanel } from './components/ConfigPanel';
import { ExportPanel } from './components/ExportPanel';
import { WorkshopShowcase } from './components/WorkshopShowcase';
import { OrderDrawer } from './components/OrderDrawer';

const INITIAL_BOUNDS: GeoBounds = {
  north: 43.98,
  south: 43.84,
  east: 19.54,
  west: 19.35,
};

const INITIAL_SETTINGS: FabricationSettings = {
  mode: 'terrain',
  frameSizeId: '30x30',
  woodFinishId: 'oak',
  reliefMaterialId: 'pla-ivory',
  baseThicknessMm: 3.0,
  maxReliefHeightMm: 16,
  exaggeration: 1.8,
  smoothing: 1,
  resolution: 140,
  contourLayers: 12,
  buildingScale: 1.1,
  plaqueTitle: 'PLANINA TARA',
  plaqueSubtitle: '43.91° N · 19.44° E',
  showFrame: true,
  wireframe: false,
  layers: {
    elevation: true,
    water: true,
    greenery: true,
    roads: true,
    buildings: false,
  },
  colorStyle: 'natural',
  waterCutout: false,
};

export default function App() {
  const [lang, setLang] = useState<Language>('sr');
  const [currency, setCurrency] = useState<Currency>('RSD');
  const [settings, setSettings] = useState<FabricationSettings>(INITIAL_SETTINGS);
  const [bounds, setBounds] = useState<GeoBounds>(INITIAL_BOUNDS);
  const [isGenerating, setIsGenerating] = useState(false);

  const [terrainGrid, setTerrainGrid] = useState<TerrainGrid | null>(null);
  const [cityData, setCityData] = useState<CityData | null>(null);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const boundsRef = useRef<GeoBounds>(INITIAL_BOUNDS);
  const initialLoadDone = useRef(false);

  const t = translations[lang];

  const frame = useMemo(
    () =>
      FRAME_SIZES.find((f) => f.id === settings.frameSizeId) ?? FRAME_SIZES[1],
    [settings.frameSizeId]
  );

  const wood = useMemo(
    () =>
      WOOD_FINISHES.find((w) => w.id === settings.woodFinishId) ??
      WOOD_FINISHES[0],
    [settings.woodFinishId]
  );

  const material = useMemo(
    () =>
      RELIEF_MATERIALS.find((m) => m.id === settings.reliefMaterialId) ??
      RELIEF_MATERIALS[0],
    [settings.reliefMaterialId]
  );

  const totalPriceRsd =
    frame.priceRsd + wood.priceDeltaRsd + material.priceDeltaRsd;

  const handleBoundsChange = useCallback((next: GeoBounds) => {
    boundsRef.current = next;
    setBounds(next);
  }, []);

  const generateFromArea = useCallback(
    async (
      overrideBounds?: GeoBounds,
      overrideIncludeBuildings?: boolean
    ) => {
      const activeBounds = overrideBounds ?? boundsRef.current;
      const includeBuildings =
        overrideIncludeBuildings ?? settings.layers.buildings;
      const aspect = frame.innerWidthMm / frame.innerHeightMm;

      setIsGenerating(true);
      try {
        const [grid, features] = await Promise.all([
          fetchTerrainGrid(activeBounds, settings.resolution, aspect),
          fetchMapFeatures(activeBounds, {
            includeBuildings,
            includeMinorRoads: includeBuildings,
          }),
        ]);
        setTerrainGrid(grid);
        setCityData(features);
      } finally {
        setIsGenerating(false);
      }
    },
    [
      frame.innerHeightMm,
      frame.innerWidthMm,
      settings.layers.buildings,
      settings.resolution,
    ]
  );

  // Trigger initial unified 3D generation on mount once Leaflet initializes bounds
  useEffect(() => {
    if (initialLoadDone.current) return;
    initialLoadDone.current = true;
    const timer = window.setTimeout(() => {
      void generateFromArea(boundsRef.current, false);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [generateFromArea]);

  // Build unified Three.js & exportable geometry live whenever data, layers, or sliders change
  const unifiedResult: UnifiedBuildResult | null = useMemo(() => {
    if (!terrainGrid && !cityData) return null;
    return buildUnifiedMapMeshes(terrainGrid, cityData, frame, settings);
  }, [settings, terrainGrid, cityData, frame]);

  useEffect(() => {
    return () => {
      unifiedResult?.allExportGeometries.forEach((g) => g.dispose());
    };
  }, [unifiedResult]);

  const stats: GeneratedModelStats | null = useMemo(() => {
    if (!unifiedResult) return null;
    const sources: string[] = [];
    if (settings.layers.elevation && terrainGrid) {
      sources.push(
        terrainGrid.source === 'aws-terrarium' ? 'DEM' : t.sourceFallback
      );
    }
    if (
      (settings.layers.water ||
        settings.layers.greenery ||
        settings.layers.roads ||
        settings.layers.buildings) &&
      cityData
    ) {
      sources.push(
        cityData.source === 'osm-overpass' ? 'OSM' : t.sourceFallback
      );
    }
    return {
      triangles: unifiedResult.triangles,
      widthMm: frame.innerWidthMm,
      heightMm: frame.innerHeightMm,
      totalThicknessMm: unifiedResult.totalThicknessMm,
      minElevM:
        settings.layers.elevation && terrainGrid
          ? terrainGrid.minElevation
          : undefined,
      maxElevM:
        settings.layers.elevation && terrainGrid
          ? terrainGrid.maxElevation
          : undefined,
      buildingCount: cityData?.buildings.length ?? 0,
      roadCount: cityData?.roads.length ?? 0,
      sourceLabel: sources.join(' + ') || t.sourceLiveDem,
    };
  }, [unifiedResult, terrainGrid, cityData, frame, settings.layers, t]);

  const isFallback =
    (settings.layers.elevation &&
      terrainGrid?.source === 'procedural-fallback') ||
    (settings.layers.buildings && cityData?.source === 'procedural-fallback');

  const updateSettings = (patch: Partial<FabricationSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleLayer = (key: keyof MapLayers) => {
    setSettings((prev) => {
      const nextVal = !prev.layers[key];
      const nextLayers = { ...prev.layers, [key]: nextVal };
      const nextMode = nextLayers.buildings ? 'city' : 'terrain';
      return { ...prev, mode: nextMode, layers: nextLayers };
    });
    if (key === 'buildings' && !settings.layers.buildings) {
      // Enabling 3D buildings: wait briefly for MapSelector zoom cap, then fetch building detail
      window.setTimeout(() => {
        void generateFromArea(boundsRef.current, true);
      }, 420);
    }
  };

  const handleSelectPreset = (preset: MapPreset) => {
    const isCity = preset.mode === 'city';
    setSettings((prev) => ({
      ...prev,
      mode: preset.mode,
      layers: {
        ...prev.layers,
        elevation: true,
        water: true,
        greenery: true,
        roads: true,
        buildings: isCity,
      },
      plaqueTitle: (lang === 'sr' ? preset.nameSr : preset.nameEn).toUpperCase(),
      plaqueSubtitle: preset.subtitle,
    }));
    // Wait briefly for Leaflet animation to settle and update boundsRef
    window.setTimeout(() => {
      void generateFromArea(boundsRef.current, isCity);
    }, 520);
  };

  const handlePlacePicked = (title: string, subtitle: string) => {
    setSettings((prev) => ({
      ...prev,
      plaqueTitle: title,
      plaqueSubtitle: subtitle,
    }));
  };

  const filePrefix = `${slugifyFilename(settings.plaqueTitle)}-${frame.innerWidthMm}x${frame.innerHeightMm}mm`;

  const handleExportStl = () => {
    if (!unifiedResult || unifiedResult.allExportGeometries.length === 0) return;

    const stlBuffer = buildBinaryStl(
      unifiedResult.allExportGeometries,
      `zmi_radionica unified ${frame.innerWidthMm}x${frame.innerHeightMm}mm`
    );
    downloadBlob(
      new Blob([stlBuffer], { type: 'application/sla' }),
      `${filePrefix}-${settings.waterCutout ? 'cutout-' : ''}map.stl`
    );
  };

  const handleExportHeightmap = () => {
    if (!unifiedResult) return;
    const pngBlob = encode16BitGrayscalePng(
      unifiedResult.normalizedHeights,
      unifiedResult.width,
      unifiedResult.height
    );
    downloadBlob(pngBlob, `${filePrefix}-cnc-16bit-heightmap.png`);
  };

  const handleExportSvg = () => {
    if (!unifiedResult) return;
    const svg = buildUnifiedSvg({
      normalizedHeights: unifiedResult.normalizedHeights,
      cols: unifiedResult.width,
      rows: unifiedResult.height,
      cityData,
      frame,
      settings,
    });
    downloadBlob(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      `${filePrefix}-${settings.waterCutout ? 'water-cutout-' : ''}layers.svg`
    );
  };

  const handleExportSpec = () => {
    const json = buildWorkshopJobSpec({
      bounds,
      frame,
      wood,
      material,
      settings,
      priceRsd: totalPriceRsd,
    });
    downloadBlob(
      new Blob([json], { type: 'application/json;charset=utf-8' }),
      `${filePrefix}-workshop-job.json`
    );
  };

  const handleAddToOrder = () => {
    const item: OrderItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      title: settings.plaqueTitle || MAP_PRESETS[0].nameSr,
      subtitle: settings.plaqueSubtitle,
      mode: settings.mode,
      frameSizeLabel: lang === 'sr' ? frame.labelSr : frame.labelEn,
      woodFinishLabel: lang === 'sr' ? wood.nameSr : wood.nameEn,
      materialLabel: lang === 'sr' ? material.nameSr : material.nameEn,
      bounds,
      priceRsd: totalPriceRsd,
      dimensionsMm: `${frame.innerWidthMm}×${frame.innerHeightMm} mm (ram ${frame.outerWidthMm}×${frame.outerHeightMm} mm)`,
    };
    setOrders((prev) => [item, ...prev]);
  };

  const modelReady = Boolean(unifiedResult);

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        currency={currency}
        t={t}
        orderCount={orders.length}
        onToggleLang={() => setLang((l) => (l === 'sr' ? 'en' : 'sr'))}
        onToggleCurrency={() =>
          setCurrency((c) => (c === 'RSD' ? 'EUR' : 'RSD'))
        }
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      <main>
        <HeroBanner t={t} />

        <section id="studio" className="studio-section">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">{t.studioEyebrow}</span>
              <h2>{t.studioTitle}</h2>
              <p>{t.studioDesc}</p>
            </div>

            <div className="studio-layout">
              <div className="studio-left-col">
                <MapSelector
                  lang={lang}
                  t={t}
                  mode={settings.mode}
                  enforceCityLimit={settings.layers.buildings}
                  frame={frame}
                  isGenerating={isGenerating}
                  onBoundsChange={handleBoundsChange}
                  onSelectPreset={handleSelectPreset}
                  onPlacePicked={handlePlacePicked}
                  onGenerate={() => void generateFromArea()}
                />

                <Preview3D
                  t={t}
                  frame={frame}
                  wood={wood}
                  material={material}
                  settings={settings}
                  unifiedResult={unifiedResult}
                  stats={stats}
                  isFallback={isFallback}
                  onToggleFrame={() =>
                    updateSettings({ showFrame: !settings.showFrame })
                  }
                  onToggleWireframe={() =>
                    updateSettings({ wireframe: !settings.wireframe })
                  }
                  onToggleColorStyle={() =>
                    updateSettings({
                      colorStyle:
                        settings.colorStyle === 'natural'
                          ? 'material'
                          : 'natural',
                    })
                  }
                />
              </div>

              <div className="studio-right-col">
                <ConfigPanel
                  lang={lang}
                  currency={currency}
                  t={t}
                  settings={settings}
                  onChange={updateSettings}
                  onToggleLayer={handleToggleLayer}
                />
              </div>
            </div>

            <ExportPanel
              t={t}
              currency={currency}
              priceRsd={totalPriceRsd}
              disabled={!modelReady || isGenerating}
              onExportStl={handleExportStl}
              onExportHeightmap={handleExportHeightmap}
              onExportSvg={handleExportSvg}
              onExportSpec={handleExportSpec}
              onAddToOrder={handleAddToOrder}
            />
          </div>
        </section>

        <WorkshopShowcase lang={lang} t={t} />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>žmi_radionica</strong>
            <p>{t.footerNote}</p>
          </div>
          <span className="footer-copy">{t.footerRights}</span>
        </div>
      </footer>

      <OrderDrawer
        open={drawerOpen}
        t={t}
        currency={currency}
        items={orders}
        onClose={() => setDrawerOpen(false)}
        onRemove={(id) =>
          setOrders((prev) => prev.filter((item) => item.id !== id))
        }
      />
    </div>
  );
}
