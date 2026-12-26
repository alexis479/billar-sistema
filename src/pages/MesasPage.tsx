import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  Play,
  QrCode,
  Receipt,
  ShoppingBag,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BilliardTable, PaymentMethod, TableStatus } from '../types';
import { BilliardTableSvg } from '../components/BilliardTableSvg';
import { calculateTableCost, formatCurrency, formatDuration } from '../lib/format';

interface MesasPageProps {
  compactHeader?: boolean;
}

export const MesasPage: React.FC<MesasPageProps> = ({ compactHeader = false }) => {
  const {
    tables,
    customers,
    activeOrders,
    settings,
    nowMs,
    globalSearch,
    openTableSession,
    reserveTableSlot,
    freeTable,
    completeCheckout,
    setCurrentPage,
    setSelectedPosTableId,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'todas' | TableStatus>('todas');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'detail' | 'open' | 'reserve' | 'checkout'>('detail');

  // Form states
  const [customerId, setCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customRate, setCustomRate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [reserveTime, setReserveTime] = useState<string>('20:00');
  const [discount, setDiscount] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');

  const sym = settings.currency_symbol;

  const counts = useMemo(
    () => ({
      todas: tables.length,
      disponible: tables.filter((t) => t.status === 'disponible').length,
      ocupada: tables.filter((t) => t.status === 'ocupada').length,
      reservada: tables.filter((t) => t.status === 'reservada').length,
      mantenimiento: tables.filter((t) => t.status === 'mantenimiento').length,
    }),
    [tables],
  );

  const filteredTables = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (statusFilter !== 'todas' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.table_type.toLowerCase().includes(q) ||
        (t.session_customer_name || '').toLowerCase().includes(q) ||
        (t.reserved_for || '').toLowerCase().includes(q)
      );
    });
  }, [tables, statusFilter, globalSearch]);

  const selectedTable = tables.find((t) => t.id === selectedTableId) || null;
  const selectedOrders = selectedTable
    ? activeOrders.filter((o) => o.table_id === selectedTable.id)
    : [];
  const selectedItemsTotal = selectedOrders.reduce((s, o) => s + o.quantity * o.unit_price, 0);
  const selectedTableCost = selectedTable
    ? calculateTableCost(selectedTable.session_started_at, selectedTable.hourly_rate, nowMs)
    : 0;

  const openModalForTable = (table: BilliardTable) => {
    setSelectedTableId(table.id);
    setCustomerId(table.session_customer_id || '');
    setCustomerName(table.session_customer_name || table.reserved_for || '');
    setCustomRate(String(table.hourly_rate));
    setNotes(table.session_notes || '');
    setDiscount('0');
    setPaymentMethod('efectivo');
    if (table.status === 'disponible') {
      setModalMode('open');
    } else {
      setModalMode('detail');
    }
  };

  const closeModal = () => setSelectedTableId(null);

  const handleOpenTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable) return;
    const picked = customers.find((c) => c.id === customerId);
    const finalName = customerName.trim() || picked?.name || 'Público General';
    await openTableSession(
      selectedTable.id,
      customerId || null,
      finalName,
      Number(customRate) || selectedTable.hourly_rate,
      notes,
    );
    closeModal();
  };

  const handleReserveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable) return;
    const [hh, mm] = reserveTime.split(':').map(Number);
    const dt = new Date();
    dt.setHours(hh || 20, mm || 0, 0, 0);
    await reserveTableSlot(selectedTable.id, customerName.trim() || 'Cliente', dt.toISOString());
    closeModal();
  };

  const handleCheckout = async () => {
    if (!selectedTable) return;
    await completeCheckout({
      tableId: selectedTable.id,
      customerId: selectedTable.session_customer_id,
      customerName: selectedTable.session_customer_name || 'Público General',
      items: selectedOrders.map((o) => ({
        product_id: o.product_id,
        product_name: o.product_name,
        category: o.category,
        quantity: o.quantity,
        unit_price: o.unit_price,
      })),
      discountAmount: Number(discount) || 0,
      paymentMethod,
      includeTableTime: true,
    });
    closeModal();
  };

  const handleSendToPos = () => {
    if (!selectedTable) return;
    setSelectedPosTableId(selectedTable.id);
    setCurrentPage('pos');
    closeModal();
  };

  const liveRunningRevenue = tables
    .filter((t) => t.status === 'ocupada')
    .reduce((sum, t) => sum + calculateTableCost(t.session_started_at, t.hourly_rate, nowMs), 0);

  return (
    <div className="space-y-5">
      {/* Barra de filtros y acciones (estilo video frame 00:00) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'todas', label: 'Todas', count: counts.todas, dot: 'bg-slate-400' },
              {
                id: 'disponible',
                label: 'Disponibles',
                count: counts.disponible,
                dot: 'bg-emerald-400',
              },
              { id: 'ocupada', label: 'Ocupadas', count: counts.ocupada, dot: 'bg-sky-400' },
              {
                id: 'reservada',
                label: 'Reservadas',
                count: counts.reservada,
                dot: 'bg-amber-400',
              },
            ] as const
          ).map((chip) => {
            const active = statusFilter === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => setStatusFilter(chip.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-surface-700 bg-surface-850 text-slate-300 hover:border-surface-600 hover:text-white'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${chip.dot}`} />
                {chip.label}
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[11px] tabular-nums">
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        {!compactHeader && (
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-300 tabular-nums">
              Por cobrar en mesas: {formatCurrency(liveRunningRevenue, sym)}
            </div>
            <button
              onClick={() => {
                setSelectedPosTableId(null);
                setCurrentPage('pos');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <ShoppingBag className="h-4 w-4" />
              Ir a POS
            </button>
          </div>
        )}
      </div>

      {/* Cuadrícula de 12 mesas (4 columnas en escritorio) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredTables.map((table) => {
          const tableOrders = activeOrders.filter((o) => o.table_id === table.id);
          const orderSum = tableOrders.reduce((s, o) => s + o.quantity * o.unit_price, 0);
          const timeCost = calculateTableCost(table.session_started_at, table.hourly_rate, nowMs);
          const totalCost = timeCost + orderSum;

          if (table.status === 'disponible') {
            return (
              <button
                key={table.id}
                onClick={() => openModalForTable(table)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-950/50 to-surface-850 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-400/70 hover:shadow-xl hover:shadow-emerald-950/40"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-sm font-black text-emerald-300 tabular-nums">
                      {table.number}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white">{table.name}</div>
                      <div className="text-[10px] text-emerald-300/80">
                        {table.table_type} • {formatCurrency(table.hourly_rate, sym)}/h
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    Disponible
                  </span>
                </div>

                <div className="my-1 transition-transform duration-200 group-hover:scale-[1.03]">
                  <BilliardTableSvg status="disponible" />
                </div>

                <div className="mt-2 flex items-center justify-between rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <span className="flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Abrir mesa
                  </span>
                  <span className="text-[11px] opacity-80">Clic para iniciar</span>
                </div>
              </button>
            );
          }

          if (table.status === 'reservada') {
            return (
              <button
                key={table.id}
                onClick={() => openModalForTable(table)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-500/45 bg-gradient-to-b from-amber-950/45 to-surface-850 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-xl hover:shadow-amber-950/40"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/25 text-sm font-black text-amber-300 tabular-nums">
                      {table.number}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white">{table.name}</div>
                      <div className="text-[10px] text-amber-300/80">{table.table_type}</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-500/25 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                    Reservada
                  </span>
                </div>

                <div className="my-1">
                  <BilliardTableSvg status="reservada" />
                </div>

                <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-2">
                  <div className="truncate text-xs font-bold text-amber-200">
                    {table.reserved_for || 'Mesa Reservada'}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300/80">
                    <CalendarClock className="h-3 w-3" />
                    {table.reserved_at
                      ? new Date(table.reserved_at).toLocaleTimeString('es-MX', {
                          hour: '2-digit',
                          minute: '2-digit',
                        }) + ' hrs'
                      : 'Hoy'}
                  </div>
                </div>
              </button>
            );
          }

          if (table.status === 'mantenimiento') {
            return (
              <button
                key={table.id}
                onClick={() => openModalForTable(table)}
                className="flex flex-col justify-between rounded-2xl border border-surface-600 bg-surface-850 p-4 text-left opacity-80 hover:opacity-100"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-200">{table.name}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-600/40 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                    <Wrench className="h-3 w-3" />
                    Mantenimiento
                  </span>
                </div>
                <BilliardTableSvg status="mantenimiento" />
                <div className="mt-2 text-center text-xs text-slate-400">Fuera de servicio</div>
              </button>
            );
          }

          // Ocupada (azul cyan brillante como el video)
          return (
            <button
              key={table.id}
              onClick={() => openModalForTable(table)}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-400/50 bg-gradient-to-b from-sky-600/80 via-sky-700/75 to-sky-900/90 p-4 text-left shadow-lg shadow-sky-950/50 transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white tabular-nums">
                    {table.number}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      {table.name} • Ocupada
                    </div>
                    <div className="flex items-center gap-1 truncate text-[10px] text-sky-100/90">
                      <User className="h-2.5 w-2.5" />
                      {table.session_customer_name || 'Público General'}
                    </div>
                  </div>
                </div>
                {table.table_type === 'VIP' && (
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                )}
              </div>

              <div className="my-3 text-center">
                <div className="text-[11px] font-medium uppercase tracking-wider text-sky-100/80">
                  Tiempo activo
                </div>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl">
                  {formatDuration(table.session_started_at, nowMs)}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-xs">
                <span className="font-semibold text-white tabular-nums">
                  Costo: {formatCurrency(totalCost, sym)}
                </span>
                {orderSum > 0 ? (
                  <span className="rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    +{tableOrders.reduce((s, o) => s + o.quantity, 0)} prod.
                  </span>
                ) : (
                  <span className="text-[10px] text-sky-200/80">
                    {formatCurrency(table.hourly_rate, sym)}/h
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal de gestión de mesa */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-surface-700 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {selectedTable.name} — {selectedTable.table_type}
                </h3>
                <p className="text-xs text-slate-400">
                  Tarifa: {formatCurrency(selectedTable.hourly_rate, sym)} / hora • Estado:{' '}
                  <span className="capitalize text-slate-200">{selectedTable.status}</span>
                </p>
              </div>
              <button
                onClick={closeModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5">
              {/* Abrir mesa */}
              {modalMode === 'open' && (
                <form onSubmit={handleOpenTable} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Cliente registrado (opcional)
                    </label>
                    <select
                      value={customerId}
                      onChange={(e) => {
                        setCustomerId(e.target.value);
                        const c = customers.find((x) => x.id === e.target.value);
                        if (c) setCustomerName(c.name);
                      }}
                      className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">— Público General —</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.tier})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Nombre en mesa
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ej. Carlos Ramírez"
                        className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Tarifa por hora ({sym})
                      </label>
                      <input
                        type="number"
                        min={1}
                        step="0.5"
                        value={customRate}
                        onChange={(e) => setCustomRate(e.target.value)}
                        className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500 tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Notas
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej. Torneo, cubeta, sin hielo..."
                      className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Iniciar Tiempo
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMode('reserve')}
                      className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/25"
                    >
                      Reservar
                    </button>
                  </div>
                </form>
              )}

              {/* Reservar mesa */}
              {modalMode === 'reserve' && (
                <form onSubmit={handleReserveTable} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Reservado para
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nombre del cliente"
                      className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Hora de llegada (Hoy)
                    </label>
                    <input
                      type="time"
                      required
                      value={reserveTime}
                      onChange={(e) => setReserveTime(e.target.value)}
                      className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalMode('open')}
                      className="rounded-xl border border-surface-600 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-surface-800"
                    >
                      Volver
                    </button>
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
                    >
                      Confirmar Reserva
                    </button>
                  </div>
                </form>
              )}

              {/* Detalle de mesa ocupada / reservada */}
              {modalMode === 'detail' && (
                <div className="space-y-4">
                  {selectedTable.status === 'ocupada' && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
                            <Clock className="h-3.5 w-3.5" />
                            Tiempo transcurrido
                          </div>
                          <div className="mt-1 text-2xl font-black text-white tabular-nums">
                            {formatDuration(selectedTable.session_started_at, nowMs)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                            <DollarSign className="h-3.5 w-3.5" />
                            Total actual
                          </div>
                          <div className="mt-1 text-2xl font-black text-white tabular-nums">
                            {formatCurrency(selectedTableCost + selectedItemsTotal, sym)}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-surface-700 bg-surface-850 p-3.5">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">
                            Cliente: {selectedTable.session_customer_name || 'Público General'}
                          </span>
                          <span className="text-slate-400">
                            Mesa: {formatCurrency(selectedTableCost, sym)}
                          </span>
                        </div>
                        <div className="space-y-1.5 border-t border-surface-700 pt-2">
                          {selectedOrders.length === 0 ? (
                            <div className="text-xs text-slate-500">
                              Sin productos cargados aún.
                            </div>
                          ) : (
                            selectedOrders.map((o) => (
                              <div key={o.id} className="flex justify-between text-xs">
                                <span className="text-slate-300">
                                  {o.quantity}x {o.product_name}
                                </span>
                                <span className="font-medium text-white tabular-nums">
                                  {formatCurrency(o.quantity * o.unit_price, sym)}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={handleSendToPos}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/25"
                        >
                          <ShoppingBag className="h-4 w-4" />
                          Agregar consumo
                        </button>
                        <button
                          onClick={() => setModalMode('checkout')}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                        >
                          <Receipt className="h-4 w-4" />
                          Cobrar mesa
                        </button>
                      </div>
                    </>
                  )}

                  {selectedTable.status === 'reservada' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <div className="text-sm font-bold text-amber-200">
                          Reservada para {selectedTable.reserved_for}
                        </div>
                        <div className="mt-1 text-xs text-amber-300/80">
                          Hora estimada:{' '}
                          {selectedTable.reserved_at
                            ? new Date(selectedTable.reserved_at).toLocaleTimeString('es-MX', {
                                hour: '2-digit',
                                minute: '2-digit',
                              }) + ' hrs'
                            : 'Hoy'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setModalMode('open')}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          Check-in / Abrir
                        </button>
                        <button
                          onClick={async () => {
                            await freeTable(selectedTable.id);
                            closeModal();
                          }}
                          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/25"
                        >
                          Liberar
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedTable.status === 'mantenimiento' && (
                    <button
                      onClick={async () => {
                        await freeTable(selectedTable.id);
                        closeModal();
                      }}
                      className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      Marcar como Disponible
                    </button>
                  )}
                </div>
              )}

              {/* Checkout final */}
              {modalMode === 'checkout' && (() => {
                const gross = selectedTableCost + selectedItemsTotal;
                const disc = Math.min(gross, Math.max(0, Number(discount) || 0));
                const sub = gross - disc;
                const total = sub;
                return (
                  <div className="space-y-4">
                    <div className="space-y-2 rounded-xl border border-surface-700 bg-surface-850 p-4 text-sm">
                      <div className="flex justify-between text-slate-300">
                        <span>Tiempo de mesa ({formatDuration(selectedTable.session_started_at, nowMs)})</span>
                        <span className="tabular-nums">{formatCurrency(selectedTableCost, sym)}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Consumo ({selectedOrders.reduce((s, o) => s + o.quantity, 0)} arts.)</span>
                        <span className="tabular-nums">{formatCurrency(selectedItemsTotal, sym)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-4 border-t border-surface-700 pt-2">
                        <span className="text-slate-300">Descuento ({sym})</span>
                        <input
                          type="number"
                          min={0}
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                          className="w-28 rounded-lg border border-surface-600 bg-surface-900 px-2.5 py-1 text-right text-sm text-white outline-none tabular-nums"
                        />
                      </div>
                      <div className="flex justify-between border-t border-surface-700 pt-2 text-base font-black text-emerald-400">
                        <span>TOTAL A COBRAR</span>
                        <span className="tabular-nums">{formatCurrency(total, sym)}</span>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 text-xs font-semibold text-slate-300">Método de pago</div>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { id: 'efectivo', label: 'Efectivo', Icon: Banknote },
                          { id: 'qr', label: 'QR', Icon: QrCode },
                        ] as const).map(({ id, label, Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPaymentMethod(id)}
                            className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                              paymentMethod === id
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                : 'border-surface-700 bg-surface-850 text-slate-300 hover:border-surface-600'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMode('detail')}
                        className="rounded-xl border border-surface-600 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-surface-800"
                      >
                        Atrás
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckout}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirmar Cobro
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
