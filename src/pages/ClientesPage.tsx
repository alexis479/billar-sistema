import React, { useMemo, useState } from 'react';
import { Award, Edit3, Gift, Mail, Phone, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Customer, CustomerTier } from '../types';
import { formatCurrency, formatShortDate, generateId, getInitials } from '../lib/format';

const tierStyles: Record<CustomerTier, string> = {
  Oro: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Plata: 'bg-slate-400/20 text-slate-200 border-slate-400/40',
  Bronce: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Regular: 'bg-surface-700 text-slate-300 border-surface-600',
};

const avatarPalette = ['#eab308', '#0ea5e9', '#10b981', '#f97316', '#8b5cf6', '#ec4899'];

const emptyCustomer: Customer = {
  id: '',
  name: '',
  phone: '',
  email: '',
  tier: 'Regular',
  points: 0,
  visits: 0,
  total_spent: 0,
  last_visit: new Date().toISOString(),
  notes: '',
  avatar_color: '#0ea5e9',
};

export const ClientesPage: React.FC = () => {
  const { customers, sales, settings, saveCustomer, deleteCustomer, redeemPoints } = useApp();
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'Todos' | CustomerTier>('Todos');
  const [selectedId, setSelectedId] = useState<string | null>(customers[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Customer>(emptyCustomer);
  const [redeemInput, setRedeemInput] = useState('100');

  const sym = settings.currency_symbol;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tierFilter !== 'Todos' && c.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [customers, search, tierFilter]);

  const selected =
    customers.find((c) => c.id === selectedId) || filtered[0] || null;

  const customerSales = selected
    ? sales.filter(
        (s) => s.customer_id === selected.id || s.customer_name === selected.name,
      )
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = form.id || generateId();
    await saveCustomer({
      ...form,
      id,
      avatar_color:
        form.avatar_color || avatarPalette[Math.floor(Math.random() * avatarPalette.length)],
    });
    setSelectedId(id);
    setModalOpen(false);
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Lista de clientes */}
      <div className="space-y-4 xl:col-span-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="rounded-xl border border-surface-700 bg-surface-850 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
              />
            </div>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as 'Todos' | CustomerTier)}
              className="rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
            >
              <option value="Todos">Nivel: Todos</option>
              <option value="Oro">Oro</option>
              <option value="Plata">Plata</option>
              <option value="Bronce">Bronce</option>
              <option value="Regular">Regular</option>
            </select>
          </div>
          <button
            onClick={() => {
              setForm({
                ...emptyCustomer,
                avatar_color: avatarPalette[customers.length % avatarPalette.length],
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Agregar Cliente
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-surface-700/80 bg-surface-850">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-surface-700 bg-surface-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Nivel</th>
                  <th className="px-4 py-3.5 text-center">Visitas</th>
                  <th className="px-4 py-3.5 text-center">Puntos</th>
                  <th className="px-4 py-3.5 text-right">Gasto Total</th>
                  <th className="px-4 py-3.5 text-right">Última Visita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-700/50">
                {filtered.map((c) => {
                  const isSel = selected?.id === c.id;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`cursor-pointer transition ${
                        isSel ? 'bg-emerald-500/10' : 'hover:bg-surface-800/60'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                            style={{ backgroundColor: c.avatar_color || '#0ea5e9' }}
                          >
                            {getInitials(c.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-white">{c.name}</div>
                            <div className="truncate text-[11px] text-slate-400">
                              {c.phone || 'Sin teléfono'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tierStyles[c.tier]}`}
                        >
                          <Award className="h-3 w-3" />
                          {c.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-slate-200 tabular-nums">
                        {c.visits}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-emerald-400 tabular-nums">
                        {c.points}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-white tabular-nums">
                        {formatCurrency(c.total_spent, sym)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">
                        {formatShortDate(c.last_visit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Panel lateral de detalle (estilo frames 00:05–00:06) */}
      <div className="xl:col-span-4">
        {selected ? (
          <div className="sticky top-20 space-y-4 rounded-2xl border border-surface-700/80 bg-surface-850 p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-black text-slate-950"
                  style={{ backgroundColor: selected.avatar_color || '#0ea5e9' }}
                >
                  {getInitials(selected.name)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{selected.name}</h3>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${tierStyles[selected.tier]}`}
                  >
                    <Award className="h-3 w-3" />
                    Miembro {selected.tier}
                  </span>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    setForm({ ...selected });
                    setModalOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-700 hover:text-white"
                  title="Editar"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  onClick={async () => {
                    await deleteCustomer(selected.id);
                    setSelectedId(null);
                  }}
                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                  title="Eliminar"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-slate-500" />
                {selected.phone || 'Sin teléfono'}
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                {selected.email || 'Sin correo'}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-surface-700 bg-surface-900 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">Puntos</div>
                <div className="mt-0.5 text-sm font-black text-emerald-400 tabular-nums">
                  {selected.points}
                </div>
              </div>
              <div className="rounded-xl border border-surface-700 bg-surface-900 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">Visitas</div>
                <div className="mt-0.5 text-sm font-black text-white tabular-nums">
                  {selected.visits}
                </div>
              </div>
              <div className="rounded-xl border border-surface-700 bg-surface-900 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">Total</div>
                <div className="mt-0.5 text-xs font-black text-sky-400 tabular-nums">
                  {formatCurrency(selected.total_spent, sym)}
                </div>
              </div>
            </div>

            {/* Canje de puntos */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Gift className="h-3.5 w-3.5" />
                Canjear puntos de lealtad
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={10}
                  max={selected.points}
                  value={redeemInput}
                  onChange={(e) => setRedeemInput(e.target.value)}
                  className="w-24 rounded-lg border border-surface-600 bg-surface-900 px-2.5 py-1.5 text-xs text-white outline-none tabular-nums"
                />
                <button
                  onClick={() => void redeemPoints(selected.id, Number(redeemInput))}
                  disabled={selected.points <= 0 || Number(redeemInput) > selected.points}
                  className="flex-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
                >
                  Canjear
                </button>
              </div>
            </div>

            {selected.notes && (
              <div className="rounded-xl border border-surface-700 bg-surface-900/60 p-3 text-xs text-slate-300">
                <div className="mb-1 text-[10px] font-semibold uppercase text-slate-500">Notas</div>
                {selected.notes}
              </div>
            )}

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-300">Historial reciente</div>
              <div className="max-h-48 space-y-2 overflow-y-auto">
                {customerSales.length === 0 ? (
                  <div className="text-xs text-slate-500">Sin compras registradas aún.</div>
                ) : (
                  customerSales.slice(0, 6).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-surface-700/70 bg-surface-900 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{s.ticket_number}</div>
                        <div className="text-[10px] text-slate-400">
                          {formatShortDate(s.created_at)}
                        </div>
                      </div>
                      <div className="font-bold text-emerald-400 tabular-nums">
                        {formatCurrency(s.total, sym)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-surface-700 p-10 text-center text-xs text-slate-500">
            Selecciona un cliente para ver su perfil y membresía.
          </div>
        )}
      </div>

      {/* Modal crear/editar cliente */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-surface-700 px-5 py-4">
              <h3 className="text-base font-bold text-white">
                {form.id ? 'Editar Cliente' : 'Nuevo Cliente'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-surface-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Nombre completo
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Teléfono
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Nivel
                  </label>
                  <select
                    value={form.tier}
                    onChange={(e) => setForm({ ...form, tier: e.target.value as CustomerTier })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    <option value="Regular">Regular</option>
                    <option value="Bronce">Bronce</option>
                    <option value="Plata">Plata</option>
                    <option value="Oro">Oro</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Correo</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Notas</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-surface-600 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-surface-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
