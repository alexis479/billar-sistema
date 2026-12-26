import React from 'react';
import {
  BarChart3,
  CalendarDays,
  Database,
  LayoutDashboard,
  LayoutGrid,
  Package,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavPage } from '../types';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems: { id: NavPage; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'mesas', label: 'Mesas', icon: LayoutGrid },
  { id: 'pos', label: 'Punto de Venta', icon: ShoppingCart },
  { id: 'inventario', label: 'Inventario', icon: Package },
  { id: 'reservas', label: 'Reservas', icon: CalendarDays },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'reportes', label: 'Reportes', icon: BarChart3 },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const { currentPage, setCurrentPage, settings, dataSource, tables, products } = useApp();

  const occupiedCount = tables.filter((t) => t.status === 'ocupada').length;
  const lowStockCount = products.filter((p) => p.stock <= p.min_stock).length;

  const handleNav = (id: NavPage) => {
    setCurrentPage(id);
    onClose();
  };

  return (
    <>
      {/* Backdrop móvil */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-surface-700/80 bg-surface-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-surface-700/70 px-5">
          <button
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-3 text-left"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 ring-2 ring-emerald-500/70 shadow-lg shadow-emerald-950/50">
              <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-black text-slate-950">
                8
              </div>
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">
                {settings.business_name}
              </div>
              <div className="text-[11px] font-medium text-emerald-400">Sistema de Billar</div>
            </div>
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-800 hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navegación principal */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                    : 'text-slate-300 hover:bg-surface-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      active ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {item.label}
                </span>

                {item.id === 'mesas' && occupiedCount > 0 && (
                  <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-semibold text-sky-300 tabular-nums">
                    {occupiedCount}
                  </span>
                )}
                {item.id === 'inventario' && lowStockCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums">
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Estado de Base de Datos */}
        <div className="border-t border-surface-700/70 p-4 space-y-2.5">
          <button
            onClick={() => handleNav('ajustes')}
            className="flex w-full items-center gap-2.5 rounded-xl border border-surface-700/80 bg-surface-850 px-3 py-2.5 text-left transition hover:border-surface-600"
          >
            <Database
              className={`h-4 w-4 shrink-0 ${
                dataSource === 'supabase' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-100">
                {dataSource === 'supabase' ? 'Supabase Conectado' : 'Modo Demo Local'}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {dataSource === 'supabase'
                  ? 'Sincronización en vivo'
                  : 'Configura .env para Supabase'}
              </div>
            </div>
            <span
              className={`h-2 w-2 rounded-full ${
                dataSource === 'supabase' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </button>

          <div className="flex items-center gap-2.5 px-1 text-xs text-slate-400">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center font-bold text-white text-[11px]">
              AV
            </div>
            <div className="min-w-0">
              <div className="truncate font-medium text-slate-200">Alejandro Vega</div>
              <div className="text-[10px] text-slate-500">Administrador</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
