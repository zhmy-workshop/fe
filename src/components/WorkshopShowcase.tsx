import { ArrowUpRight, Armchair, Boxes, Map, Puzzle } from 'lucide-react';
import { Language } from '../types/map';
import { Dictionary } from '../i18n/translations';
import { WORKSHOP_CATEGORIES } from '../data/catalog';

interface WorkshopShowcaseProps {
  lang: Language;
  t: Dictionary;
}

const ICONS: Record<string, React.ReactNode> = {
  maps: <Map size={22} />,
  toys: <Puzzle size={22} />,
  prints: <Boxes size={22} />,
  furniture: <Armchair size={22} />,
};

export function WorkshopShowcase({ lang, t }: WorkshopShowcaseProps) {
  return (
    <>
      <section id="collection" className="showcase-section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">{t.collectionEyebrow}</span>
            <h2>{t.collectionTitle}</h2>
            <p>{t.collectionSubtitle}</p>
          </div>

          <div className="category-grid">
            {WORKSHOP_CATEGORIES.map((cat) => (
              <article
                key={cat.id}
                className={`category-card ${cat.status === 'active' ? 'is-active' : ''}`}
              >
                <div className="category-top">
                  <span
                    className="category-icon"
                    style={{ backgroundColor: cat.accent }}
                  >
                    {ICONS[cat.id]}
                  </span>
                  <span className={`status-pill ${cat.status}`}>
                    {cat.status === 'active' ? t.activeNow : t.comingSoon}
                  </span>
                </div>
                <h3>{lang === 'sr' ? cat.titleSr : cat.titleEn}</h3>
                <p>{lang === 'sr' ? cat.descSr : cat.descEn}</p>
                {cat.status === 'active' && (
                  <a href="#studio" className="category-link">
                    <span>{t.navStudio}</span>
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="process" className="process-section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">{t.processEyebrow}</span>
            <h2>{t.processTitle}</h2>
          </div>

          <div className="process-grid">
            {t.processSteps.map((step, i) => (
              <div key={i} className="process-card">
                <span className="process-num">0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
