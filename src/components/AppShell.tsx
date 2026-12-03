import React from 'react';
import {
  Home,
  Receipt,
  Plus,
  Users,
  Package,
  Bell,
  Wifi,
  WifiOff,
  RefreshCw,
  Menu
} from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ar } from '../i18n/ar';

export type ScreenRoute =
  | 'dashboard'
  | 'sales'
  | 'new-invoice'
  | 'customers'
  | 'inventory'
  | 'products'
  | 'stock-receive'
  | 'collections'
  | 'returns'
  | 'reports'
  | 'more'
  | 'factories'
  | 'profile'
  | 'settings'
  | 'notifications';

interface AppShellProps {
  route: ScreenRoute;
  onNavigate: (route: ScreenRoute) => void;
  onOpenQuickActions: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  route,
  onNavigate,
  onOpenQuickActions,
  children
}) => {
  const { db, isOnline, syncPendingOutbox, toast } = useAppStore();
  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const pendingSync = db.syncOutbox.filter((s) => s.status === 'pending').length;

  const todayStr = new Intl.DateTimeFormat('ar-YE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());

  return (
    <div className="app-shell">
      {toast && (
        <div
          className="toast-banner"
          style={{
            background:
              toast.type === 'danger'
                ? 'var(--color-danger)'
                : toast.type === 'info'
                ? 'var(--color-primary)'
                : 'var(--color-success)'
          }}
        >
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => onNavigate('profile')}
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              border: '1px solid var(--border-color)'
            }}
            title="الملف الشخصي"
          >
            {db.distributor?.avatarDataUrl ? (
              <img
                src={db.distributor.avatarDataUrl}
                alt="الموزع"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              (db.distributor?.fullName || 'م').slice(0, 1)
            )}
          </button>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>
              أهلاً، {db.distributor?.fullName || 'الموزع'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{todayStr}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={syncPendingOutbox}
            className="badge badge-neutral"
            style={{ padding: '5px 8px', cursor: 'pointer' }}
            title={isOnline ? 'متصل - اضغط للمزامنة' : 'وضع عدم الاتصال'}
          >
            {isOnline ? (
              <Wifi size={13} color="var(--color-success)" />
            ) : (
              <WifiOff size={13} color="var(--color-danger)" />
            )}
            {pendingSync > 0 ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <RefreshCw size={11} />
                {pendingSync}
              </span>
            ) : (
              <span>{isOnline ? ar.status.online : ar.status.offline}</span>
            )}
          </button>

          <button
            onClick={() => onNavigate('notifications')}
            style={{
              position: 'relative',
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--bg-surface-alt)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-color)'
            }}
            title="الإشعارات"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  left: -2,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 99,
                  background: 'var(--color-danger)',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px'
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigate('more')}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: route === 'more' ? 'var(--color-primary-soft)' : 'var(--bg-surface-alt)',
              color: route === 'more' ? 'var(--color-primary)' : 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-color)'
            }}
            title="المزيد"
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-content">{children}</main>

      {/* Bottom Navigation (5 items with central FAB) */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${route === 'dashboard' ? 'active' : ''}`}
          onClick={() => onNavigate('dashboard')}
        >
          <Home size={20} />
          <span>{ar.nav.dashboard}</span>
        </button>

        <button
          className={`nav-item ${route === 'sales' || route === 'new-invoice' ? 'active' : ''}`}
          onClick={() => onNavigate('sales')}
        >
          <Receipt size={20} />
          <span>{ar.nav.sales}</span>
        </button>

        <div className="nav-fab-wrap">
          <button
            className="nav-fab"
            onClick={onOpenQuickActions}
            aria-label="إضافة عملية جديدة"
          >
            <Plus size={26} />
          </button>
        </div>

        <button
          className={`nav-item ${route === 'customers' ? 'active' : ''}`}
          onClick={() => onNavigate('customers')}
        >
          <Users size={20} />
          <span>{ar.nav.customers}</span>
        </button>

        <button
          className={`nav-item ${route === 'inventory' || route === 'products' ? 'active' : ''}`}
          onClick={() => onNavigate('inventory')}
        >
          <Package size={20} />
          <span>{ar.nav.inventory}</span>
        </button>
      </nav>
    </div>
  );
};

