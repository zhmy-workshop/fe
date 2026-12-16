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

interface MapSelectorProps {
  lang: Language;
  t: Dictionary;
  mode: MapMode;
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

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [currentBounds, setCurrentBounds] = useState<GeoBounds | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>('tara');

  const aspectRatio = frame.innerWidthMm / frame.innerHeightMm;

  const computeSelectionBounds = useCallback(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    const box = frameBoxRef.current;
    if (!map || !container || !box) return;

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
  }, [onBoundsChange]);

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

  // Recompute selection bounds whenever frame aspect ratio changes
  useEffect(() => {
    const id = window.setTimeout(computeSelectionBounds, 60);
    return () => window.clearTimeout(id);
  }, [aspectRatio, computeSelectionBounds]);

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
      map.setView([res.lat, res.lng], mode === 'city' ? 15 : 12, {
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
  const cityTooWide = mode === 'city' && dims && dims.widthKm > 4.2;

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
              <span>
                {mode === 'terrain' ? t.generatingTerrain : t.generatingCity}
              </span>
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
