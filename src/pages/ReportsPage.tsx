import React, { useMemo, useState } from 'react';
import { Download, BarChart3, AlertCircle, Printer } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatMoney, isSameDay, isSameMonth, isWithinDays, roundMoney } from '../logic/finance';

export const ReportsPage: React.FC = () => {
  const { db, getCustomerBalance, showToast } = useAppStore();
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all' | 'custom'>('month');
  const todayIso = new Date().toISOString().slice(0, 10);
  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);
  const { currency } = db.settings;

  const data = useMemo(() => {
    const inPeriod = (iso: string) => {
      if (period === 'today') return isSameDay(iso);
      if (period === 'week') return isWithinDays(iso, 7);
      if (period === 'month') return isSameMonth(iso);
      if (period === 'custom') {
        const day = iso.slice(0, 10);
        if (fromDate && day < fromDate) return false;
        if (toDate && day > toDate) return false;
        return true;
      }
      return true;
    };

    const invoices = db.invoices.filter((i) => i.status === 'issued' && inPeriod(i.date));
    const totalSales = invoices.reduce((s, i) => s + i.total, 0);
    const totalDiscount = invoices.reduce((s, i) => s + i.discount, 0);
    const cashReceivedFromInvoices = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const creditRemaining = invoices.reduce((s, i) => s + i.remainingAmount, 0);
    const avgInvoice = invoices.length > 0 ? roundMoney(totalSales / invoices.length, currency.decimals) : 0;

    const collections = db.payments.filter((p) => inPeriod(p.date)).reduce((s, p) => s + p.amount, 0);
    const returnsTotal = db.salesReturns.filter((r) => inPeriod(r.date)).reduce((s, r) => s + r.refundAmount, 0);

    // Profit calculation (only if cost is available on all sold items)
    let hasAllCosts = invoices.length > 0;
    let totalCost = 0;
    for (const inv of invoices) {
      for (const it of inv.items) {
        if (it.unitCostSnapshot === undefined) {
          hasAllCosts = false;
        } else {
          totalCost += it.unitCostSnapshot * it.baseQuantity;
        }
      }
    }
    const grossProfit = hasAllCosts ? roundMoney(totalSales - totalCost - returnsTotal, currency.decimals) : null;

    // Top debtors
    const topDebtors = db.customers
      .map((c) => ({ name: c.shopName, balance: getCustomerBalance(c.id) }))
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);

    return {
      invoicesCount: invoices.length,
      totalSales,
      totalDiscount,
      cashReceivedFromInvoices,
      creditRemaining,
      avgInvoice,
      collections,
      returnsTotal,
      hasAllCosts,
      totalCost,
      grossProfit,
      topDebtors
    };
  }, [db, period, fromDate, toDate, currency.decimals, getCustomerBalance]);

  const exportCsv = () => {
    const rows = [
      ['رقم الفاتورة', 'العميل', 'التاريخ', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة'],
      ...db.invoices.map((i) => [
        i.invoiceNumber,
        i.customerName,
        i.date.slice(0, 10),
        String(i.total),
        String(i.paidAmount),
        String(i.remainingAmount),
        i.status
      ])
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `joubh-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير التقرير بصيغة CSV');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>التقارير والإحصائيات</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-sm btn-primary" onClick={() => window.print()}>
            <Printer size={14} />
            طباعة / PDF
          </button>
          <button className="btn btn-sm btn-soft-primary" onClick={exportCsv}>
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      <div className="chips-row">
        {[
          { k: 'today', l: 'اليوم' },
          { k: 'week', l: 'آخر 7 أيام' },
          { k: 'month', l: 'هذا الشهر' },
          { k: 'all', l: 'كل الفترات' },
          { k: 'custom', l: 'فترة مخصصة' }
        ].map((p) => (
          <button
            key={p.k}
            className={`chip ${period === p.k ? 'active' : ''}`}
            onClick={() => setPeriod(p.k as typeof period)}
          >
            {p.l}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <div className="card grid-2" style={{ padding: 12 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">من تاريخ</label>
            <input
              type="date"
              className="form-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">إلى تاريخ</label>
            <input
              type="date"
              className="form-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="thermal-print-area" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Sales Report */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <BarChart3 size={16} color="var(--color-primary)" />
            <h3 className="card-title">تقرير المبيعات والنقد والآجل</h3>
          </div>
        </div>
        <div className="grid-2" style={{ gap: 10 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>إجمالي المبيعات</div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{formatMoney(data.totalSales, currency)}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>عدد الفواتير / المتوسط</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {data.invoicesCount} ({formatMoney(data.avgInvoice, currency)})
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>المقبوض من الفواتير</div>
            <div style={{ fontWeight: 700, color: 'var(--color-success)' }}>
              {formatMoney(data.cashReceivedFromInvoices, currency)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>المتبقي آجل</div>
            <div style={{ fontWeight: 700, color: 'var(--color-warning)' }}>
              {formatMoney(data.creditRemaining, currency)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>التحصيلات</div>
            <div style={{ fontWeight: 700, color: 'var(--color-success)' }}>
              {formatMoney(data.collections, currency)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>المرتجعات</div>
            <div style={{ fontWeight: 700, color: 'var(--color-danger)' }}>
              {formatMoney(data.returnsTotal, currency)}
            </div>
          </div>
        </div>
      </div>

      {/* Profit Report */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 8 }}>تقرير الأرباح</h3>
        {data.grossProfit !== null ? (
          <div className="grid-2">
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>تكلفة البضاعة المباعة</div>
              <strong>{formatMoney(data.totalCost, currency)}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>الربح الإجمالي</div>
              <strong style={{ color: 'var(--color-success)', fontSize: 16 }}>
                {formatMoney(data.grossProfit, currency)}
              </strong>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            <AlertCircle size={16} color="var(--color-warning)" />
            <span>
              لا يمكن احتساب الأرباح بدقة لعدم توفر تكلفة الشراء لجميع الأصناف المباعة في هذه الفترة.
            </span>
          </div>
        )}
      </div>

      {/* Top Debtors */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 8 }}>أعلى العملاء مديونية</h3>
        {data.topDebtors.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>لا توجد ديون مستحقة حالياً.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.topDebtors.map((d) => (
              <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{d.name}</span>
                <strong style={{ color: 'var(--color-danger)' }}>{formatMoney(d.balance, currency)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

