import { ArrowDown, Compass, Cpu, TreePine } from 'lucide-react';
import { Dictionary } from '../i18n/translations';

interface HeroBannerProps {
  t: Dictionary;
}

export function HeroBanner({ t }: HeroBannerProps) {
  return (
    <section id="top" className="hero-section">
      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="hero-badge">{t.heroBadge}</span>
          <h1 className="hero-title">{t.heroTitle}</h1>
          <p className="hero-subtitle">{t.heroSubtitle}</p>

          <div className="hero-ctas">
            <a href="#studio" className="btn-primary">
              <span>{t.heroCtaPrimary}</span>
              <ArrowDown size={17} />
            </a>
            <a href="#collection" className="btn-secondary">
              {t.heroCtaSecondary}
            </a>
          </div>

          <div className="hero-meta-strip">
            <div className="hero-meta-item">
              <TreePine size={16} />
              <span>{t.heroStats.wood}</span>
            </div>
            <div className="hero-meta-item">
              <Cpu size={16} />
              <span>{t.heroStats.export}</span>
            </div>
            <div className="hero-meta-item">
              <Compass size={16} />
              <span>{t.heroStats.madeIn}</span>
            </div>
          </div>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="hero-frame-card">
            <div className="hero-wood-bezel">
              <div className="hero-topo-art">
                <svg viewBox="0 0 320 260" className="hero-topo-svg">
                  <defs>
                    <linearGradient id="topoBg" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f4efe4" />
                      <stop offset="100%" stopColor="#dfd3be" />
                    </linearGradient>
                  </defs>
                  <rect width="320" height="260" fill="url(#topoBg)" />
                  <path d="M-10,210 C55,165 95,120 155,140 C215,160 250,95 330,110 L330,270 L-10,270 Z" fill="#d9cab1" />
                  <path d="M-10,225 C65,180 110,145 170,160 C230,175 265,125 330,138 L330,270 L-10,270 Z" fill="#cbba9c" />
                  <path d="M18,178 C65,122 108,82 152,96 C196,110 232,58 292,76" fill="none" stroke="#2d4739" strokeWidth="1.4" opacity="0.55" />
                  <path d="M38,162 C78,116 118,92 156,108 C194,124 234,80 278,94" fill="none" stroke="#2d4739" strokeWidth="1.2" opacity="0.45" />
                  <path d="M62,148 C96,112 126,100 160,118 C194,136 226,98 264,112" fill="none" stroke="#2d4739" strokeWidth="1" opacity="0.38" />
                  <path d="M90,138 C118,118 136,114 162,126 C188,138 214,114 242,124" fill="none" stroke="#c06c45" strokeWidth="1.3" opacity="0.7" />
                  <circle cx="152" cy="96" r="4" fill="#c06c45" />
                </svg>
                <div className="hero-plaque">
                  <strong>PLANINA TARA</strong>
                  <span>43.91° N · 19.44° E · žmi_radionica</span>
                </div>
              </div>
            </div>
            <div className="hero-card-chips">
              <span>STL · 270×270 mm</span>
              <span>16-bit CNC PNG</span>
              <span>SVG Layers</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
