import React, { useMemo, useState } from 'react';
import { Plus, Receipt, Printer, Ban, CheckCircle2, Trash2, Edit2 } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDateTime, formatMoney, isSameDay } from '../logic/finance';
import { SalesInvoice } from '../types/models';
import { ScreenRoute } from '../components/AppShell';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';
import { ar } from '../i18n/ar';

interface SalesPageProps {
  onNavigate: (route: ScreenRoute) => void;
  onEditDraft?: (draftId: string) => void;
}

export const SalesPage: React.FC<SalesPageProps> = ({ onNavigate, onEditDraft }) => {
  const { db, cancelInvoice, issueDraftInvoice, deleteDraftInvoice, showToast } = useAppStore();
  const [filter, setFilter] = useState<'all' | 'today' | 'cash' | 'credit' | 'unpaid' | 'draft'>('all');
  const [previewInvoice, setPreviewInvoice] = useState<SalesInvoice | null>(null);
  const { currency } = db.settings;

  const filtered = useMemo(() => {
    return db.invoices.filter((inv) => {
      if (filter === 'today') return isSameDay(inv.date);
      if (filter === 'cash') return inv.paymentMethod === 'cash';
      if (filter === 'credit') return inv.paymentMethod !== 'cash';
      if (filter === 'unpaid') return inv.remainingAmount > 0 && inv.status === 'issued';
      if (filter === 'draft') return inv.status === 'draft';
      return true;
    });
  }, [db.invoices, filter]);

  const handleCancel = (inv: SalesInvoice) => {
    const reason = window.prompt(`أدخل سبب إلغاء الفاتورة ${inv.invoiceNumber}:`);
    if (!reason || !reason.trim()) return;
    cancelInvoice(inv.id, reason.trim());
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>المبيعات والفواتير</h2>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate('new-invoice')}>
          <Plus size={16} />
          فاتورة جديدة
        </button>
      </div>

      <div className="chips-row">
        {[
          { key: 'all', label: `الكل (${db.invoices.length})` },
          { key: 'today', label: 'اليوم' },
          { key: 'cash', label: 'نقدي' },
          { key: 'credit', label: 'آجل / جزئي' },
          { key: 'unpaid', label: 'عليها متبقي' },
          { key: 'draft', label: 'مسودات' }
        ].map((c) => (
          <button
            key={c.key}
            className={`chip ${filter === c.key ? 'active' : ''}`}
            onClick={() => setFilter(c.key as typeof filter)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Receipt size={24} />
          </div>
          <div style={{ fontWeight: 700 }}>لا توجد فواتير</div>
          <div style={{ fontSize: 13 }}>ابدأ بإنشاء فاتورة بيع جديدة لعملائك.</div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('new-invoice')}>
            إنشاء فاتورة بيع
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((inv) => (
            <div key={inv.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{inv.customerName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {inv.invoiceNumber} • {formatArabicDateTime(inv.date)}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <span
                    className={`badge ${
                      inv.status === 'cancelled'
                        ? 'badge-danger'
                        : inv.status === 'draft'
                        ? 'badge-neutral'
                        : 'badge-primary'
                    }`}
                  >
                    {ar.invoiceStatus[inv.status]}
                  </span>
                  {inv.status === 'issued' && (
                    <span
                      className={`badge ${
                        inv.paymentStatus === 'paid'
                          ? 'badge-success'
                          : inv.paymentStatus === 'partial'
                          ? 'badge-warning'
                          : 'badge-danger'
                      }`}
                    >
                      {ar.paymentStatus[inv.paymentStatus]}
                    </span>
                  )}
                </div>
              </div>

              <div
                className="grid-3"
                style={{
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-color)',
                  fontSize: 12
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-secondary)' }}>الإجمالي</div>
                  <strong>{formatMoney(inv.total, currency)}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)' }}>المدفوع</div>
                  <strong style={{ color: 'var(--color-success)' }}>{formatMoney(inv.paidAmount, currency)}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)' }}>المتبقي</div>
                  <strong style={{ color: inv.remainingAmount > 0 ? 'var(--color-danger)' : 'inherit' }}>
                    {formatMoney(inv.remainingAmount, currency)}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                {inv.status === 'draft' ? (
                  <>
                    <button
                      className="btn btn-sm btn-success"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const res = issueDraftInvoice(inv.id);
                        if (!res.ok) {
                          showToast(res.error || 'تعذر اعتماد المسودة', 'danger');
                        } else if (res.data) {
                          setPreviewInvoice(res.data);
                        }
                      }}
                    >
                      <CheckCircle2 size={14} />
                      اعتماد وإصدار
                    </button>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onEditDraft?.(inv.id)}
                    >
                      <Edit2 size={14} />
                      تحرير
                    </button>
                    <button
                      className="btn btn-sm btn-soft-danger"
                      onClick={() => {
                        if (window.confirm(`هل تريد حذف المسودة ${inv.invoiceNumber}؟`)) {
                          deleteDraftInvoice(inv.id);
                        }
                      }}
                    >
                      <Trash2 size={14} />
                      حذف
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn btn-sm btn-soft-primary"
                      style={{ flex: 1 }}
                      onClick={() => setPreviewInvoice(inv)}
                    >
                      <Printer size={14} />
                      معاينة وطباعة
                    </button>
                    {inv.status !== 'cancelled' && (
                      <button className="btn btn-sm btn-soft-danger" onClick={() => handleCancel(inv)}>
                        <Ban size={14} />
                        إلغاء
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ThermalReceiptModal invoice={previewInvoice} onClose={() => setPreviewInvoice(null)} />
    </div>
  );
};

