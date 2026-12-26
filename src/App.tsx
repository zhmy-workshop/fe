import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthUser,
  Currency,
  FabricationSettings,
  GeoBounds,
  Language,
  MapLayers,
  MapPreset,
  OrderItem,
} from './types/map';
import { translations } from './i18n/translations';
import {
  FRAME_SIZES,
  MAP_PRESETS,
  RELIEF_MATERIALS,
  WOOD_FINISHES,
} from './data/catalog';
import {
  ApiError,
  fetchCurrentUser,
  fetchTier1Preview,
  logoutUser,
} from './services/api';
import {
  DecodedPreviewModel,
  decodeTier1Preview,
} from './services/previewDecoder';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { MapSelector } from './components/MapSelector';
import { Preview3D } from './components/Preview3D';
import { ConfigPanel } from './components/ConfigPanel';
import { OrderSummaryBar } from './components/OrderSummaryBar';
import { GuestStudioGate } from './components/GuestStudioGate';
import { AuthModal } from './components/AuthModal';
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

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('register');

  const [isGenerating, setIsGenerating] = useState(false);
  const [previewModel, setPreviewModel] = useState<DecodedPreviewModel | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const boundsRef = useRef<GeoBounds>(INITIAL_BOUNDS);
  const activeAbortRef = useRef<AbortController | null>(null);
  const settingsRef = useRef<FabricationSettings>(INITIAL_SETTINGS);
  const lastFetchedUserIdRef = useRef<string | null>(null);
  settingsRef.current = settings;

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
    previewModel?.estimatedPriceRsd ??
    frame.priceRsd + wood.priceDeltaRsd + material.priceDeltaRsd;

  const handleBoundsChange = useCallback((next: GeoBounds) => {
    boundsRef.current = next;
    setBounds(next);
  }, []);

  // Dispose Three.js geometries whenever previewModel changes or unmounts
  useEffect(() => {
    return () => {
      previewModel?.allGeometries.forEach((g) => g.dispose());
    };
  }, [previewModel]);

  // Check current session once on mount without triggering any map requests for guests
  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((user) => {
        if (active) setAuthUser(user);
      })
      .catch(() => {
        if (active) setAuthUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const requestPreview = useCallback(
    async (
      overrideBounds?: GeoBounds,
      overrideSettings?: FabricationSettings
    ) => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      const s = overrideSettings ?? settingsRef.current;
      const activeBounds = overrideBounds ?? boundsRef.current;

      setIsGenerating(true);
      setPreviewError(null);
      try {
        const res = await fetchTier1Preview(
          {
            bounds: activeBounds,
            mode: s.mode,
            frameSizeId: s.frameSizeId,
            woodFinishId: s.woodFinishId,
            reliefMaterialId: s.reliefMaterialId,
            baseThicknessMm: s.baseThicknessMm,
            maxReliefHeightMm: s.maxReliefHeightMm,
            exaggeration: s.exaggeration,
            smoothing: s.smoothing,
            buildingScale: s.buildingScale,
            plaqueTitle: s.plaqueTitle,
            plaqueSubtitle: s.plaqueSubtitle,
            layers: s.layers,
            colorStyle: s.colorStyle,
            waterCutout: s.waterCutout,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        const decoded = decodeTier1Preview(res);
        setPreviewModel(decoded);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          setAuthUser(null);
          setPreviewModel(null);
          setPreviewError(t.previewErrSession);
          setAuthModalMode('login');
          setAuthModalOpen(true);
        } else if (err instanceof ApiError && err.status === 429) {
          setPreviewError(t.previewErrRateLimit);
        } else {
          setPreviewError(t.previewErrGeneric);
        }
      } finally {
        if (activeAbortRef.current === controller) {
          setIsGenerating(false);
        }
      }
    },
    [t.previewErrGeneric, t.previewErrRateLimit, t.previewErrSession]
  );

  // Trigger initial protected preview when a user signs in (and clean up on sign-out)
  useEffect(() => {
    if (!authUser) {
      lastFetchedUserIdRef.current = null;
      activeAbortRef.current?.abort();
      setPreviewModel(null);
      setPreviewError(null);
      setIsGenerating(false);
      return;
    }
    if (lastFetchedUserIdRef.current === authUser.id) return;
    lastFetchedUserIdRef.current = authUser.id;
    const timer = window.setTimeout(() => {
      void requestPreview(boundsRef.current, settingsRef.current);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [authUser, requestPreview]);

  // Debounced Tier 1 preview refresh when geometry-affecting settings change
  const geometrySignature = useMemo(
    () =>
      JSON.stringify({
        frameSizeId: settings.frameSizeId,
        layers: settings.layers,
        waterCutout: settings.waterCutout,
        baseThicknessMm: settings.baseThicknessMm,
        maxReliefHeightMm: settings.maxReliefHeightMm,
        exaggeration: settings.exaggeration,
        smoothing: settings.smoothing,
        buildingScale: settings.buildingScale,
      }),
    [
      settings.baseThicknessMm,
      settings.buildingScale,
      settings.exaggeration,
      settings.frameSizeId,
      settings.layers,
      settings.maxReliefHeightMm,
      settings.smoothing,
      settings.waterCutout,
    ]
  );

  const prevSignatureRef = useRef<string>(geometrySignature);
  useEffect(() => {
    if (!authUser) {
      prevSignatureRef.current = geometrySignature;
      return;
    }
    if (prevSignatureRef.current === geometrySignature) return;
    prevSignatureRef.current = geometrySignature;

    const timer = window.setTimeout(() => {
      void requestPreview(boundsRef.current, settingsRef.current);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [authUser, geometrySignature, requestPreview]);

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
  };

  const handleSelectPreset = (preset: MapPreset) => {
    const isCity = preset.mode === 'city';
    const nextSettings: FabricationSettings = {
      ...settingsRef.current,
      mode: preset.mode,
      layers: {
        ...settingsRef.current.layers,
        elevation: true,
        water: true,
        greenery: true,
        roads: true,
        buildings: isCity,
      },
      plaqueTitle: (lang === 'sr' ? preset.nameSr : preset.nameEn).toUpperCase(),
      plaqueSubtitle: preset.subtitle,
    };
    setSettings(nextSettings);
    prevSignatureRef.current = JSON.stringify({
      frameSizeId: nextSettings.frameSizeId,
      layers: nextSettings.layers,
      waterCutout: nextSettings.waterCutout,
      baseThicknessMm: nextSettings.baseThicknessMm,
      maxReliefHeightMm: nextSettings.maxReliefHeightMm,
      exaggeration: nextSettings.exaggeration,
      smoothing: nextSettings.smoothing,
      buildingScale: nextSettings.buildingScale,
    });
    if (authUser) {
      window.setTimeout(() => {
        void requestPreview(boundsRef.current, nextSettings);
      }, 520);
    }
  };

  const handlePlacePicked = (title: string, subtitle: string) => {
    setSettings((prev) => ({
      ...prev,
      plaqueTitle: title,
      plaqueSubtitle: subtitle,
    }));
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state regardless
    }
    setAuthUser(null);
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

  const summaryLine = `${lang === 'sr' ? frame.labelSr : frame.labelEn} · ${lang === 'sr' ? wood.nameSr : wood.nameEn} · ${lang === 'sr' ? material.nameSr : material.nameEn}`;

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        currency={currency}
        t={t}
        orderCount={orders.length}
        user={authUser}
        onToggleLang={() => setLang((l) => (l === 'sr' ? 'en' : 'sr'))}
        onToggleCurrency={() =>
          setCurrency((c) => (c === 'RSD' ? 'EUR' : 'RSD'))
        }
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenAuth={handleOpenAuth}
        onLogout={() => void handleLogout()}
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

            {authLoading ? (
              <div className="panel-card studio-loading-card">
                <span>{t.authSubmitting}</span>
              </div>
            ) : !authUser ? (
              <GuestStudioGate
                lang={lang}
                currency={currency}
                t={t}
                onOpenAuth={handleOpenAuth}
              />
            ) : (
              <>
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
                      onGenerate={() => void requestPreview()}
                    />

                    <Preview3D
                      t={t}
                      frame={frame}
                      wood={wood}
                      material={material}
                      settings={settings}
                      previewModel={previewModel}
                      isLoading={isGenerating}
                      errorMessage={previewError}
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

                <OrderSummaryBar
                  t={t}
                  currency={currency}
                  priceRsd={totalPriceRsd}
                  summaryLine={summaryLine}
                  disabled={isGenerating}
                  onAddToOrder={handleAddToOrder}
                />
              </>
            )}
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

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        t={t}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user) => {
          setAuthUser(user);
          setPreviewError(null);
        }}
      />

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
