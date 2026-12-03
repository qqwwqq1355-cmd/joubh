import React, { useEffect, useState } from 'react';
import { AppProvider, useAppStore } from './store/AppStore';
import { AppShell, ScreenRoute } from './components/AppShell';
import { QuickActionSheet } from './components/QuickActionSheet';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProductsPage } from './pages/ProductsPage';
import { StockReceivePage } from './pages/StockReceivePage';
import { InventoryPage } from './pages/InventoryPage';
import { CustomersPage } from './pages/CustomersPage';
import { SalesPage } from './pages/SalesPage';
import { NewInvoicePage } from './pages/NewInvoicePage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { ReportsPage } from './pages/ReportsPage';
import {
  FactoriesPage,
  MorePage,
  NotificationsPage,
  ProfilePage,
  SettingsPage
} from './pages/MoreAndSettingsPages';

const MainRouter: React.FC = () => {
  const { db } = useAppStore();
  const [splash, setSplash] = useState(true);
  const [route, setRoute] = useState<ScreenRoute>('dashboard');
  const [quickOpen, setQuickOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplash(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (splash) {
    return (
      <div
        className="app-shell"
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
          color: '#ffffff'
        }}
      >
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: 22,
            background: 'rgba(255,255,255,0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 700,
            marginBottom: 14
          }}
        >
          ج
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>جوبح</h1>
        <p style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>إدارة الموزعين والمبيعات والمخزون</p>
      </div>
    );
  }

  if (!db.settings.onboardingCompleted || !db.distributor) {
    return <OnboardingPage />;
  }

  const renderScreen = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage onNavigate={setRoute} />;
      case 'sales':
        return <SalesPage onNavigate={setRoute} />;
      case 'new-invoice':
        return <NewInvoicePage onNavigate={setRoute} />;
      case 'customers':
        return <CustomersPage onNavigate={setRoute} />;
      case 'inventory':
        return <InventoryPage onNavigate={setRoute} />;
      case 'products':
        return <ProductsPage />;
      case 'stock-receive':
        return <StockReceivePage />;
      case 'collections':
        return <CollectionsPage />;
      case 'returns':
        return <ReturnsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'more':
        return <MorePage onNavigate={setRoute} />;
      case 'factories':
        return <FactoriesPage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      case 'notifications':
        return <NotificationsPage />;
      default:
        return <DashboardPage onNavigate={setRoute} />;
    }
  };

  return (
    <AppShell
      route={route}
      onNavigate={setRoute}
      onOpenQuickActions={() => setQuickOpen(true)}
    >
      {renderScreen()}
      <QuickActionSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onSelect={(r) => setRoute(r)}
      />
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
};

export default App;

