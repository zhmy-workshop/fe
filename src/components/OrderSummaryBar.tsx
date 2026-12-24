import { useState } from 'react';
import { Check, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Currency } from '../types/map';
import { Dictionary, formatPrice } from '../i18n/translations';

interface OrderSummaryBarProps {
  t: Dictionary;
  currency: Currency;
  priceRsd: number;
  summaryLine: string;
  disabled: boolean;
  onAddToOrder: () => void;
}

export function OrderSummaryBar({
  t,
  currency,
  priceRsd,
  summaryLine,
  disabled,
  onAddToOrder,
}: OrderSummaryBarProps) {
  const [justAdded, setJustAdded] = useState(false);

  const handleOrder = () => {
    onAddToOrder();
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="panel-card order-summary-bar">
      <div className="order-summary-info">
        <h3 className="panel-title">
          <ShieldCheck size={18} />
          <span>{t.orderBarTitle}</span>
        </h3>
        <p className="panel-sub">{t.orderBarDesc}</p>
        <span className="order-summary-line">{summaryLine}</span>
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
  );
}
