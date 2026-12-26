import React, { useState } from 'react';
import { AlertTriangle, Bell, Calendar, Menu, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavPage } from '../types';
import { toIsoDateLocal } from '../lib/format';

interface TopbarProps {
  onOpenSidebar: () => void;
}

const pageTitles: Record<NavPage, string> = {
  dashboard: 'Panel Principal',
  mesas: 'Control de Mesas',
  pos: 'Punto de Venta',
  inventario: 'Inventario y Productos',
  reservas: 'Calendario de Reservas',
  clientes: 'Clientes y Membresías',
  reportes: 'Reportes y Estadísticas',
  ajustes: 'Configuración del Sistema',
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenSidebar }) => {
  const {
    currentPage,
    setCurrentPage,
    globalSearch,
    setGlobalSearch,
    nowMs,
    products,
    reservations,
  } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);

  const lowStock = products.filter((p) => p.stock <= p.min_stock);
  const todayIso = toIsoDateLocal(new Date(nowMs));
  const todayRes = reservations.filter((r) => r.day_date === todayIso && r.status !== 'cancelada');
  const alertCount = lowStock.length + todayRes.length;

  const formattedDate = new Date(nowMs).toLocaleDateString('es-MX', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = new Date(nowMs).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-surface-700/80 bg-surface-900/95 px-4 backdrop-blur lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="rounded-xl p-2 text-slate-300 hover:bg-surface-800 hover:text-white lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-bold text-white sm:text-lg">
          {pageTitles[currentPage]}
        </h1>
      </div>

      {/* Buscador central */}
      <div className="hidden max-w-md flex-1 md:flex">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Buscar mesas, productos, clientes..."
            className="w-full rounded-xl border border-surface-700 bg-surface-850 py-2 pl-9 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {/* Derecha: Fecha, Notificaciones, Perfil */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-surface-700/80 bg-surface-850 px-3 py-1.5 text-xs text-slate-300 sm:flex">
          <Calendar className="h-3.5 w-3.5 text-emerald-400" />
          <span className="capitalize">{formattedDate}</span>
          <span className="text-surface-600">•</span>
          <span className="font-semibold text-white tabular-nums">{formattedTime}</span>
        </div>

        {/* Notificaciones */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative rounded-xl border border-surface-700/80 bg-surface-850 p-2 text-slate-300 transition hover:bg-surface-800 hover:text-white"
            aria-label="Notificaciones"
          >
            <Bell className="h-4 w-4" />
            {alertCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-surface-700 bg-surface-850 shadow-2xl">
                <div className="flex items-center justify-between border-b border-surface-700 px-4 py-3">
                  <span className="text-sm font-semibold text-white">Alertas del día</span>
                  <span className="text-xs text-slate-400">{alertCount} avisos</span>
                </div>
                <div className="max-h-72 divide-y divide-surface-700/60 overflow-y-auto">
                  {lowStock.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setCurrentPage('inventario');
                        setNotifOpen(false);
                      }}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-800"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <div className="text-xs font-semibold text-slate-100">
                          Stock bajo: {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Quedan {p.stock} uds (mínimo {p.min_stock})
                        </div>
                      </div>
                    </button>
                  ))}
                  {todayRes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setCurrentPage('reservas');
                        setNotifOpen(false);
                      }}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-800"
                    >
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                      <div>
                        <div className="text-xs font-semibold text-slate-100">{r.title}</div>
                        <div className="text-[11px] text-slate-400">
                          Hoy • {String(Math.floor(r.start_hour)).padStart(2, '0')}:
                          {String(Math.round((r.start_hour % 1) * 60)).padStart(2, '0')} hrs
                        </div>
                      </div>
                    </button>
                  ))}
                  {alertCount === 0 && (
                    <div className="px-4 py-6 text-center text-xs text-slate-400">
                      Todo en orden por ahora.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
