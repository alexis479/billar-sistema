import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, DollarSign, Download, Receipt, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportToCsv, formatCurrency, formatDateTime } from '../lib/format';

const PIE_COLORS = ['#10b981', '#0ea5e9', '#eab308', '#8b5cf6', '#f97316'];

export const ReportesPage: React.FC = () => {
  const { sales, customers, settings } = useApp();
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('all');
  const sym = settings.currency_symbol;

  const filteredSales = useMemo(() => {
    if (period === 'all') return sales;
    const days = period === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 86400 * 1000;
    return sales.filter((s) => new Date(s.created_at).getTime() >= cutoff);
  }, [sales, period]);

  const totalRevenue = filteredSales.reduce((s, x) => s + x.total, 0);
  const avgTicket = filteredSales.length ? totalRevenue / filteredSales.length : 0;

  const topTablesText = useMemo(() => {
    const counts = new Map<number, number>();
    filteredSales.forEach((s) => {
      if (s.table_number) counts.set(s.table_number, (counts.get(s.table_number) || 0) + 1);
    });
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
    return sorted.length ? sorted.map(([n]) => `Mesa ${n}`).join(' y ') : '—';
  }, [filteredSales]);

  // Ingresos por día / mes
  const revenueSeries = useMemo(() => {
    const byDate = new Map<string, number>();
    [...filteredSales].reverse().forEach((s) => {
      const label = new Date(s.created_at).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
      });
      byDate.set(label, Number(((byDate.get(label) || 0) + s.total).toFixed(2)));
    });
    return [...byDate.entries()].map(([name, ingresos]) => ({ name, ingresos }));
  }, [filteredSales]);

  // Ventas por categoría (Mesa + categorías de producto)
  const categorySeries = useMemo(() => {
    const map = new Map<string, number>();
    filteredSales.forEach((s) => {
      if (s.table_amount > 0) {
        map.set('Renta Mesas', (map.get('Renta Mesas') || 0) + s.table_amount);
      }
      if (s.items && s.items.length > 0) {
        s.items.forEach((it) => {
          map.set(it.category, (map.get(it.category) || 0) + it.subtotal);
        });
      } else if (s.items_amount > 0) {
        map.set('Consumo', (map.get('Consumo') || 0) + s.items_amount);
      }
    });
    return [...map.entries()].map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
    }));
  }, [filteredSales]);

  // Serie de tickets por día
  const ticketTrend = useMemo(() => {
    const byDate = new Map<string, { tickets: number; monto: number }>();
    [...filteredSales].reverse().forEach((s) => {
      const label = new Date(s.created_at).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
      });
      const prev = byDate.get(label) || { tickets: 0, monto: 0 };
      byDate.set(label, { tickets: prev.tickets + 1, monto: prev.monto + s.total });
    });
    return [...byDate.entries()].map(([name, v]) => ({
      name,
      tickets: v.tickets,
      monto: Number(v.monto.toFixed(2)),
    }));
  }, [filteredSales]);

  const handleExport = () => {
    exportToCsv(
      'reporte-ventas-billar.csv',
      ['Ticket', 'Fecha', 'Cliente', 'Mesa', 'Tipo', 'Método Pago', 'Subtotal', 'Total'],
      filteredSales.map((s) => [
        s.ticket_number,
        formatDateTime(s.created_at),
        s.customer_name,
        s.table_number ? `Mesa ${s.table_number}` : 'Barra',
        s.sale_type,
        s.payment_method,
        s.subtotal,
        s.total,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(
            [
              { id: '7d', label: 'Últimos 7 días' },
              { id: '30d', label: 'Últimos 30 días' },
              { id: 'all', label: 'Todo el historial' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              onClick={() => setPeriod(btn.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                period === btn.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-surface-700 bg-surface-850 text-slate-300 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl border border-surface-700 bg-surface-850 px-4 py-2 text-xs font-semibold text-white hover:bg-surface-800"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Ingresos Totales</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {formatCurrency(totalRevenue, sym)}
          </div>
          <div className="mt-1 text-[11px] text-emerald-400">
            {filteredSales.length} tickets registrados
          </div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Ticket Promedio</span>
            <Receipt className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {formatCurrency(avgTicket, sym)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Por venta cerrada</div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Mesas Más Usadas</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">{topTablesText}</div>
          <div className="mt-1 text-[11px] text-amber-300">Mayor frecuencia en periodo</div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Clientes Registrados</span>
            <Users className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
            {customers.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {customers.filter((c) => c.tier === 'Oro').length} miembros Oro
          </div>
        </div>
      </div>

      {/* Gráficas principales (estilo frame 00:07) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-5 lg:col-span-7">
          <h3 className="mb-4 text-sm font-bold text-white">Ingresos por Fecha</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27364a" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f1620',
                    border: '1px solid #27364a',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                  formatter={(v: number) => [formatCurrency(v, sym), 'Ingresos']}
                />
                <Bar dataKey="ingresos" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-5 lg:col-span-5">
          <h3 className="mb-4 text-sm font-bold text-white">Ventas por Categoría</h3>
          <div className="flex h-64 flex-col items-center justify-center sm:flex-row">
            <div className="h-52 w-full sm:w-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySeries}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {categorySeries.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f1620',
                      border: '1px solid #27364a',
                      borderRadius: '12px',
                      color: '#fff',
                    }}
                    formatter={(v: number) => formatCurrency(v, sym)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              {categorySeries.map((c, idx) => (
                <div key={c.name} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="text-slate-300">{c.name}</span>
                  <span className="font-bold text-white tabular-nums">
                    {formatCurrency(c.value, sym)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tendencia + Últimas ventas */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-5 lg:col-span-5">
          <h3 className="mb-4 text-sm font-bold text-white">Tickets por Fecha</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ticketTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27364a" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f1620',
                    border: '1px solid #27364a',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="tickets"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-surface-700/80 bg-surface-850 lg:col-span-7">
          <div className="border-b border-surface-700 px-5 py-4">
            <h3 className="text-sm font-bold text-white">Últimas Ventas</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-surface-900/60 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Ticket</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Origen</th>
                  <th className="px-4 py-2.5">Pago</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-700/50">
                {filteredSales.slice(0, 8).map((s) => (
                  <tr key={s.id} className="hover:bg-surface-800/50">
                    <td className="px-4 py-2.5 font-mono font-bold text-white">
                      {s.ticket_number}
                    </td>
                    <td className="px-4 py-2.5 text-slate-200">{s.customer_name}</td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {s.table_number ? `Mesa ${s.table_number}` : 'Barra POS'}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-slate-300">{s.payment_method}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-400 tabular-nums">
                      {formatCurrency(s.total, sym)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
