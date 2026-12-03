import React, { useState } from 'react';
import { Printer, X, Share2 } from 'lucide-react';
import { SalesInvoice } from '../types/models';
import { useAppStore } from '../store/AppStore';
import { formatArabicDateTime, formatMoney } from '../logic/finance';
import { ar } from '../i18n/ar';

interface ThermalReceiptModalProps {
  invoice: SalesInvoice | null;
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({ invoice, onClose }) => {
  const { db, showToast } = useAppStore();
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>(db.settings.print.paperWidth);

  if (!invoice) return null;

  const { print, currency } = db.settings;
  const widthPx = paperWidth === '58mm' ? 240 : 320;

  const handleShare = () => {
    const text = `فاتورة رقم: ${invoice.invoiceNumber}\nالعميل: ${invoice.customerName}\nالإجمالي: ${formatMoney(invoice.total, currency)}\nالمدفوع: ${formatMoney(invoice.paidAmount, currency)}\nالمتبقي: ${formatMoney(invoice.remainingAmount, currency)}`;
    if (navigator.share) {
      navigator.share({ title: `فاتورة ${invoice.invoiceNumber}`, text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showToast('تم نسخ ملخص الفاتورة للمشاركة');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3 className="card-title">معاينة الفاتورة الحرارية</h3>
          <button onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Paper width selector */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, justifyContent: 'center' }}>
          <button
            className={`chip ${paperWidth === '58mm' ? 'active' : ''}`}
            onClick={() => setPaperWidth('58mm')}
          >
            ورق 58mm
          </button>
          <button
            className={`chip ${paperWidth === '80mm' ? 'active' : ''}`}
            onClick={() => setPaperWidth('80mm')}
          >
            ورق 80mm
          </button>
        </div>

        {/* Receipt Paper Preview */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <div
            className="thermal-print-area"
            style={{
              width: widthPx,
              background: '#ffffff',
              color: '#000000',
              padding: 14,
              borderRadius: 6,
              border: '1px dashed #94a3b8',
              fontSize: paperWidth === '58mm' ? 11 : 12,
              lineHeight: 1.5,
              boxShadow: 'var(--shadow-md)'
            }}
          >
            {/* Header: Factory Logo & Info */}
            <div style={{ textAlign: 'center', borderBottom: '1px dashed #000', paddingBottom: 8, marginBottom: 8 }}>
              {print.showLogo && invoice.identitySnapshot.factoryLogoDataUrl && (
                <img
                  src={invoice.identitySnapshot.factoryLogoDataUrl}
                  alt="شعار المصنع"
                  style={{ maxHeight: 54, maxWidth: '80%', objectFit: 'contain', marginBottom: 4 }}
                />
              )}
              {print.showFactoryInfo && (
                <>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {invoice.identitySnapshot.factoryName}
                  </div>
                  {invoice.identitySnapshot.factoryPhone && (
                    <div>هاتف المصنع: {invoice.identitySnapshot.factoryPhone}</div>
                  )}
                  {invoice.identitySnapshot.factoryAddress && (
                    <div>{invoice.identitySnapshot.factoryAddress}</div>
                  )}
                </>
              )}
              {print.showDistributorInfo && (
                <div style={{ marginTop: 4, fontSize: 11 }}>
                  الموزع: {invoice.identitySnapshot.distributorName}
                  {invoice.identitySnapshot.distributorPhone
                    ? ` | ${invoice.identitySnapshot.distributorPhone}`
                    : ''}
                </div>
              )}
            </div>

            {/* Invoice Meta */}
            <div style={{ borderBottom: '1px dashed #000', paddingBottom: 6, marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>رقم الفاتورة:</span>
                <strong>{invoice.invoiceNumber}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>التاريخ:</span>
                <span>{formatArabicDateTime(invoice.date)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>العميل:</span>
                <strong>{invoice.customerName}</strong>
              </div>
              {invoice.customerPhone && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>هاتف العميل:</span>
                  <span>{invoice.customerPhone}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 8 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #000' }}>
                  <th style={{ textAlign: 'right', padding: '3px 0' }}>الصنف</th>
                  <th style={{ textAlign: 'center', padding: '3px 2px' }}>الكمية</th>
                  <th style={{ textAlign: 'left', padding: '3px 0' }}>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px dotted #cbd5e1' }}>
                    <td style={{ padding: '4px 0' }}>
                      <div>{item.productName}</div>
                      <div style={{ fontSize: 10, color: '#475569' }}>
                        {item.unitName} × {formatMoney(item.unitPrice, currency)}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>
                      {formatMoney(item.lineTotal, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ borderTop: '1px dashed #000', paddingTop: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>إجمالي الأصناف:</span>
                <span>{formatMoney(invoice.subtotal, currency)}</span>
              </div>
              {invoice.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>الخصم:</span>
                  <span>-{formatMoney(invoice.discount, currency)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13 }}>
                <span>الإجمالي النهائي:</span>
                <span>{formatMoney(invoice.total, currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>المدفوع:</span>
                <span>{formatMoney(invoice.paidAmount, currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>المتبقي:</span>
                <span>{formatMoney(invoice.remainingAmount, currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>طريقة الدفع:</span>
                <span>{ar.paymentMethod[invoice.paymentMethod]}</span>
              </div>
            </div>

            {/* Footer */}
            <div style={{ textAlign: 'center', borderTop: '1px dashed #000', marginTop: 8, paddingTop: 6, fontSize: 10 }}>
              {print.footerText}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="grid-2">
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} />
            طباعة الفاتورة
          </button>
          <button className="btn btn-secondary" onClick={handleShare}>
            <Share2 size={16} />
            مشاركة
          </button>
        </div>
      </div>
    </div>
  );
};

