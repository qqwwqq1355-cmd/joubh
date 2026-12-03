import React, { useMemo, useState } from 'react';
import { Trash2, CheckCircle2, Save, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatMoney, roundMoney, toBaseUnits } from '../logic/finance';
import { PaymentMethod, SalesInvoice } from '../types/models';
import { ScreenRoute } from '../components/AppShell';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';

interface NewInvoicePageProps {
  onNavigate: (route: ScreenRoute, customerId?: string) => void;
  initialCustomerId?: string;
  draftId?: string;
}

export const NewInvoicePage: React.FC<NewInvoicePageProps> = ({
  onNavigate,
  initialCustomerId,
  draftId
}) => {
  const { db, createInvoice, deleteDraftInvoice, showToast } = useAppStore();
  const { currency } = db.settings;

  const existingDraft = draftId ? db.invoices.find((i) => i.id === draftId && i.status === 'draft') : undefined;

  const [customerId, setCustomerId] = useState(
    existingDraft?.customerId || initialCustomerId || db.customers[0]?.id || ''
  );
  const [factoryId, setFactoryId] = useState(existingDraft?.factoryId || db.factories[0]?.id || '');
  const [items, setItems] = useState<
    Array<{
      productId: string;
      unitType: 'base' | 'secondary';
      quantity: number;
      unitPrice: number;
      discount: number;
    }>
  >(
    existingDraft
      ? existingDraft.items.map((it) => ({
          productId: it.productId,
          unitType: it.unitType,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount
        }))
      : []
  );

  const [selProductId, setSelProductId] = useState(db.products[0]?.id || '');
  const [selUnit, setSelUnit] = useState<'base' | 'secondary'>('base');
  const [selQty, setSelQty] = useState('');

  const [discount, setDiscount] = useState(existingDraft && existingDraft.discount > 0 ? String(existingDraft.discount) : '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(existingDraft?.paymentMethod || 'cash');
  const [paidAmount, setPaidAmount] = useState(
    existingDraft && existingDraft.paymentMethod === 'partial' && existingDraft.paidAmount > 0
      ? String(existingDraft.paidAmount)
      : ''
  );
  const [notes, setNotes] = useState(existingDraft?.notes || '');
  const [issuedInvoice, setIssuedInvoice] = useState<SalesInvoice | null>(null);

  const selectedProduct = db.products.find((p) => p.id === selProductId);

  const handleProductChange = (newProdId: string) => {
    setSelProductId(newProdId);
    // Default automatically to the product's base stock unit (e.g. كيس)
    setSelUnit('base');
  };

  const addItem = () => {
    const qty = Number(selQty);
    if (!selectedProduct || qty <= 0) return;
    const unitPrice =
      selUnit === 'secondary' ? selectedProduct.secondaryUnitPrice : selectedProduct.baseUnitPrice;
    setItems((prev) => [
      ...prev,
      {
        productId: selectedProduct.id,
        unitType: selUnit,
        quantity: qty,
        unitPrice,
        discount: 0
      }
    ]);
    setSelQty('');
  };

  const subtotal = useMemo(() => {
    return items.reduce((sum, it) => sum + roundMoney(it.quantity * it.unitPrice - it.discount, currency.decimals), 0);
  }, [items, currency.decimals]);

  const finalTotal = Math.max(0, roundMoney(subtotal - (Number(discount) || 0), currency.decimals));

  const handleIssue = (asDraft: boolean) => {
    const res = createInvoice({
      customerId,
      factoryId: factoryId || undefined,
      date: new Date().toISOString(),
      items,
      discount: Number(discount) || 0,
      paymentMethod,
      paidAmount: paymentMethod === 'partial' ? Number(paidAmount) || 0 : 0,
      asDraft,
      notes: notes.trim() || undefined
    });
    if (!res.ok) {
      showToast(res.error || 'تعذر حفظ الفاتورة', 'danger');
      return;
    }
    if (existingDraft) {
      deleteDraftInvoice(existingDraft.id);
    }
    if (!asDraft && res.data) {
      setIssuedInvoice(res.data);
    } else {
      onNavigate('sales');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
          {existingDraft ? `تحرير المسودة ${existingDraft.invoiceNumber}` : 'إنشاء فاتورة بيع جديدة'}
        </h2>
        <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('sales')}>
          <ArrowRight size={14} />
          رجوع
        </button>
      </div>

      {db.customers.length === 0 || db.products.length === 0 ? (
        <div className="card empty-state">
          <div style={{ fontWeight: 700 }}>تحتاج إلى إضافة عميل وأصناف أولاً</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('customers')}>
              إضافة عميل
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('products')}>
              إضافة صنف
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Step 1: Customer & Factory */}
          <div className="card">
            <div className="form-group">
              <label className="form-label">العميل / البقالة *</label>
              <select className="form-select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                {db.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shopName} ({c.ownerName})
                  </option>
                ))}
              </select>
            </div>
            {db.factories.length > 1 && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">هوية المصنع على الفاتورة</label>
                <select className="form-select" value={factoryId} onChange={(e) => setFactoryId(e.target.value)}>
                  {db.factories.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Step 2: Add Products */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 10 }}>إضافة الأصناف</h3>
            <div className="form-group">
              <select className="form-select" value={selProductId} onChange={(e) => handleProductChange(e.target.value)}>
                {db.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (متاح: {p.currentStockBaseUnits} {p.baseUnitName})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid-3">
              <select
                className="form-select"
                value={selUnit}
                onChange={(e) => setSelUnit(e.target.value as 'base' | 'secondary')}
              >
                {selectedProduct && selectedProduct.unitsPerSecondary > 1 && (
                  <option value="secondary">
                    {selectedProduct.secondaryUnitName} ({formatMoney(selectedProduct.secondaryUnitPrice, currency)})
                  </option>
                )}
                <option value="base">
                  {selectedProduct?.baseUnitName || 'كيس'} ({formatMoney(selectedProduct?.baseUnitPrice || 0, currency)})
                </option>
              </select>
              <input
                type="number"
                min="1"
                className="form-input"
                value={selQty}
                onChange={(e) => setSelQty(e.target.value)}
                placeholder="الكمية"
              />
              <button type="button" className="btn btn-primary" onClick={addItem}>
                إضافة
              </button>
            </div>

            {items.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {items.map((it, idx) => {
                  const prod = db.products.find((p) => p.id === it.productId);
                  const baseQty = prod ? toBaseUnits(it.quantity, it.unitType, prod.unitsPerSecondary) : it.quantity;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 10,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-surface-alt)'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{prod?.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          {it.quantity} {it.unitType === 'secondary' ? prod?.secondaryUnitName : prod?.baseUnitName} (
                          {baseQty} {prod?.baseUnitName}) × {formatMoney(it.unitPrice, currency)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <strong>{formatMoney(it.quantity * it.unitPrice, currency)}</strong>
                        <button
                          type="button"
                          style={{ color: 'var(--color-danger)' }}
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Totals & Payment Method */}
          <div className="card">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">الخصم العام</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">طريقة الدفع</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  <option value="cash">نقدي بالكامل</option>
                  <option value="credit">آجل (على الحساب)</option>
                  <option value="partial">دفع جزئي</option>
                </select>
              </div>
            </div>

            {paymentMethod === 'partial' && (
              <div className="form-group">
                <label className="form-label">المبلغ المدفوع الآن</label>
                <input
                  type="number"
                  min="0"
                  max={finalTotal}
                  className="form-input"
                  placeholder="أدخل المبلغ المدفوع"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                />
                <div style={{ fontSize: 12, color: 'var(--color-warning)', marginTop: 4 }}>
                  المتبقي آجل: {formatMoney(Math.max(0, finalTotal - (Number(paidAmount) || 0)), currency)}
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 0',
                borderTop: '1px solid var(--border-color)',
                fontSize: 16,
                fontWeight: 700
              }}
            >
              <span>الإجمالي النهائي</span>
              <span style={{ color: 'var(--color-primary)' }}>{formatMoney(finalTotal, currency)}</span>
            </div>

            <div className="grid-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={items.length === 0}
                onClick={() => handleIssue(false)}
              >
                <CheckCircle2 size={16} />
                اعتماد وإصدار
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={items.length === 0}
                onClick={() => handleIssue(true)}
              >
                <Save size={16} />
                حفظ كمسودة
              </button>
            </div>
          </div>
        </>
      )}

      <ThermalReceiptModal
        invoice={issuedInvoice}
        onClose={() => {
          setIssuedInvoice(null);
          onNavigate('sales');
        }}
      />
    </div>
  );
};

