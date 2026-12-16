import { useState } from 'react';
import {
  Box,
  Check,
  Download,
  FileCode2,
  FileJson,
  Image as ImageIcon,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { Currency } from '../types/map';
import { Dictionary, formatPrice } from '../i18n/translations';

interface ExportPanelProps {
  t: Dictionary;
  currency: Currency;
  priceRsd: number;
  disabled: boolean;
  onExportStl: () => void;
  onExportHeightmap: () => void;
  onExportSvg: () => void;
  onExportSpec: () => void;
  onAddToOrder: () => void;
}

export function ExportPanel({
  t,
  currency,
  priceRsd,
  disabled,
  onExportStl,
  onExportHeightmap,
  onExportSvg,
  onExportSpec,
  onAddToOrder,
}: ExportPanelProps) {
  const [justAdded, setJustAdded] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const runExport = (key: string, fn: () => void) => {
    setBusyKey(key);
    window.setTimeout(() => {
      try {
        fn();
      } finally {
        setBusyKey(null);
      }
    }, 30);
  };

  const handleOrder = () => {
    onAddToOrder();
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="panel-card export-panel">
      <div className="export-header">
        <div>
          <h3 className="panel-title">
            <Wrench size={18} />
            <span>{t.exportSectionTitle}</span>
          </h3>
          <p className="panel-sub">{t.exportSectionDesc}</p>
        </div>

        <div className="price-order-box">
          <div className="price-stack">
            <span className="price-label">{t.totalPrice}</span>
            <strong className="price-value">
              {formatPrice(priceRsd, currency)}
            </strong>
          </div>
          <button
            type="button"
            className={`btn-add-order ${justAdded ? 'added' : ''}`}
            onClick={handleOrder}
            disabled={disabled}
          >
            {justAdded ? <Check size={17} /> : <ShoppingBag size={17} />}
            <span>{justAdded ? t.addedToOrder : t.addToOrder}</span>
          </button>
        </div>
      </div>

      <div className="export-cards-grid">
        <div className="export-item featured">
          <div className="export-icon stl">
            <Box size={20} />
          </div>
          <div className="export-info">
            <strong>{t.exportStlTitle}</strong>
            <p>{t.exportStlDesc}</p>
          </div>
          <button
            type="button"
            className="btn-download primary"
            disabled={disabled || busyKey !== null}
            onClick={() => runExport('stl', onExportStl)}
          >
            <Download size={15} />
            <span>{busyKey === 'stl' ? t.exporting : '.STL'}</span>
          </button>
        </div>

        <div className="export-item">
          <div className="export-icon png">
            <ImageIcon size={20} />
          </div>
          <div className="export-info">
            <strong>{t.exportHeightmapTitle}</strong>
            <p>{t.exportHeightmapDesc}</p>
          </div>
          <button
            type="button"
            className="btn-download"
            disabled={disabled || busyKey !== null}
            onClick={() => runExport('png', onExportHeightmap)}
          >
            <Download size={15} />
            <span>{busyKey === 'png' ? t.exporting : '16-bit PNG'}</span>
          </button>
        </div>

        <div className="export-item">
          <div className="export-icon svg">
            <FileCode2 size={20} />
          </div>
          <div className="export-info">
            <strong>{t.exportSvgTitle}</strong>
            <p>{t.exportSvgDesc}</p>
          </div>
          <button
            type="button"
            className="btn-download"
            disabled={disabled || busyKey !== null}
            onClick={() => runExport('svg', onExportSvg)}
          >
            <Download size={15} />
            <span>{busyKey === 'svg' ? t.exporting : '.SVG'}</span>
          </button>
        </div>

        <div className="export-item">
          <div className="export-icon json">
            <FileJson size={20} />
          </div>
          <div className="export-info">
            <strong>{t.exportSpecTitle}</strong>
            <p>{t.exportSpecDesc}</p>
          </div>
          <button
            type="button"
            className="btn-download"
            disabled={disabled || busyKey !== null}
            onClick={() => runExport('spec', onExportSpec)}
          >
            <Download size={15} />
            <span>{busyKey === 'spec' ? t.exporting : '.JSON'}</span>
          </button>
        </div>
      </div>

      <div className="fabrication-notes">
        <strong>{t.fabricationNotesTitle}</strong>
        <ul>
          {t.fabricationNotes.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
