import React from 'react';
import { FilePlus2, Truck, Banknote, UserPlus, PackagePlus, X } from 'lucide-react';
import { ScreenRoute } from './AppShell';
import { ar } from '../i18n/ar';

interface QuickActionSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (route: ScreenRoute) => void;
}

export const QuickActionSheet: React.FC<QuickActionSheetProps> = ({ open, onClose, onSelect }) => {
  if (!open) return null;

  const actions: Array<{
    label: string;
    desc: string;
    icon: React.ReactNode;
    color: string;
    bg: string;
    route: ScreenRoute;
  }> = [
    {
      label: ar.quickActions.newInvoice,
      desc: 'إصدار فاتورة نقدية أو آجلة أو جزئية',
      icon: <FilePlus2 size={20} />,
      color: 'var(--color-primary)',
      bg: 'var(--color-primary-soft)',
      route: 'new-invoice'
    },
    {
      label: ar.quickActions.stockReceive,
      desc: 'تسجيل سند استلام كراتين أو أكياس',
      icon: <Truck size={20} />,
      color: 'var(--color-success)',
      bg: 'var(--color-success-soft)',
      route: 'stock-receive'
    },
    {
      label: ar.quickActions.newCollection,
      desc: 'قبض دفعة من عميل وإصدار سند قبض',
      icon: <Banknote size={20} />,
      color: 'var(--color-warning)',
      bg: 'var(--color-warning-soft)',
      route: 'collections'
    },
    {
      label: ar.quickActions.addCustomer,
      desc: 'تسجيل بقالة أو نقطة بيع جديدة',
      icon: <UserPlus size={20} />,
      color: '#7c3aed',
      bg: 'rgba(124, 58, 237, 0.12)',
      route: 'customers'
    },
    {
      label: ar.quickActions.addProduct,
      desc: 'تعريف صنف جديد ووحداته وأسعاره',
      icon: <PackagePlus size={20} />,
      color: '#0891b2',
      bg: 'rgba(8, 145, 178, 0.12)',
      route: 'products'
    }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3 className="card-title">{ar.quickActions.title}</h3>
          <button onClick={onClose} style={{ padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {actions.map((item) => (
            <button
              key={item.route}
              onClick={() => {
                onClose();
                onSelect(item.route);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-color)',
                textAlign: 'right'
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 'var(--radius-md)',
                  background: item.bg,
                  color: item.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {item.icon}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

