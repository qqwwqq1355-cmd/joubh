import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Wallet,
  CreditCard,
  Users,
  Package,
  FilePlus2,
  Truck,
  Banknote,
  UserPlus,
  BarChart3,
  PackagePlus,
  AlertTriangle
} from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDate, formatMoney, isSameDay, isSameMonth, isWithinDays } from '../logic/finance';
import { ScreenRoute } from '../components/AppShell';
import { ar } from '../i18n/ar';

interface DashboardPageProps {
  onNavigate: (route: ScreenRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { db, getCustomerBalance } = useAppStore();
  const [chartPeriod, setChartPeriod] = useState<'today' | 'week' | 'month'>('week');
  const { currency } = db.settings;

  const stats = useMemo(() => {
    const issued = db.invoices.filter((i) => i.status === 'issued');
    const todaySales = issued
      .filter((i) => isSameDay(i.date))
      .reduce((sum, i) => sum + i.total, 0);
    const monthSales = issued
      .filter((i) => isSameMonth(i.date))
      .reduce((sum, i) => sum + i.total, 0);
    const cashSales = issued
      .filter((i) => i.paymentMethod === 'cash')
      .reduce((sum, i) => sum + i.total, 0);
    const creditSales = issued
      .filter((i) => i.paymentMethod !== 'cash')
      .reduce((sum, i) => sum + i.remainingAmount, 0);
    const totalDebts = db.customers.reduce((sum, c) => sum + Math.max(0, getCustomerBalance(c.id)), 0);
    const totalCollections = db.payments.reduce((sum, p) => sum + p.amount, 0);
    const totalCashIn = db.cashLedger.reduce((sum, c) => sum + c.amount, 0);
    const lowStockCount = db.products.filter((p) => p.currentStockBaseUnits <= p.lowStockThreshold).length;

    return {
      todaySales,
      monthSales,
      cashSales,
      creditSales,
      totalDebts,
      totalCollections,
      totalCashIn,
      lowStockCount,
      invoicesCount: issued.length
    };
  }, [db, getCustomerBalance]);

  // Real chart data computed from issued invoices
  const chartData = useMemo(() => {
    const issued = db.invoices.filter((i) => {
      if (i.status !== 'issued') return false;
      if (chartPeriod === 'today') return isSameDay(i.date);
      if (chartPeriod === 'week') return isWithinDays(i.date, 7);
      return isSameMonth(i.date);
    });

    const cashTotal = issued.reduce((s, i) => s + i.paidAmount, 0);
    const creditTotal = issued.reduce((s, i) => s + i.remainingAmount, 0);
    const maxVal = Math.max(cashTotal, creditTotal, 1);

    // Top products
    const prodMap = new Map<string, { name: string; total: number }>();
    for (const inv of issued) {
      for (const item of inv.items) {
        const cur = prodMap.get(item.productId) || { name: item.productName, total: 0 };
        cur.total += item.lineTotal;
        prodMap.set(item.productId, cur);
      }
    }
    const topProducts = Array.from(prodMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);

    return { cashTotal, creditTotal, maxVal, topProducts };
  }, [db.invoices, chartPeriod]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Hero Summary Card */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
          color: '#ffffff',
          border: 'none',
          padding: 18
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>مبيعات اليوم</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 2 }}>
              {formatMoney(stats.todaySales, currency)}
            </div>
          </div>
          <span
            style={{
              background: 'rgba(255,255,255,0.16)',
              padding: '4px 10px',
              borderRadius: 99,
              fontSize: 11,
              fontWeight: 600
            }}
          >
            {stats.invoicesCount} فاتورة صادرة
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid rgba(255,255,255,0.18)'
          }}
        >
          <div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>مبيعات الشهر</div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{formatMoney(stats.monthSales, currency)}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>النقدية المستلمة</div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{formatMoney(stats.totalCashIn, currency)}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>ديون العملاء</div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{formatMoney(stats.totalDebts, currency)}</div>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {stats.lowStockCount > 0 && (
        <button
          onClick={() => onNavigate('inventory')}
          className="card"
          style={{
            background: 'var(--color-warning-soft)',
            borderColor: 'var(--color-warning)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            textAlign: 'right',
            padding: '10px 14px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={20} color="var(--color-warning)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                تنبيه انخفاض المخزون
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                يوجد {stats.lowStockCount} أصناف وصلت إلى حد التنبيه أو نفدت
              </div>
            </div>
          </div>
          <span className="badge badge-warning">عرض</span>
        </button>
      )}

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">إجراءات سريعة</h3>
        </div>
        <div className="grid-3">
          {[
            { label: 'فاتورة بيع', icon: <FilePlus2 size={20} />, route: 'new-invoice' as ScreenRoute, color: 'var(--color-primary)' },
            { label: 'استلام بضاعة', icon: <Truck size={20} />, route: 'stock-receive' as ScreenRoute, color: 'var(--color-success)' },
            { label: 'تسجيل تحصيل', icon: <Banknote size={20} />, route: 'collections' as ScreenRoute, color: 'var(--color-warning)' },
            { label: 'إضافة عميل', icon: <UserPlus size={20} />, route: 'customers' as ScreenRoute, color: '#7c3aed' },
            { label: 'إضافة صنف', icon: <PackagePlus size={20} />, route: 'products' as ScreenRoute, color: '#0891b2' },
            { label: 'التقارير', icon: <BarChart3 size={20} />, route: 'reports' as ScreenRoute, color: '#db2777' }
          ].map((btn) => (
            <button
              key={btn.label}
              onClick={() => onNavigate(btn.route)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                padding: '12px 6px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-color)'
              }}
            >
              <span style={{ color: btn.color }}>{btn.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-2">
        <button className="card" style={{ textAlign: 'right' }} onClick={() => onNavigate('collections')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>إجمالي التحصيلات</span>
            <Wallet size={16} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{formatMoney(stats.totalCollections, currency)}</div>
        </button>

        <button className="card" style={{ textAlign: 'right' }} onClick={() => onNavigate('sales')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>المبيعات الآجلة</span>
            <CreditCard size={16} color="var(--color-warning)" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{formatMoney(stats.creditSales, currency)}</div>
        </button>

        <button className="card" style={{ textAlign: 'right' }} onClick={() => onNavigate('customers')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>عدد العملاء</span>
            <Users size={16} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{db.customers.length} بقالة</div>
        </button>

        <button className="card" style={{ textAlign: 'right' }} onClick={() => onNavigate('products')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>عدد الأصناف</span>
            <Package size={16} color="#0891b2" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{db.products.length} صنف</div>
        </button>
      </div>

      {/* Interactive Chart Card: Cash vs Credit & Top Products */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <TrendingUp size={17} color="var(--color-primary)" />
            <h3 className="card-title">ملخص المبيعات</h3>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['today', 'week', 'month'] as const).map((p) => (
              <button
                key={p}
                className={`chip ${chartPeriod === p ? 'active' : ''}`}
                style={{ padding: '3px 8px', fontSize: 11 }}
                onClick={() => setChartPeriod(p)}
              >
                {p === 'today' ? 'اليوم' : p === 'week' ? 'الأسبوع' : 'الشهر'}
              </button>
            ))}
          </div>
        </div>

        {/* Bar comparison */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>النقدي المستلم</span>
              <strong>{formatMoney(chartData.cashTotal, currency)}</strong>
            </div>
            <div style={{ height: 10, borderRadius: 99, background: 'var(--bg-surface-alt)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.round((chartData.cashTotal / chartData.maxVal) * 100)}%`,
                  background: 'var(--color-success)',
                  borderRadius: 99,
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>الآجل المتبقي</span>
              <strong>{formatMoney(chartData.creditTotal, currency)}</strong>
            </div>
            <div style={{ height: 10, borderRadius: 99, background: 'var(--bg-surface-alt)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.round((chartData.creditTotal / chartData.maxVal) * 100)}%`,
                  background: 'var(--color-warning)',
                  borderRadius: 99,
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
          </div>
        </div>

        {chartData.topProducts.length > 0 && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>
              أكثر الأصناف مبيعاً
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {chartData.topProducts.map((tp) => (
                <div key={tp.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span>{tp.name}</span>
                  <strong>{formatMoney(tp.total, currency)}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Operations */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">آخر الفواتير</h3>
          <button className="btn btn-sm btn-soft-primary" onClick={() => onNavigate('sales')}>
            عرض الكل
          </button>
        </div>

        {db.invoices.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', padding: 14 }}>
            لا توجد فواتير صادرة بعد. ابدأ بإنشاء أول فاتورة بيع.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {db.invoices.slice(0, 5).map((inv) => (
              <div
                key={inv.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-alt)'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{inv.customerName}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {inv.invoiceNumber} • {formatArabicDate(inv.date)}
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{formatMoney(inv.total, currency)}</div>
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
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

