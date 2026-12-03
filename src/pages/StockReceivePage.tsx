import React, { useState } from 'react';
import { Truck, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ReceiptType } from '../types/models';
import { formatArabicDate, formatMoney } from '../logic/finance';
import { ar } from '../i18n/ar';

export const StockReceivePage: React.FC = () => {
  const { db, createStockReceipt, deleteStockReceipt, showToast } = useAppStore();
  const [showForm, setShowForm] = useState(false);

  const [factoryId, setFactoryId] = useState(db.factories[0]?.id || '');
  const [receiptType, setReceiptType] = useState<ReceiptType>('purchase');
  const [factoryDocNumber, setFactoryDocNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<
    Array<{ productId: string; unitType: 'base' | 'secondary'; quantity: number; unitCost?: number }>
  >([]);

  const [selProductId, setSelProductId] = useState(db.products[0]?.id || '');
  const [selQty, setSelQty] = useState('');
  const [selCost, setSelCost] = useState('');

  const selectedProduct = db.products.find((p) => p.id === selProductId);

  const addItem = () => {
    if (!selProductId || Number(selQty) <= 0) return;
    setItems((prev) => [
      ...prev,
      {
        productId: selProductId,
        unitType: 'base',
        quantity: Number(selQty),
        unitCost: selCost ? Number(selCost) : undefined
      }
    ]);
    setSelQty('');
    setSelCost('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createStockReceipt({
      factoryId: factoryId || db.factories[0]?.id || '',
      factoryDocNumber: factoryDocNumber.trim() || undefined,
      receiptType,
      date: new Date().toISOString(),
      items,
      notes: notes.trim() || undefined
    });
    if (!res.ok) {
      showToast(res.error || 'حدث خطأ', 'danger');
      return;
    }
    setItems([]);
    setFactoryDocNumber('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>استلام البضاعة من المصنع</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
          <Plus size={16} />
          {showForm ? 'إغلاق النموذج' : 'سند استلام جديد'}
        </button>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleSave}>
          <h3 className="card-title" style={{ marginBottom: 12 }}>إنشاء سند استلام جديد</h3>

          {db.factories.length === 0 || db.products.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--color-danger)' }}>
              يرجى إضافة مصنع واحد وأصناف أولاً قبل تسجيل الاستلام.
            </div>
          ) : (
            <>
              <div className="grid-2">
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
                <div className="form-group">
                  <label className="form-label">نوع الاستلام</label>
                  <select
                    className="form-select"
                    value={receiptType}
                    onChange={(e) => setReceiptType(e.target.value as ReceiptType)}
                  >
                    <option value="purchase">{ar.receiptType.purchase}</option>
                    <option value="consignment">{ar.receiptType.consignment}</option>
                    <option value="additional">{ar.receiptType.additional}</option>
                    <option value="adjustment">{ar.receiptType.adjustment}</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">رقم سند المصنع (اختياري)</label>
                <input
                  className="form-input"
                  value={factoryDocNumber}
                  onChange={(e) => setFactoryDocNumber(e.target.value)}
                  placeholder="مثال: FAC-9021"
                />
              </div>

              {/* Add Item Box */}
              <div
                style={{
                  background: 'var(--bg-surface-alt)',
                  padding: 10,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  marginBottom: 12
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>إضافة صنف للسند</div>
                <div className="form-group">
                  <select className="form-select" value={selProductId} onChange={(e) => setSelProductId(e.target.value)}>
                    {db.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid-3">
                  <div
                    className="form-input"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      background: 'var(--bg-surface)'
                    }}
                  >
                    {selectedProduct?.baseUnitName || 'كيس'}
                  </div>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    placeholder="الكمية"
                    value={selQty}
                    onChange={(e) => setSelQty(e.target.value)}
                  />
                  <button type="button" className="btn btn-soft-primary" onClick={addItem}>
                    إضافة
                  </button>
                </div>
              </div>

              {items.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  {items.map((it, idx) => {
                    const prod = db.products.find((p) => p.id === it.productId);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-surface-alt)'
                        }}
                      >
                        <span style={{ fontSize: 13 }}>
                          <strong>{prod?.name}</strong> — {it.quantity}{' '}
                          {it.unitType === 'secondary' ? prod?.secondaryUnitName : prod?.baseUnitName}
                        </span>
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          style={{ color: 'var(--color-danger)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <button type="submit" className="btn btn-success btn-block" disabled={items.length === 0}>
                <CheckCircle2 size={16} />
                اعتماد السند وزيادة المخزون
              </button>
            </>
          )}
        </form>
      )}

      {/* Receipts List */}
      {db.stockReceipts.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Truck size={24} />
          </div>
          <div style={{ fontWeight: 700 }}>لا توجد سندات استلام بعد</div>
          <div style={{ fontSize: 13 }}>سجّل البضائع المستلمة من المصنع لتزيد كميات مخزونك تلقائياً.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {db.stockReceipts.map((r) => (
            <div key={r.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.receiptNumber} — {r.factoryName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {ar.receiptType[r.receiptType]} • {formatArabicDate(r.date)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge badge-success">+{r.totalBaseUnits} وحدة</span>
                  <button
                    className="btn btn-sm btn-soft-danger"
                    title="حذف السند وعكس المخزون"
                    onClick={() => {
                      if (window.confirm(`هل تريد حذف سند الاستلام ${r.receiptNumber} وخصم كمياته من المخزون؟`)) {
                        const res = deleteStockReceipt(r.id);
                        if (!res.ok) showToast(res.error || 'تعذر الحذف', 'danger');
                      }
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              {r.totalCost > 0 && (
                <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                  التكلفة الإجمالية: <strong>{formatMoney(r.totalCost, db.settings.currency)}</strong>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

