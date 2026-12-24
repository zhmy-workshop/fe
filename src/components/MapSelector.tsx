import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, MapPin, Search, Sparkles } from 'lucide-react';
import {
  FrameSize,
  GeoBounds,
  Language,
  MapMode,
  MapPreset,
} from '../types/map';
import { Dictionary } from '../i18n/translations';
import { MAP_PRESETS } from '../data/catalog';
import {
  computeBoundsDimensionsKm,
  formatCoordinates,
  GeocodeResult,
  searchPlace,
} from '../services/geocoder';

const MAX_CITY_SPAN_KM = 4.0;
const TERRAIN_MIN_ZOOM = 2;

function computeCityMinZoom(map: L.Map, box: HTMLDivElement): number {
  const bRect = box.getBoundingClientRect();
  const maxSidePx = Math.max(bRect.width, bRect.height);
  if (maxSidePx <= 0) return 14;
  const latRad = (map.getCenter().lat * Math.PI) / 180;
  const cosLat = Math.max(0.15, Math.cos(latRad));
  const needed = (maxSidePx * 156.54303392 * cosLat) / MAX_CITY_SPAN_KM;
  return Math.min(
    18,
    Math.max(TERRAIN_MIN_ZOOM, Math.ceil(Math.log2(Math.max(1, needed))))
  );
}

interface MapSelectorProps {
  lang: Language;
  t: Dictionary;
  mode: MapMode;
  enforceCityLimit: boolean;
  frame: FrameSize;
  isGenerating: boolean;
  onBoundsChange: (bounds: GeoBounds) => void;
  onSelectPreset: (preset: MapPreset) => void;
  onPlacePicked: (title: string, subtitle: string) => void;
  onGenerate: () => void;
}

