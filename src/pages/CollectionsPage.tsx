import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, Plus, CheckCircle2, Printer, X, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDateTime, formatMoney, isSameDay, isSameMonth } from '../logic/finance';
import { CollectionPaymentType, Payment } from '../types/models';

interface CollectionsPageProps {
  initialCustomerId?: string;
}

export const CollectionsPage: React.FC<CollectionsPageProps> = ({ initialCustomerId }) => {
  const { db, getCustomerBalance, recordPayment, deletePayment, showToast } = useAppStore();
  const { currency } = db.settings;

  const [showForm, setShowForm] = useState(Boolean(initialCustomerId));
  const [filterCustomerId, setFilterCustomerId] = useState<string>(initialCustomerId || 'all');
  const [customerId, setCustomerId] = useState(initialCustomerId || db.customers[0]?.id || '');

  useEffect(() => {
    if (initialCustomerId) {
      setCustomerId(initialCustomerId);
      setFilterCustomerId(initialCustomerId);
      setShowForm(true);
    }
  }, [initialCustomerId]);
  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState<CollectionPaymentType>('cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedVoucher, setSelectedVoucher] = useState<Payment | null>(null);

  const summary = useMemo(() => {
    const today = db.payments.filter((p) => isSameDay(p.date)).reduce((s, p) => s + p.amount, 0);
    const month = db.payments.filter((p) => isSameMonth(p.date)).reduce((s, p) => s + p.amount, 0);
    const totalDebts = db.customers.reduce((s, c) => s + Math.max(0, getCustomerBalance(c.id)), 0);
    return { today, month, totalDebts };
  }, [db.payments, db.customers, getCustomerBalance]);

  const customerOpenInvoices = useMemo(() => {
    return db.invoices.filter(
      (i) => i.customerId === customerId && i.status === 'issued' && i.remainingAmount > 0
    );
  }, [db.invoices, customerId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({
      customerId,
      invoiceId: invoiceId || undefined,
      amount: Number(amount) || 0,
      paymentType,
      referenceNumber: referenceNumber.trim() || undefined,
      date: new Date().toISOString(),
      notes: notes.trim() || undefined
    });
    if (!res.ok) {
      showToast(res.error || 'حدث خطأ', 'danger');
      return;
    }
    setAmount('');
    setInvoiceId('');
    setReferenceNumber('');
    setNotes('');
    setShowForm(false);
    if (res.data) setSelectedVoucher(res.data);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>التحصيلات وسندات القبض</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
          <Plus size={16} />
          {showForm ? 'إغلاق' : 'تسجيل تحصيل'}
        </button>
      </div>

      <div className="grid-3">
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>تحصيل اليوم</div>
          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-success)' }}>
            {formatMoney(summary.today, currency)}
          </div>
        </div>
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>تحصيل الشهر</div>
          <div style={{ fontWeight: 700, fontSize: 13 }}>{formatMoney(summary.month, currency)}</div>
        </div>
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>إجمالي الديون</div>
          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-danger)' }}>
            {formatMoney(summary.totalDebts, currency)}
          </div>
        </div>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <h3 className="card-title" style={{ marginBottom: 12 }}>تسجيل تحصيل جديد</h3>
          <div className="form-group">
            <label className="form-label">العميل *</label>
            <select className="form-select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {db.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shopName} (الرصيد: {formatMoney(getCustomerBalance(c.id), currency)})
                </option>
              ))}
            </select>
          </div>

          {customerOpenInvoices.length > 0 && (
            <div className="form-group">
              <label className="form-label">ربط بفاتورة محددة (اختياري)</label>
              <select className="form-select" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
                <option value="">تحصيل من رصيد العميل العام</option>
                {customerOpenInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — متبقي: {formatMoney(inv.remainingAmount, currency)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">المبلغ المستلم *</label>
              <input
                type="number"
                min="1"
                required
                className="form-input"
                placeholder="أدخل المبلغ المستلم"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">طريقة الدفع</label>
              <select
                className="form-select"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as CollectionPaymentType)}
              >
                <option value="cash">نقدي</option>
                <option value="transfer">حوالة بنكية / صرافة</option>
                <option value="cheque">شيك</option>
                <option value="other">أخرى</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-success btn-block">
            <CheckCircle2 size={16} />
            حفظ وإصدار سند قبض
          </button>
        </form>
      )}

      {/* Filter Banner if specific customer is selected */}
      {filterCustomerId !== 'all' && (
        <div
          className="card"
          style={{
            padding: '8px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--color-primary-soft)'
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary)' }}>
            تحصيلات العميل: {db.customers.find((c) => c.id === filterCustomerId)?.shopName}
          </span>
          <button className="btn btn-sm btn-secondary" onClick={() => setFilterCustomerId('all')}>
            عرض كل العملاء
          </button>
        </div>
      )}

      {/* Payments List */}
      {db.payments.filter((p) => filterCustomerId === 'all' || p.customerId === filterCustomerId).length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Banknote size={24} />
          </div>
          <div style={{ fontWeight: 700 }}>لا توجد تحصيلات مسجلة بعد</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {db.payments
            .filter((p) => filterCustomerId === 'all' || p.customerId === filterCustomerId)
            .map((p) => (
              <div key={p.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{p.customerName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {p.voucherNumber} • {formatArabicDateTime(p.date)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <strong style={{ color: 'var(--color-success)' }}>{formatMoney(p.amount, currency)}</strong>
                  <button className="btn btn-sm btn-secondary" onClick={() => setSelectedVoucher(p)} title="طباعة">
                    <Printer size={14} />
                  </button>
                  <button
                    className="btn btn-sm btn-soft-danger"
                    title="إلغاء السند وعكس الحساب"
                    onClick={() => {
                      if (window.confirm(`هل تريد إلغاء سند القبض ${p.voucherNumber} وعكس المبلغ على حساب العميل؟`)) {
                        const res = deletePayment(p.id);
                        if (!res.ok) showToast(res.error || 'خطأ', 'danger');
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Voucher Preview Modal */}
      {selectedVoucher && (
        <div className="modal-backdrop" onClick={() => setSelectedVoucher(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">سند قبض {selectedVoucher.voucherNumber}</h3>
              <button onClick={() => setSelectedVoucher(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="thermal-print-area card" style={{ background: '#fff', color: '#000', marginBottom: 14 }}>
              <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
                سند قبض مالي
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>رقم السند:</span>
                  <strong>{selectedVoucher.voucherNumber}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>التاريخ:</span>
                  <span>{formatArabicDateTime(selectedVoucher.date)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>العميل:</span>
                  <strong>{selectedVoucher.customerName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>المبلغ المقبوض:</span>
                  <strong>{formatMoney(selectedVoucher.amount, currency)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>الرصيد قبل التحصيل:</span>
                  <span>{formatMoney(selectedVoucher.balanceBefore, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>الرصيد بعد التحصيل:</span>
                  <strong>{formatMoney(selectedVoucher.balanceAfter, currency)}</strong>
                </div>
              </div>
            </div>

            <button className="btn btn-primary btn-block" onClick={() => window.print()}>
              <Printer size={16} />
              طباعة سند القبض
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

