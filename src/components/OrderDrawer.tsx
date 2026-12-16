import { useState } from 'react';
import { Check, Copy, Download, Trash2, X } from 'lucide-react';
import { Currency, OrderItem } from '../types/map';
import { Dictionary, formatPrice } from '../i18n/translations';
import { downloadBlob } from '../engine/stlExporter';

interface OrderDrawerProps {
  open: boolean;
  t: Dictionary;
  currency: Currency;
  items: OrderItem[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

export function OrderDrawer({
  open,
  t,
  currency,
  items,
  onClose,
  onRemove,
}: OrderDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const totalRsd = items.reduce((sum, item) => sum + item.priceRsd, 0);

  const handleCopy = async () => {
    const lines = [
      'žmi_radionica — Porudžbina 3D Mape',
      '----------------------------------',
      ...items.map(
        (it, i) =>
          `${i + 1}. ${it.title}${it.subtitle ? ` (${it.subtitle})` : ''} | ${it.mode.toUpperCase()} | ${it.frameSizeLabel} | ${it.woodFinishLabel} | ${it.materialLabel} | ${it.dimensionsMm} | ${formatPrice(it.priceRsd, currency)}`
      ),
      '----------------------------------',
      `${t.drawerTotal}: ${formatPrice(totalRsd, currency)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadJson = () => {
    const payload = JSON.stringify(
      {
        workshop: 'žmi_radionica',
        exportedAt: new Date().toISOString(),
        totalRsd,
        items,
      },
      null,
      2
    );
    downloadBlob(
      new Blob([payload], { type: 'application/json' }),
      'zmi-radionica-order.json'
    );
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="order-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label={t.drawerTitle}
      >
        <div className="drawer-head">
          <h3>{t.drawerTitle}</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <p className="drawer-empty">{t.drawerEmpty}</p>
          ) : (
            <ul className="order-list">
              {items.map((item) => (
                <li key={item.id} className="order-item">
                  <div className="order-item-main">
                    <strong>{item.title}</strong>
                    {item.subtitle && (
                      <span className="order-sub">{item.subtitle}</span>
                    )}
                    <div className="order-meta">
                      <span>{item.frameSizeLabel}</span>
                      <span>·</span>
                      <span>{item.woodFinishLabel}</span>
                      <span>·</span>
                      <span>{item.materialLabel}</span>
                    </div>
                  </div>
                  <div className="order-item-right">
                    <strong>{formatPrice(item.priceRsd, currency)}</strong>
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => onRemove(item.id)}
                      title={t.drawerRemove}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="drawer-total-row">
              <span>{t.drawerTotal}</span>
              <strong>{formatPrice(totalRsd, currency)}</strong>
            </div>
            <button
              type="button"
              className="btn-primary full"
              onClick={handleCopy}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? t.drawerCopied : t.drawerCopyOrder}</span>
            </button>
            <button
              type="button"
              className="btn-secondary full"
              onClick={handleDownloadJson}
            >
              <Download size={16} />
              <span>{t.drawerDownloadAllSpec}</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
