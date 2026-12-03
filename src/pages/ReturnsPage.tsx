import React, { useState } from 'react';
import { RotateCcw, AlertOctagon, Factory as FactoryIcon } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDate, formatMoney } from '../logic/finance';

export const ReturnsPage: React.FC = () => {
  const { db, recordSalesReturn, recordFactoryReturn, recordDamage, showToast } = useAppStore();
  const [tab, setTab] = useState<'customer' | 'factory' | 'damage'>('customer');
  const { currency } = db.settings;

  const [customerId, setCustomerId] = useState(db.customers[0]?.id || '');
  const [factoryId, setFactoryId] = useState(db.factories[0]?.id || '');
  const [productId, setProductId] = useState(db.products[0]?.id || '');
  const [unitType, setUnitType] = useState<'base' | 'secondary'>('base');
  const [quantity, setQuantity] = useState('1');
  const [refundAmount, setRefundAmount] = useState('0');
  const [condition, setCondition] = useState<'resalable' | 'damaged'>('resalable');
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || Number(quantity) <= 0) return;

    if (tab === 'customer') {
      const res = recordSalesReturn({
        customerId,
        productId,
        unitType,
        quantity: Number(quantity),
        refundAmount: Number(refundAmount) || 0,
        condition,
        reason: reason.trim() || 'مرتجع عميل'
      });
      if (!res.ok) showToast(res.error || 'خطأ', 'danger');
    } else if (tab === 'factory') {
      const res = recordFactoryReturn({
        factoryId,
        productId,
        unitType,
        quantity: Number(quantity),
        reason: reason.trim() || 'مرتجع إلى المصنع'
      });
      if (!res.ok) showToast(res.error || 'خطأ', 'danger');
    } else {
      const res = recordDamage({
        productId,
        unitType,
        quantity: Number(quantity),
        reason: reason.trim() || 'تلف بضاعة'
      });
      if (!res.ok) showToast(res.error || 'خطأ', 'danger');
    }

    setQuantity('1');
    setRefundAmount('0');
    setReason('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>المرتجعات والتالف</h2>

      <div className="chips-row">
        <button className={`chip ${tab === 'customer' ? 'active' : ''}`} onClick={() => setTab('customer')}>
          مرتجع من عميل ({db.salesReturns.length})
        </button>
        <button className={`chip ${tab === 'factory' ? 'active' : ''}`} onClick={() => setTab('factory')}>
          مرتجع للمصنع ({db.factoryReturns.length})
        </button>
        <button className={`chip ${tab === 'damage' ? 'active' : ''}`} onClick={() => setTab('damage')}>
          التالف ({db.damagedProducts.length})
        </button>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <h3 className="card-title" style={{ marginBottom: 10 }}>
          {tab === 'customer' ? 'تسجيل مرتجع من عميل' : tab === 'factory' ? 'تسجيل مرتجع إلى المصنع' : 'تسجيل منتج تالف'}
        </h3>

        {tab === 'customer' && (
          <div className="form-group">
            <label className="form-label">العميل</label>
            <select className="form-select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {db.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shopName}
                </option>
              ))}
            </select>
          </div>
        )}

        {tab === 'factory' && (
          <div className="form-group">
            <label className="form-label">المصنع</label>
            <select className="form-select" value={factoryId} onChange={(e) => setFactoryId(e.target.value)}>
              {db.factories.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">الصنف</label>
          <select className="form-select" value={productId} onChange={(e) => setProductId(e.target.value)}>
            {db.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">الوحدة</label>
            <select
              className="form-select"
              value={unitType}
              onChange={(e) => setUnitType(e.target.value as 'base' | 'secondary')}
            >
              <option value="base">كيس / وحدة أساسية</option>
              <option value="secondary">كرتون</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الكمية</label>
            <input
              type="number"
              min="1"
              className="form-input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
        </div>

        {tab === 'customer' && (
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">المبلغ المخصوم من دين العميل</label>
              <input
                type="number"
                min="0"
                className="form-input"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">حالة البضاعة</label>
              <select
                className="form-select"
                value={condition}
                onChange={(e) => setCondition(e.target.value as 'resalable' | 'damaged')}
              >
                <option value="resalable">صالحة (تُعاد للمخزون)</option>
                <option value="damaged">تالفة (لا تُعاد للمخزون)</option>
              </select>
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">السبب</label>
          <input
            className="form-input"
            placeholder="مثال: انتهاء صلاحية، تلف أثناء النقل..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block">
          تسجيل العملية
        </button>
      </form>

      {/* History */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {tab === 'customer' &&
          db.salesReturns.map((r) => (
            <div key={r.id} className="card" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  <RotateCcw size={13} /> {r.productName} ({r.quantity} {r.unitName})
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {r.customerName} • {formatArabicDate(r.date)}
                </div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <strong>{formatMoney(r.refundAmount, currency)}</strong>
                <div>
                  <span className={`badge ${r.condition === 'resalable' ? 'badge-success' : 'badge-danger'}`}>
                    {r.condition === 'resalable' ? 'صالح' : 'تالف'}
                  </span>
                </div>
              </div>
            </div>
          ))}

        {tab === 'factory' &&
          db.factoryReturns.map((r) => (
            <div key={r.id} className="card" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  <FactoryIcon size={13} /> {r.productName}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {r.factoryName} • {formatArabicDate(r.date)}
                </div>
              </div>
              <span className="badge badge-warning">
                -{r.quantity} {r.unitName}
              </span>
            </div>
          ))}

        {tab === 'damage' &&
          db.damagedProducts.map((d) => (
            <div key={d.id} className="card" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  <AlertOctagon size={13} color="var(--color-danger)" /> {d.productName}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {d.reason} • {formatArabicDate(d.date)}
                </div>
              </div>
              <span className="badge badge-danger">
                -{d.quantity} {d.unitName}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
};

