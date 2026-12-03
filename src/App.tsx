import React, { useEffect, useState } from 'react';
import appLogo from '../1 (2).jpg';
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
  const [navCustomerId, setNavCustomerId] = useState<string | undefined>(undefined);
  const [editDraftId, setEditDraftId] = useState<string | undefined>(undefined);
  const [quickOpen, setQuickOpen] = useState(false);

  const navigate = (nextRoute: ScreenRoute, customerId?: string) => {
    setNavCustomerId(customerId);
    setEditDraftId(undefined);
    setRoute(nextRoute);
  };

  const openEditDraft = (draftId: string) => {
    setNavCustomerId(undefined);
    setEditDraftId(draftId);
    setRoute('new-invoice');
  };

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
        <img
          src={appLogo}
          alt="شعار جوبح"
          style={{
            width: 96,
            height: 96,
            borderRadius: 24,
            objectFit: 'cover',
            marginBottom: 14,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            border: '3px solid rgba(255,255,255,0.3)'
          }}
        />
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
        return <DashboardPage onNavigate={navigate} />;
      case 'sales':
        return <SalesPage onNavigate={navigate} onEditDraft={openEditDraft} />;
      case 'new-invoice':
        return (
          <NewInvoicePage
            onNavigate={navigate}
            initialCustomerId={navCustomerId}
            draftId={editDraftId}
          />
        );
      case 'customers':
        return <CustomersPage onNavigate={navigate} />;
      case 'inventory':
        return <InventoryPage onNavigate={navigate} />;
      case 'products':
        return <ProductsPage />;
      case 'stock-receive':
        return <StockReceivePage />;
      case 'collections':
        return <CollectionsPage initialCustomerId={navCustomerId} />;
      case 'returns':
        return <ReturnsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'more':
        return <MorePage onNavigate={navigate} />;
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
      onNavigate={(r) => navigate(r)}
      onOpenQuickActions={() => setQuickOpen(true)}
    >
      {renderScreen()}
      <QuickActionSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onSelect={(r) => navigate(r)}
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

