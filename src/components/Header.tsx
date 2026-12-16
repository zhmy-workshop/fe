import { ShoppingBag, Layers } from 'lucide-react';
import { Currency, Language } from '../types/map';
import { Dictionary } from '../i18n/translations';

interface HeaderProps {
  lang: Language;
  currency: Currency;
  t: Dictionary;
  orderCount: number;
  onToggleLang: () => void;
  onToggleCurrency: () => void;
  onOpenDrawer: () => void;
}

export function Header({
  lang,
  currency,
  t,
  orderCount,
  onToggleLang,
  onToggleCurrency,
  onOpenDrawer,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a href="#top" className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">
            <Layers size={18} strokeWidth={2.2} />
          </span>
          <span className="brand-text">
            <strong className="brand-name">žmi_radionica</strong>
            <span className="brand-tagline">{t.brandTagline}</span>
          </span>
        </a>

        <nav className="header-nav" aria-label="Primary">
          <a href="#studio">{t.navStudio}</a>
          <a href="#collection">{t.navCollection}</a>
          <a href="#process">{t.navProcess}</a>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="pill-toggle"
            onClick={onToggleLang}
            title="Switch language / Promeni jezik"
          >
            <span className={lang === 'sr' ? 'active' : ''}>SR</span>
            <span className="sep">/</span>
            <span className={lang === 'en' ? 'active' : ''}>EN</span>
          </button>

          <button
            type="button"
            className="pill-toggle"
            onClick={onToggleCurrency}
            title="Switch currency / Promeni valutu"
          >
            <span className={currency === 'RSD' ? 'active' : ''}>RSD</span>
            <span className="sep">/</span>
            <span className={currency === 'EUR' ? 'active' : ''}>EUR</span>
          </button>

          <button
            type="button"
            className="btn-order-nav"
            onClick={onOpenDrawer}
          >
            <ShoppingBag size={16} />
            <span>{t.navOrder}</span>
            {orderCount > 0 && <span className="order-badge">{orderCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
