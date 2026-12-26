import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { ToastContainer } from './components/ToastContainer';
import { ReceiptModal } from './components/ReceiptModal';
import { DashboardPage } from './pages/DashboardPage';
import { MesasPage } from './pages/MesasPage';
import { PosPage } from './pages/PosPage';
import { InventarioPage } from './pages/InventarioPage';
import { ReservasPage } from './pages/ReservasPage';
import { ClientesPage } from './pages/ClientesPage';
import { ReportesPage } from './pages/ReportesPage';
import { AjustesPage } from './pages/AjustesPage';

const AppShell: React.FC = () => {
  const { currentPage, loading } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderPage = () => {
    if (loading) {
      return (
        <div className="flex h-[70vh] flex-col items-center justify-center gap-3 text-slate-400">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-surface-700 border-t-emerald-500" />
          <span className="text-sm font-medium">Cargando Billiards Pro Admin...</span>
        </div>
      );
    }

    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'mesas':
        return <MesasPage />;
      case 'pos':
        return <PosPage />;
      case 'inventario':
        return <InventarioPage />;
      case 'reservas':
        return <ReservasPage />;
      case 'clientes':
        return <ClientesPage />;
      case 'reportes':
        return <ReportesPage />;
      case 'ajustes':
        return <AjustesPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-surface-950 text-slate-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-6">{renderPage()}</main>
      </div>
      <ReceiptModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
