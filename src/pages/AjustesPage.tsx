import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppSettings, BilliardTable, StaffRole, TableType } from '../types';
import { formatCurrency, generateId } from '../lib/format';
import { getSupabaseUrlMasked, isSupabaseConfigured } from '../lib/supabase';
import { testSupabaseConnection } from '../services/dataService';

type TabId = 'general' | 'mesas' | 'impresion' | 'usuarios' | 'supabase';

export const AjustesPage: React.FC = () => {
  const {
    settings,
    tables,
    staff,
    dataSource,
    saveSettings,
    saveTable,
    deleteTable,
    saveStaffUser,
    deleteStaffUser,
    resetDemoData,
    refreshData,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<TabId>('general');
  const [form, setForm] = useState<AppSettings>(settings);
  const [testingDb, setTestingDb] = useState(false);
  const [dbResult, setDbResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Nuevo staff
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('Cajero');

  const sym = form.currency_symbol;

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings(form);
  };

  const handleAddTable = async () => {
    const nextNum = tables.length ? Math.max(...tables.map((t) => t.number)) + 1 : 1;
    const newTable: BilliardTable = {
      id: generateId(),
      number: nextNum,
      name: `Mesa ${nextNum}`,
      table_type: 'Pool',
      status: 'disponible',
      rate_tier: 'base',
      hourly_rate: form.rate_base,
      session_started_at: null,
      session_customer_id: null,
      session_customer_name: null,
      session_notes: null,
      reserved_for: null,
      reserved_at: null,
    };
    await saveTable(newTable);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim()) return;
    await saveStaffUser({
      id: generateId(),
      name: newStaffName.trim(),
      email: newStaffEmail.trim(),
      role: newStaffRole,
      active: true,
      last_login: null,
    });
    setNewStaffName('');
    setNewStaffEmail('');
  };

  const handleTestDb = async () => {
    setTestingDb(true);
    const res = await testSupabaseConnection();
    setDbResult(res);
    setTestingDb(false);
    addToast(res.ok ? 'success' : 'warning', res.ok ? 'Supabase OK' : 'Estado de conexión', res.message);
  };

  const tabs: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'general', label: 'General', icon: Save },
    { id: 'mesas', label: 'Mesas y Tarifas', icon: CheckCircle2 },
    { id: 'impresion', label: 'Impresión y Tickets', icon: Printer },
    { id: 'usuarios', label: 'Usuarios y Permisos', icon: Users },
    { id: 'supabase', label: 'Supabase / Seguridad', icon: Shield },
  ];

  return (
    <div className="space-y-5">
      {/* Tabs (estilo frames 00:08–00:09) */}
      <div className="flex flex-wrap gap-2 border-b border-surface-700 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-surface-850 text-slate-300 hover:bg-surface-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab General */}
      {tab === 'general' && (
        <form onSubmit={handleSaveGeneral} className="space-y-5">
          <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Nombre del Negocio
                </label>
                <input
                  value={form.business_name}
                  onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Moneda
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => {
                    const map: Record<string, string> = {
                      MXN: '$',
                      USD: '$',
                      EUR: '€',
                      COP: '$',
                      PEN: 'S/',
                      DOP: 'RD$',
                    };
                    setForm({
                      ...form,
                      currency: e.target.value,
                      currency_symbol: map[e.target.value] || '$',
                    });
                  }}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                >
                  <option value="MXN">MXN ($)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="DOP">DOP (RD$)</option>
                  <option value="COP">COP ($)</option>
                  <option value="PEN">PEN (S/)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Puntos por cada {sym}100 gastados
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.points_per_100}
                  onChange={(e) => setForm({ ...form, points_per_100: Number(e.target.value) })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3.5 py-2.5 text-sm text-white outline-none tabular-nums focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-surface-700 bg-surface-900/70 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Modo Oscuro</div>
                <div className="text-xs text-slate-400">
                  Interfaz optimizada para operación en salón de billar
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, dark_mode: !form.dark_mode })}
                className={`relative h-6 w-11 rounded-full transition ${
                  form.dark_mode ? 'bg-emerald-500' : 'bg-surface-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    form.dark_mode ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Tarjetas de tarifas (estilo frame 00:08) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-sky-500/40 bg-sky-950/30 p-4">
              <div className="text-xs font-semibold text-sky-300">Tarifa Base / hora</div>
              <input
                type="number"
                min={1}
                value={form.rate_base}
                onChange={(e) => setForm({ ...form, rate_base: Number(e.target.value) })}
                className="mt-2 w-full rounded-xl border border-sky-500/40 bg-surface-900 px-3 py-2 text-2xl font-black text-white outline-none tabular-nums"
              />
              <div className="mt-1 text-[11px] text-slate-400">Mesas estándar entre semana</div>
            </div>
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4">
              <div className="text-xs font-semibold text-emerald-300">Tarifa Fin de Semana / hora</div>
              <input
                type="number"
                min={1}
                value={form.rate_weekend}
                onChange={(e) => setForm({ ...form, rate_weekend: Number(e.target.value) })}
                className="mt-2 w-full rounded-xl border border-emerald-500/40 bg-surface-900 px-3 py-2 text-2xl font-black text-white outline-none tabular-nums"
              />
              <div className="mt-1 text-[11px] text-slate-400">Viernes a domingo / Carambola</div>
            </div>
            <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4">
              <div className="text-xs font-semibold text-amber-300">Tarifa VIP / hora</div>
              <input
                type="number"
                min={1}
                value={form.rate_vip}
                onChange={(e) => setForm({ ...form, rate_vip: Number(e.target.value) })}
                className="mt-2 w-full rounded-xl border border-amber-500/40 bg-surface-900 px-3 py-2 text-2xl font-black text-white outline-none tabular-nums"
              />
              <div className="mt-1 text-[11px] text-slate-400">Salón VIP y mesas Snooker</div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Save className="h-4 w-4" />
              Guardar Cambios
            </button>
          </div>
        </form>
      )}

      {/* Tab Mesas y Tarifas */}
      {tab === 'mesas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Administra el número de mesas, tipo y tarifa por hora.
            </p>
            <button
              onClick={() => void handleAddTable()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Agregar Mesa
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-surface-700/80 bg-surface-850">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-surface-700 bg-surface-900/70 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Tarifa/hora</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-700/50">
                  {tables.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-800/50">
                      <td className="px-4 py-2.5 font-bold text-white tabular-nums">{t.number}</td>
                      <td className="px-4 py-2.5 text-slate-200">{t.name}</td>
                      <td className="px-4 py-2.5">
                        <select
                          value={t.table_type}
                          onChange={(e) =>
                            void saveTable({ ...t, table_type: e.target.value as TableType })
                          }
                          className="rounded-lg border border-surface-700 bg-surface-900 px-2 py-1 text-xs text-white"
                        >
                          <option value="Pool">Pool</option>
                          <option value="Carambola">Carambola</option>
                          <option value="Snooker">Snooker</option>
                          <option value="VIP">VIP</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={1}
                          value={t.hourly_rate}
                          onChange={(e) =>
                            void saveTable({ ...t, hourly_rate: Number(e.target.value) || t.hourly_rate })
                          }
                          className="w-24 rounded-lg border border-surface-700 bg-surface-900 px-2 py-1 text-xs text-white tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-300">{t.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => void deleteTable(t.id)}
                          disabled={t.status === 'ocupada'}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 disabled:opacity-30"
                          title="Eliminar mesa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab Impresión */}
      {tab === 'impresion' && (
        <form onSubmit={handleSaveGeneral} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-surface-700/80 bg-surface-850 p-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Dirección</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Teléfono</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  RFC / ID Fiscal
                </label>
                <input
                  value={form.tax_id}
                  onChange={(e) => setForm({ ...form, tax_id: e.target.value })}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Encabezado del ticket
              </label>
              <input
                value={form.receipt_header}
                onChange={(e) => setForm({ ...form, receipt_header: e.target.value })}
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Pie del ticket
              </label>
              <input
                value={form.receipt_footer}
                onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })}
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Guardar Datos de Ticket
            </button>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-surface-700/80 bg-surface-850 p-6">
            <div className="w-full max-w-xs rounded-xl bg-white p-5 font-mono text-xs text-slate-900 shadow-xl">
              <div className="text-center">
                <div className="text-sm font-black uppercase">{form.business_name}</div>
                <div>{form.address}</div>
                <div>Tel: {form.phone}</div>
                <div>RFC: {form.tax_id}</div>
                <div className="mt-2 border-t border-dashed border-slate-400 pt-2">
                  {form.receipt_header}
                </div>
              </div>
              <div className="mt-3 space-y-1 border-t border-dashed border-slate-400 pt-2">
                <div className="flex justify-between">
                  <span>1h Mesa 4 VIP</span>
                  <span>{formatCurrency(form.rate_vip, sym)}</span>
                </div>
                <div className="flex justify-between">
                  <span>2x Cerveza Nacional</span>
                  <span>{formatCurrency(90, sym)}</span>
                </div>
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-900 pt-2 text-sm font-black">
                <span>TOTAL</span>
                <span>{formatCurrency(form.rate_vip + 90, sym)}</span>
              </div>
              <div className="mt-3 border-t border-dashed border-slate-400 pt-2 text-center text-[11px] text-slate-600">
                {form.receipt_footer}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Tab Usuarios */}
      {tab === 'usuarios' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddStaff}
            className="flex flex-wrap items-end gap-3 rounded-2xl border border-surface-700/80 bg-surface-850 p-4"
          >
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-300">Nombre</label>
              <input
                required
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                placeholder="Ej. María López"
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-300">Correo</label>
              <input
                required
                type="email"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                placeholder="usuario@billiardspro.com"
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Rol</label>
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                className="rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-xs text-white"
              >
                <option value="Admin">Admin</option>
                <option value="Cajero">Cajero</option>
                <option value="Mesero">Mesero</option>
              </select>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Agregar
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-surface-700/80 bg-surface-850">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-700 bg-surface-900/70 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Correo</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-700/50">
                {staff.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-white">{u.name}</td>
                    <td className="px-4 py-3 text-slate-400">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => void deleteStaffUser(u.id)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Supabase / Seguridad */}
      {tab === 'supabase' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-surface-700/80 bg-surface-850 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database
                  className={`mt-0.5 h-6 w-6 ${
                    dataSource === 'supabase' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Estado de Base de Datos Supabase
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Origen activo:{' '}
                    <strong
                      className={
                        dataSource === 'supabase' ? 'text-emerald-400' : 'text-amber-300'
                      }
                    >
                      {dataSource === 'supabase'
                        ? 'Supabase PostgreSQL (en vivo)'
                        : 'Almacenamiento Local (Modo Demo)'}
                    </strong>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    Host: {getSupabaseUrlMasked()} • Variables:{' '}
                    {isSupabaseConfigured ? 'Detectadas' : 'Pendientes en .env.local / Vercel'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => void handleTestDb()}
                disabled={testingDb}
                className="inline-flex items-center gap-2 rounded-xl border border-surface-600 bg-surface-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-surface-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testingDb ? 'animate-spin' : ''}`} />
                Probar conexión
              </button>
            </div>

            {dbResult && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs ${
                  dbResult.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                }`}
              >
                {dbResult.message}
              </div>
            )}

            <div className="rounded-xl border border-surface-700 bg-surface-900 p-4 text-xs text-slate-300 space-y-2">
              <div className="font-bold text-white">Pasos para conectar Supabase + Vercel:</div>
              <ol className="list-decimal space-y-1 pl-5 text-slate-400">
                <li>
                  Crea un proyecto en Supabase y ejecuta{' '}
                  <code className="text-emerald-400">supabase/schema.sql</code> y luego{' '}
                  <code className="text-emerald-400">supabase/seed.sql</code> en el SQL Editor.
                </li>
                <li>
                  Agrega <code className="text-sky-300">VITE_SUPABASE_URL</code> y{' '}
                  <code className="text-sky-300">VITE_SUPABASE_ANON_KEY</code> en{' '}
                  <code className="text-slate-200">.env.local</code> (local) y en{' '}
                  <strong className="text-white">Vercel › Environment Variables</strong>.
                </li>
                <li>Despliega en Vercel — ya incluye <code className="text-emerald-400">vercel.json</code> listo.</li>
              </ol>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void refreshData()}
                className="rounded-xl border border-surface-600 px-4 py-2 text-xs font-semibold text-white hover:bg-surface-800"
              >
                Recargar datos
              </button>
              {dataSource === 'local' && (
                <button
                  onClick={resetDemoData}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                >
                  Restaurar datos demo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
