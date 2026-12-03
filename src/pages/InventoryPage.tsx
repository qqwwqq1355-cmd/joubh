import React, { useState } from 'react';
import { Package, Truck, RotateCcw, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDateTime, formatStockBreakdown } from '../logic/finance';
import { ScreenRoute } from '../components/AppShell';
import { ar } from '../i18n/ar';

interface InventoryPageProps {
  onNavigate: (route: ScreenRoute) => void;
}

export const InventoryPage: React.FC<InventoryPageProps> = ({ onNavigate }) => {
  const { db } = useAppStore();
  const [tab, setTab] = useState<'stock' | 'movements'>('stock');

  const totalProducts = db.products.length;
  const availableCount = db.products.filter((p) => p.currentStockBaseUnits > p.lowStockThreshold).length;
  const lowCount = db.products.filter(
    (p) => p.currentStockBaseUnits > 0 && p.currentStockBaseUnits <= p.lowStockThreshold
  ).length;
  const outCount = db.products.filter((p) => p.currentStockBaseUnits <= 0).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>إدارة المخزون</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-sm btn-primary" onClick={() => onNavigate('stock-receive')}>
            <Truck size={14} />
            استلام
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('returns')}>
            <RotateCcw size={14} />
            مرتجع/تالف
          </button>
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid-2">
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>إجمالي الأصناف</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{totalProducts}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--color-success)' }}>متوفر</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-success)' }}>{availableCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--color-warning)' }}>منخفض المخزون</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-warning)' }}>{lowCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--color-danger)' }}>نفد (صفر)</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-danger)' }}>{outCount}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="chips-row">
        <button className={`chip ${tab === 'stock' ? 'active' : ''}`} onClick={() => setTab('stock')}>
          الكميات الحالية
        </button>
        <button className={`chip ${tab === 'movements' ? 'active' : ''}`} onClick={() => setTab('movements')}>
          سجل حركات المخزون ({db.inventoryMovements.length})
        </button>
      </div>

      {tab === 'stock' ? (
        db.products.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">
              <Package size={24} />
            </div>
            <div style={{ fontWeight: 700 }}>المخزون فارغ</div>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('products')}>
              إدارة الأصناف
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {db.products.map((p) => {
              const isOut = p.currentStockBaseUnits <= 0;
              const isLow = p.currentStockBaseUnits <= p.lowStockThreshold;
              return (
                <div key={p.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      حد التنبيه: {p.lowStockThreshold} {p.baseUnitName}
                    </div>
                  </div>
                  <span className={`badge ${isOut ? 'badge-danger' : isLow ? 'badge-warning' : 'badge-success'}`}>
                    {formatStockBreakdown(p)}
                  </span>
                </div>
              );
            })}
          </div>
        )
      ) : db.inventoryMovements.length === 0 ? (
        <div className="card empty-state">
          <div>لا توجد حركات مخزون مسجلة بعد.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...db.inventoryMovements].reverse().slice(0, 50).map((m) => {
            const isIn = m.quantityDeltaBaseUnits >= 0;
            return (
              <div key={m.id} className="card" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {isIn ? (
                      <ArrowDownLeft size={16} color="var(--color-success)" />
                    ) : (
                      <ArrowUpRight size={16} color="var(--color-danger)" />
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{m.productName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {ar.movementType[m.type]} • {m.referenceNumber} • {formatArabicDateTime(m.date)}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 700, color: isIn ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {isIn ? '+' : ''}
                      {m.quantityDeltaBaseUnits}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>الرصيد: {m.balanceAfterBaseUnits}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

