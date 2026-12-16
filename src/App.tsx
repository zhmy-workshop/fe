import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CityData,
  Currency,
  FabricationSettings,
  GeoBounds,
  GeneratedModelStats,
  Language,
  MapMode,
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
import { fetchCityData } from './services/overpass';
import {
  buildCityMeshes,
  buildTerrainSolidGeometry,
  CityBuildResult,
  TerrainBuildResult,
} from './engine/meshBuilder';
import { buildBinaryStl, downloadBlob } from './engine/stlExporter';
import {
  encode16BitGrayscalePng,
  rasterizeCityHeightmap,
} from './engine/heightmapExporter';
import {
  buildCityLayeredSvg,
  buildTerrainContourSvg,
} from './engine/svgExporter';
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
    async (overrideMode?: MapMode, overrideBounds?: GeoBounds) => {
      const activeMode = overrideMode ?? settings.mode;
      const activeBounds = overrideBounds ?? boundsRef.current;
      const aspect = frame.innerWidthMm / frame.innerHeightMm;

      setIsGenerating(true);
      try {
        if (activeMode === 'terrain') {
          const grid = await fetchTerrainGrid(
            activeBounds,
            settings.resolution,
            aspect
          );
          setTerrainGrid(grid);
        } else {
          const city = await fetchCityData(activeBounds);
          setCityData(city);
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [frame.innerHeightMm, frame.innerWidthMm, settings.mode, settings.resolution]
  );

  // Trigger initial 3D generation on mount once Leaflet initializes bounds
  useEffect(() => {
    if (initialLoadDone.current) return;
    initialLoadDone.current = true;
    const timer = window.setTimeout(() => {
      void generateFromArea('terrain', boundsRef.current);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [generateFromArea]);

  // Build Three.js & exportable terrain geometry live whenever grid/sliders change
  const terrainResult: TerrainBuildResult | null = useMemo(() => {
    if (settings.mode !== 'terrain' || !terrainGrid) return null;
    return buildTerrainSolidGeometry(terrainGrid, frame, settings);
  }, [settings, terrainGrid, frame]);

  useEffect(() => {
    return () => {
      terrainResult?.geometry.dispose();
    };
  }, [terrainResult]);

  // Build Three.js & exportable city geometry live whenever city data/sliders change
  const cityResult: CityBuildResult | null = useMemo(() => {
    if (settings.mode !== 'city' || !cityData) return null;
    return buildCityMeshes(cityData, frame, settings);
  }, [settings, cityData, frame]);

  useEffect(() => {
    return () => {
      cityResult?.allExportGeometries.forEach((g) => g.dispose());
    };
  }, [cityResult]);

  const stats: GeneratedModelStats | null = useMemo(() => {
    if (settings.mode === 'terrain' && terrainResult && terrainGrid) {
      return {
        triangles: terrainResult.triangles,
        widthMm: frame.innerWidthMm,
        heightMm: frame.innerHeightMm,
        totalThicknessMm: terrainResult.totalThicknessMm,
        minElevM: terrainGrid.minElevation,
        maxElevM: terrainGrid.maxElevation,
        sourceLabel:
          terrainGrid.source === 'aws-terrarium'
            ? t.sourceLiveDem
            : t.sourceFallback,
      };
    }
    if (settings.mode === 'city' && cityResult && cityData) {
      return {
        triangles: cityResult.triangles,
        widthMm: frame.innerWidthMm,
        heightMm: frame.innerHeightMm,
        totalThicknessMm: cityResult.totalThicknessMm,
        buildingCount: cityData.buildings.length,
        roadCount: cityData.roads.length,
        sourceLabel:
          cityData.source === 'osm-overpass'
            ? t.sourceLiveOsm
            : t.sourceFallback,
      };
    }
    return null;
  }, [settings.mode, terrainResult, terrainGrid, cityResult, cityData, frame, t]);

  const isFallback =
    (settings.mode === 'terrain' &&
      terrainGrid?.source === 'procedural-fallback') ||
    (settings.mode === 'city' && cityData?.source === 'procedural-fallback');

  const updateSettings = (patch: Partial<FabricationSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleModeChange = (nextMode: MapMode) => {
    setSettings((prev) => ({ ...prev, mode: nextMode }));
    if (nextMode === 'city' && !cityData) {
      void generateFromArea('city', boundsRef.current);
    } else if (nextMode === 'terrain' && !terrainGrid) {
      void generateFromArea('terrain', boundsRef.current);
    }
  };

  const handleSelectPreset = (preset: MapPreset) => {
    setSettings((prev) => ({
      ...prev,
      mode: preset.mode,
      plaqueTitle: (lang === 'sr' ? preset.nameSr : preset.nameEn).toUpperCase(),
      plaqueSubtitle: preset.subtitle,
    }));
    // Wait briefly for Leaflet animation to settle and update boundsRef
    window.setTimeout(() => {
      void generateFromArea(preset.mode, boundsRef.current);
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
    const geoms =
      settings.mode === 'terrain'
        ? terrainResult
          ? [terrainResult.geometry]
          : []
        : cityResult
          ? cityResult.allExportGeometries
          : [];
    if (geoms.length === 0) return;

    const stlBuffer = buildBinaryStl(
      geoms,
      `zmi_radionica ${settings.mode} ${frame.innerWidthMm}x${frame.innerHeightMm}mm`
    );
    downloadBlob(
      new Blob([stlBuffer], { type: 'application/sla' }),
      `${filePrefix}-${settings.mode}.stl`
    );
  };

  const handleExportHeightmap = () => {
    if (settings.mode === 'terrain' && terrainResult) {
      const pngBlob = encode16BitGrayscalePng(
        terrainResult.normalizedHeights,
        terrainResult.width,
        terrainResult.height
      );
      downloadBlob(pngBlob, `${filePrefix}-cnc-16bit-heightmap.png`);
    } else if (settings.mode === 'city' && cityData) {
      const aspect = frame.innerWidthMm / frame.innerHeightMm;
      const w = aspect >= 1 ? 1024 : Math.round(1024 * aspect);
      const h = aspect >= 1 ? Math.round(1024 / aspect) : 1024;
      const heights = rasterizeCityHeightmap(cityData, w, h);
      const pngBlob = encode16BitGrayscalePng(heights, w, h);
      downloadBlob(pngBlob, `${filePrefix}-city-cnc-16bit-heightmap.png`);
    }
  };

  const handleExportSvg = () => {
    if (settings.mode === 'terrain' && terrainResult) {
      const svg = buildTerrainContourSvg(
        terrainResult.normalizedHeights,
        terrainResult.width,
        terrainResult.height,
        frame,
        settings
      );
      downloadBlob(
        new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
        `${filePrefix}-contours-${settings.contourLayers}layers.svg`
      );
    } else if (settings.mode === 'city' && cityData) {
      const svg = buildCityLayeredSvg(cityData, frame, settings);
      downloadBlob(
        new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
        `${filePrefix}-city-layers.svg`
      );
    }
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

  const modelReady =
    (settings.mode === 'terrain' && Boolean(terrainResult)) ||
    (settings.mode === 'city' && Boolean(cityResult));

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
                  terrainResult={terrainResult}
                  cityResult={cityResult}
                  stats={stats}
                  isFallback={isFallback}
                  onToggleFrame={() =>
                    updateSettings({ showFrame: !settings.showFrame })
                  }
                  onToggleWireframe={() =>
                    updateSettings({ wireframe: !settings.wireframe })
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
                  onModeChange={handleModeChange}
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
