import { useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Mountain,
  Sliders,
  Wrench,
} from 'lucide-react';
import {
  Currency,
  FabricationSettings,
  Language,
  MapMode,
} from '../types/map';
import { Dictionary, formatPrice } from '../i18n/translations';
import {
  FRAME_SIZES,
  RELIEF_MATERIALS,
  WOOD_FINISHES,
} from '../data/catalog';

interface ConfigPanelProps {
  lang: Language;
  currency: Currency;
  t: Dictionary;
  settings: FabricationSettings;
  onChange: (patch: Partial<FabricationSettings>) => void;
  onModeChange: (mode: MapMode) => void;
}

export function ConfigPanel({
  lang,
  currency,
  t,
  settings,
  onChange,
  onModeChange,
}: ConfigPanelProps) {
  const [makerOpen, setMakerOpen] = useState(true);

  return (
    <div className="panel-card config-panel">
      <div className="panel-header">
        <h3 className="panel-title">
          <Sliders size={18} />
          <span>{t.step3Title}</span>
        </h3>
      </div>

      {/* Mode Selector: Terrain vs City */}
      <div className="field-block">
        <label className="field-label">{t.modeLabel}</label>
        <div className="mode-grid">
          <button
            type="button"
            className={`mode-btn ${settings.mode === 'terrain' ? 'active' : ''}`}
            onClick={() => onModeChange('terrain')}
          >
            <Mountain size={18} />
            <div>
              <strong>{t.modeTerrain}</strong>
              <span>{t.modeTerrainDesc}</span>
            </div>
          </button>
          <button
            type="button"
            className={`mode-btn ${settings.mode === 'city' ? 'active' : ''}`}
            onClick={() => onModeChange('city')}
          >
            <Building2 size={18} />
            <div>
              <strong>{t.modeCity}</strong>
              <span>{t.modeCityDesc}</span>
            </div>
          </button>
        </div>
      </div>

      {/* Frame Size */}
      <div className="field-block">
        <label className="field-label">{t.frameSizeLabel}</label>
        <div className="size-grid">
          {FRAME_SIZES.map((fs) => (
            <button
              key={fs.id}
              type="button"
              className={`size-btn ${settings.frameSizeId === fs.id ? 'active' : ''}`}
              onClick={() => onChange({ frameSizeId: fs.id })}
            >
              <strong>{lang === 'sr' ? fs.labelSr : fs.labelEn}</strong>
              <span className="size-meta">
                {fs.innerWidthMm}×{fs.innerHeightMm} mm ·{' '}
                {formatPrice(fs.priceRsd, currency)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Wood Species */}
      <div className="field-block">
        <label className="field-label">{t.woodFinishLabel}</label>
        <div className="swatch-row">
          {WOOD_FINISHES.map((w) => (
            <button
              key={w.id}
              type="button"
              className={`swatch-btn ${settings.woodFinishId === w.id ? 'active' : ''}`}
              onClick={() => onChange({ woodFinishId: w.id })}
            >
              <span
                className="swatch-dot"
                style={{
                  background: `linear-gradient(135deg, ${w.hex}, ${w.grainHex})`,
                }}
              />
              <span className="swatch-name">
                {lang === 'sr' ? w.nameSr : w.nameEn}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Relief Material */}
      <div className="field-block">
        <label className="field-label">{t.reliefMaterialLabel}</label>
        <div className="material-list">
          {RELIEF_MATERIALS.map((mat) => (
            <button
              key={mat.id}
              type="button"
              className={`material-btn ${settings.reliefMaterialId === mat.id ? 'active' : ''}`}
              onClick={() => onChange({ reliefMaterialId: mat.id })}
            >
              <span
                className="material-chip"
                style={{ backgroundColor: mat.hex }}
              />
              <span className="material-name">
                {lang === 'sr' ? mat.nameSr : mat.nameEn}
              </span>
              <span className={`process-tag ${mat.process}`}>
                {mat.process === 'cnc' ? 'CNC' : '3D'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Frame Engraving */}
      <div className="field-block">
        <label className="field-label">{t.engravingLabel}</label>
        <div className="engraving-inputs">
          <input
            type="text"
            maxLength={32}
            value={settings.plaqueTitle}
            onChange={(e) => onChange({ plaqueTitle: e.target.value })}
            placeholder={t.plaqueTitlePlaceholder}
          />
          <input
            type="text"
            maxLength={48}
            value={settings.plaqueSubtitle}
            onChange={(e) => onChange({ plaqueSubtitle: e.target.value })}
            placeholder={t.plaqueSubtitlePlaceholder}
          />
        </div>
      </div>

      {/* Maker / Workshop Fabrication Sliders */}
      <div className="maker-accordion">
        <button
          type="button"
          className="maker-toggle"
          onClick={() => setMakerOpen((o) => !o)}
        >
          <span className="maker-toggle-left">
            <Wrench size={15} />
            <span>{t.makerSettingsToggle}</span>
          </span>
          {makerOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {makerOpen && (
          <div className="maker-sliders">
            <div className="slider-row">
              <div className="slider-head">
                <label>{t.baseThickness}</label>
                <span>{settings.baseThicknessMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={8}
                step={0.5}
                value={settings.baseThicknessMm}
                onChange={(e) =>
                  onChange({ baseThicknessMm: parseFloat(e.target.value) })
                }
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>{t.maxReliefHeight}</label>
                <span>{settings.maxReliefHeightMm.toFixed(0)} mm</span>
              </div>
              <input
                type="range"
                min={6}
                max={32}
                step={1}
                value={settings.maxReliefHeightMm}
                onChange={(e) =>
                  onChange({ maxReliefHeightMm: parseFloat(e.target.value) })
                }
              />
            </div>

            {settings.mode === 'terrain' ? (
              <>
                <div className="slider-row">
                  <div className="slider-head">
                    <label>{t.exaggeration}</label>
                    <span>{settings.exaggeration.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4.5}
                    step={0.1}
                    value={settings.exaggeration}
                    onChange={(e) =>
                      onChange({ exaggeration: parseFloat(e.target.value) })
                    }
                  />
                </div>

                <div className="slider-row">
                  <div className="slider-head">
                    <label>{t.smoothing}</label>
                    <span>{settings.smoothing}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={1}
                    value={settings.smoothing}
                    onChange={(e) =>
                      onChange({ smoothing: parseInt(e.target.value, 10) })
                    }
                  />
                </div>

                <div className="slider-row">
                  <div className="slider-head">
                    <label>{t.meshResolution}</label>
                    <span>{settings.resolution} px</span>
                  </div>
                  <input
                    type="range"
                    min={90}
                    max={220}
                    step={10}
                    value={settings.resolution}
                    onChange={(e) =>
                      onChange({ resolution: parseInt(e.target.value, 10) })
                    }
                  />
                </div>

                <div className="slider-row">
                  <div className="slider-head">
                    <label>{t.contourLayers}</label>
                    <span>{settings.contourLayers}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={20}
                    step={1}
                    value={settings.contourLayers}
                    onChange={(e) =>
                      onChange({ contourLayers: parseInt(e.target.value, 10) })
                    }
                  />
                </div>
              </>
            ) : (
              <div className="slider-row">
                <div className="slider-head">
                  <label>{t.buildingHeight}</label>
                  <span>{settings.buildingScale.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.4}
                  step={0.1}
                  value={settings.buildingScale}
                  onChange={(e) =>
                    onChange({ buildingScale: parseFloat(e.target.value) })
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
