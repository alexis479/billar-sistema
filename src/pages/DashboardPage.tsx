import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  DollarSign,
  LayoutGrid,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateTableCost, formatCurrency, toIsoDateLocal } from '../lib/format';
import { MesasPage } from './MesasPage';

export const DashboardPage: React.FC = () => {
  const { tables, sales, products, reservations, activeOrders, settings, nowMs, setCurrentPage } =
    useApp();

  const sym = settings.currency_symbol;
  const occupiedTables = tables.filter((t) => t.status === 'ocupada');
  const availableTables = tables.filter((t) => t.status === 'disponible');
  const lowStockCount = products.filter((p) => p.stock <= p.min_stock).length;

  const todayIso = toIsoDateLocal(new Date(nowMs));
  const todaySalesTotal = sales
    .filter((s) => toIsoDateLocal(new Date(s.created_at)) === todayIso)
    .reduce((sum, s) => sum + s.total, 0);

  const liveActiveAmount =
    occupiedTables.reduce(
      (sum, t) => sum + calculateTableCost(t.session_started_at, t.hourly_rate, nowMs),
      0,
    ) + activeOrders.reduce((sum, o) => sum + o.quantity * o.unit_price, 0);

  const upcomingRes = reservations.filter(
    (r) => r.day_date >= todayIso && r.status !== 'cancelada' && r.status !== 'completada',
  ).length;

  return (
    <div className="space-y-6">
      {/* KPIs principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Ventas de Hoy</span>
            <span className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {formatCurrency(todaySalesTotal, sym)}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            En mesas activas: {formatCurrency(liveActiveAmount, sym)}
          </div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Ocupación Actual</span>
            <span className="rounded-lg bg-sky-500/15 p-2 text-sky-400">
              <LayoutGrid className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {occupiedTables.length} / {tables.length}
          </div>
          <div className="mt-1 text-[11px] text-sky-300">
            {availableTables.length} mesas disponibles ahora
          </div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Reservas Activas</span>
            <span className="rounded-lg bg-amber-500/15 p-2 text-amber-400">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">{upcomingRes}</div>
          <button
            onClick={() => setCurrentPage('reservas')}
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:underline"
          >
            Ver calendario <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Alertas de Stock</span>
            <span className="rounded-lg bg-rose-500/15 p-2 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {lowStockCount}
          </div>
          <button
            onClick={() => setCurrentPage('inventario')}
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 hover:underline"
          >
            Revisar inventario <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Estado en Vivo de Mesas</h2>
          <p className="text-xs text-slate-400">
            Haz clic en cualquier mesa para iniciar tiempo, cargar consumo o cobrar.
          </p>
        </div>
        <button
          onClick={() => setCurrentPage('pos')}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          <ShoppingCart className="h-4 w-4" />
          Abrir Punto de Venta
        </button>
      </div>

      {/* Grid de Mesas (mismo diseño protagonista del video) */}
      <MesasPage compactHeader />
    </div>
  );
};
