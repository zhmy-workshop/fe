import { Building2, Check, Lock, Mountain } from 'lucide-react';
import { Currency, Language } from '../types/map';
import { Dictionary, formatPrice } from '../i18n/translations';
import { FRAME_SIZES, MAP_PRESETS, WOOD_FINISHES } from '../data/catalog';

interface GuestStudioGateProps {
  lang: Language;
  currency: Currency;
  t: Dictionary;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const SHOWCASE_ART: Array<{
  presetId: string;
  frameId: string;
  woodId: string;
  gradient: string;
}> = [
  {
    presetId: 'tara',
    frameId: '30x30',
    woodId: 'oak',
    gradient: 'linear-gradient(145deg, #5f8c4f 0%, #8a8659 52%, #b6b8ba 86%, #f2f5f8 100%)',
  },
  {
    presetId: 'beograd',
    frameId: '30x40',
    woodId: 'walnut',
    gradient: 'linear-gradient(135deg, #1767a3 0%, #1767a3 28%, #5a8f54 30%, #d4d3ce 55%, #9ea4ac 100%)',
  },
  {
    presetId: 'uvac',
    frameId: '20x20',
    woodId: 'ash',
    gradient: 'linear-gradient(160deg, #1f6fa8 0%, #7aa367 35%, #8a8659 68%, #877f76 100%)',
  },
  {
    presetId: 'novi-sad',
    frameId: '40x50',
    woodId: 'charcoal',
    gradient: 'linear-gradient(130deg, #2a7ab8 0%, #2a7ab8 20%, #d4d3ce 24%, #8d9b72 60%, #9ea4ac 100%)',
  },
];

export function GuestStudioGate({
  lang,
  currency,
  t,
  onOpenAuth,
}: GuestStudioGateProps) {
  return (
    <div className="guest-gate">
      <div className="panel-card guest-gate-hero">
        <span className="guest-gate-badge">
          <Lock size={14} />
          <span>{t.guestGateBadge}</span>
        </span>
        <h3>{t.guestGateTitle}</h3>
        <p className="guest-gate-desc">{t.guestGateDesc}</p>

        <ul className="guest-perks">
          {t.guestPerks.map((perk, idx) => (
            <li key={idx}>
              <Check size={15} />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="guest-gate-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onOpenAuth('register')}
          >
            {t.guestGateCtaRegister}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onOpenAuth('login')}
          >
            {t.guestGateCtaLogin}
          </button>
        </div>
      </div>

      <div className="guest-showcase-block">
        <h4 className="guest-showcase-heading">{t.guestShowcaseTitle}</h4>
        <div className="guest-showcase-grid">
          {SHOWCASE_ART.map((item) => {
            const preset = MAP_PRESETS.find((p) => p.id === item.presetId);
            const frame = FRAME_SIZES.find((f) => f.id === item.frameId);
            const wood = WOOD_FINISHES.find((w) => w.id === item.woodId);
            if (!preset || !frame || !wood) return null;
            const price = frame.priceRsd + wood.priceDeltaRsd;

            return (
              <article key={item.presetId} className="panel-card showcase-card">
                <div
                  className="showcase-frame-mock"
                  style={{
                    borderColor: wood.hex,
                    boxShadow: `inset 0 0 0 2px ${wood.grainHex}`,
                  }}
                >
                  <div
                    className="showcase-relief-mock"
                    style={{ background: item.gradient }}
                  >
                    <span className="showcase-mode-chip">
                      {preset.mode === 'city' ? (
                        <Building2 size={13} />
                      ) : (
                        <Mountain size={13} />
                      )}
                      <span>
                        {preset.mode === 'city' ? t.modeCity : t.modeTerrain}
                      </span>
                    </span>
                  </div>
                  <div className="showcase-plaque-mock">
                    <strong>
                      {(lang === 'sr' ? preset.nameSr : preset.nameEn).toUpperCase()}
                    </strong>
                    <span>{preset.subtitle}</span>
                  </div>
                </div>

                <div className="showcase-card-meta">
                  <div>
                    <strong>{lang === 'sr' ? preset.nameSr : preset.nameEn}</strong>
                    <span className="showcase-sub">
                      {lang === 'sr' ? wood.nameSr : wood.nameEn} ·{' '}
                      {frame.innerWidthMm}×{frame.innerHeightMm} mm
                    </span>
                  </div>
                  <span className="showcase-price">
                    {formatPrice(price, currency)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