export function MapSelector({
  lang,
  t,
  mode,
  enforceCityLimit,
  frame,
  isGenerating,
  onBoundsChange,
  onSelectPreset,
  onPlacePicked,
  onGenerate,
}: MapSelectorProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const enforceLimitRef = useRef<boolean>(enforceCityLimit);
  enforceLimitRef.current = enforceCityLimit;

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [currentBounds, setCurrentBounds] = useState<GeoBounds | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>('tara');

  const aspectRatio = frame.innerWidthMm / frame.innerHeightMm;

  const syncCityZoomLimit = useCallback((animate = false) => {
    const map = mapRef.current;
    const box = frameBoxRef.current;
    if (!map || !box) return;

    if (enforceLimitRef.current) {
      const nextMinZoom = computeCityMinZoom(map, box);
      if (map.getMinZoom() !== nextMinZoom) {
        map.setMinZoom(nextMinZoom);
      }
      if (map.getZoom() < nextMinZoom) {
        map.setZoom(nextMinZoom, { animate });
      }
    } else if (map.getMinZoom() !== TERRAIN_MIN_ZOOM) {
      map.setMinZoom(TERRAIN_MIN_ZOOM);
    }
  }, []);

  const computeSelectionBounds = useCallback(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    const box = frameBoxRef.current;
    if (!map || !container || !box) return;

    syncCityZoomLimit(false);

    const cRect = container.getBoundingClientRect();
    const bRect = box.getBoundingClientRect();
    if (cRect.width === 0 || bRect.width === 0) return;

    const nw = map.containerPointToLatLng(
      L.point(bRect.left - cRect.left, bRect.top - cRect.top)
    );
    const se = map.containerPointToLatLng(
      L.point(bRect.right - cRect.left, bRect.bottom - cRect.top)
    );

    const bounds: GeoBounds = {
      north: nw.lat,
      west: nw.lng,
      south: se.lat,
      east: se.lng,
    };
    setCurrentBounds(bounds);
    onBoundsChange(bounds);
  }, [onBoundsChange, syncCityZoomLimit]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initial = MAP_PRESETS[0];
    const map = L.map(mapContainerRef.current, {
      center: initial.center,
      zoom: initial.zoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapRef.current = map;
    map.on('moveend zoomend resize', computeSelectionBounds);

    window.setTimeout(() => {
      map.invalidateSize();
      computeSelectionBounds();
    }, 120);

    return () => {
      map.off('moveend zoomend resize', computeSelectionBounds);
      map.remove();
      mapRef.current = null;
    };
  }, [computeSelectionBounds]);

  // Recompute selection bounds and enforce city zoom limit whenever enforceCityLimit or frame aspect ratio changes
  useEffect(() => {
    const id = window.setTimeout(() => {
      syncCityZoomLimit(true);
      computeSelectionBounds();
    }, 60);
    return () => window.clearTimeout(id);
  }, [enforceCityLimit, aspectRatio, syncCityZoomLimit, computeSelectionBounds]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const found = await searchPlace(query);
      setResults(found);
      if (found.length === 1) {
        pickResult(found[0]);
      }
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const pickResult = (res: GeocodeResult) => {
    const map = mapRef.current;
    if (map) {
      const box = frameBoxRef.current;
      const targetZoom = enforceLimitRef.current
        ? box
          ? Math.max(15, computeCityMinZoom(map, box))
          : 15
        : mode === 'city'
          ? 14
          : 12;
      map.setView([res.lat, res.lng], targetZoom, {
        animate: true,
      });
    }
    onPlacePicked(
      res.shortName.toUpperCase(),
      formatCoordinates(res.lat, res.lng)
    );
    setResults([]);
    setActivePresetId('');
  };

  const handlePresetClick = (preset: MapPreset) => {
    setActivePresetId(preset.id);
    onSelectPreset(preset);
    const map = mapRef.current;
    if (map) {
      map.setView(preset.center, preset.zoom, { animate: true });
    }
  };

  const dims = currentBounds ? computeBoundsDimensionsKm(currentBounds) : null;
  const cityTooWide =
    enforceCityLimit && dims && Math.max(dims.widthKm, dims.heightKm) > 4.2;

  // Compute responsive viewfinder dimensions inside map box
  const boxStyle: React.CSSProperties =
    aspectRatio >= 1
      ? {
          width: '68%',
          aspectRatio: `${frame.innerWidthMm} / ${frame.innerHeightMm}`,
          maxHeight: '78%',
        }
      : {
          height: '76%',
          aspectRatio: `${frame.innerWidthMm} / ${frame.innerHeightMm}`,
          maxWidth: '72%',
        };

  return (
    <div className="panel-card map-selector-card">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">
            <MapPin size={18} />
            <span>{t.step1Title}</span>
          </h3>
        </div>
        {dims && (
          <div className="area-readout">
            <span>{t.areaLabel}:</span>
            <strong>
              {dims.widthKm < 10
                ? `${dims.widthKm.toFixed(2)} × ${dims.heightKm.toFixed(2)} km`
                : `${dims.widthKm.toFixed(1)} × ${dims.heightKm.toFixed(1)} km`}
            </strong>
          </div>
        )}
      </div>

      {/* Place Search */}
      <div className="map-search-wrap">
        <form onSubmit={handleSearch} className="map-search-form">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
          />
          <button type="submit" disabled={searching}>
            {searching ? t.searching : t.searchButton}
          </button>
        </form>

        {results.length > 0 && (
          <ul className="search-results">
            {results.map((r, i) => (
              <li key={`${r.lat}-${r.lng}-${i}`}>
                <button type="button" onClick={() => pickResult(r)}>
                  <strong>{r.shortName}</strong>
                  <span>{r.displayName}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Curated Presets */}
      <div className="preset-bar">
        <span className="preset-label">{t.presetsLabel}</span>
        <div className="preset-chips">
          {MAP_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${activePresetId === preset.id ? 'active' : ''}`}
              onClick={() => handlePresetClick(preset)}
            >
              <span>{lang === 'sr' ? preset.nameSr : preset.nameEn}</span>
              <small>{preset.mode === 'city' ? '🏙' : '⛰'}</small>
            </button>
          ))}
        </div>
      </div>

      {/* Leaflet Map with Aspect-Locked Wooden Frame Viewfinder */}
      <div className="leaflet-stage">
        <div ref={mapContainerRef} className="leaflet-canvas" />
        <div className="selection-overlay" aria-hidden="true">
          <div ref={frameBoxRef} className="selection-frame" style={boxStyle}>
            <span className="corner tl" />
            <span className="corner tr" />
            <span className="corner bl" />
            <span className="corner br" />
            <div className="selection-size-tag">
              {frame.innerWidthMm} × {frame.innerHeightMm} mm
            </div>
          </div>
        </div>
      </div>

      {cityTooWide && <p className="map-hint-warning">{t.cityTooLargeHint}</p>}

      <div className="map-footer-actions">
        <div className="coord-chip">
          {dims
            ? formatCoordinates(dims.centerLat, dims.centerLng)
            : '43.91° N · 19.44° E'}
        </div>
        <button
          type="button"
          className="btn-generate"
          onClick={onGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 size={17} className="spin" />
              <span>{t.generatingUnified}</span>
            </>
          ) : (
            <>
              <Sparkles size={17} />
              <span>{t.generateBtn}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
