import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Reservation, ReservationStatus, ReservationType } from '../types';
import { formatHour, generateId, getStartOfWeek, toIsoDateLocal } from '../lib/format';

const HOURS = Array.from({ length: 13 }, (_, i) => i + 10); // 10:00 a 22:00
const DAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const typeStyles: Record<ReservationType, string> = {
  reserva: 'bg-rose-500/85 border-rose-400/70 text-white',
  torneo: 'bg-emerald-600/85 border-emerald-400/70 text-white',
  vip: 'bg-sky-600/85 border-sky-400/70 text-white',
  evento: 'bg-amber-500/90 border-amber-300/70 text-slate-950',
};

const emptyForm = (dayDate: string): Reservation => ({
  id: '',
  table_id: null,
  table_label: 'Mesa 1',
  customer_id: null,
  customer_name: '',
  customer_phone: '',
  title: '',
  reservation_type: 'reserva',
  day_date: dayDate,
  start_hour: 18,
  duration_hours: 2,
  status: 'confirmada',
  notes: '',
});

export const ReservasPage: React.FC = () => {
  const { reservations, tables, customers, saveReservation, deleteReservation } = useApp();
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Reservation>(() => emptyForm(toIsoDateLocal(new Date())));

  const weekStart = useMemo(() => getStartOfWeek(weekAnchor), [weekAnchor]);
  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        return {
          iso: toIsoDateLocal(d),
          dayLabel: DAY_LABELS[i],
          dayNum: d.getDate(),
          monthShort: d.toLocaleDateString('es-MX', { month: 'short' }),
          isToday: toIsoDateLocal(d) === toIsoDateLocal(new Date()),
        };
      }),
    [weekStart],
  );

  const shiftWeek = (deltaDays: number) => {
    setWeekAnchor((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + deltaDays);
      return next;
    });
  };

  const openNew = (dayIso?: string, startHour?: number) => {
    setForm({
      ...emptyForm(dayIso || toIsoDateLocal(new Date())),
      start_hour: startHour || 18,
    });
    setModalOpen(true);
  };

  const openEdit = (res: Reservation) => {
    setForm({ ...res });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle =
      form.title.trim() || `${form.customer_name || 'Reserva'} (${form.table_label})`;
    await saveReservation({
      ...form,
      id: form.id || generateId(),
      title: finalTitle,
    });
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!form.id) return;
    await deleteReservation(form.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => shiftWeek(-7)}
            className="rounded-xl border border-surface-700 bg-surface-850 p-2 text-slate-300 hover:bg-surface-800 hover:text-white"
            aria-label="Semana anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setWeekAnchor(new Date())}
            className="rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-xs font-semibold text-white hover:bg-surface-800"
          >
            Hoy
          </button>
          <button
            onClick={() => shiftWeek(7)}
            className="rounded-xl border border-surface-700 bg-surface-850 p-2 text-slate-300 hover:bg-surface-800 hover:text-white"
            aria-label="Semana siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 text-sm font-semibold text-slate-200 capitalize">
            {weekDays[0].dayNum} {weekDays[0].monthShort} – {weekDays[6].dayNum}{' '}
            {weekDays[6].monthShort}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-3 text-[11px] text-slate-300 md:flex">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Reserva
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Torneo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> VIP
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Evento
            </span>
          </div>
          <button
            onClick={() => openNew()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Nueva Reserva
          </button>
        </div>
      </div>

      {/* Calendario semanal */}
      <div className="overflow-x-auto rounded-2xl border border-surface-700/80 bg-surface-850">
        <div className="min-w-[820px]">
          {/* Encabezado días */}
          <div className="grid grid-cols-[68px_repeat(7,1fr)] border-b border-surface-700">
            <div className="p-3 text-center text-[11px] font-semibold text-slate-500">Hora</div>
            {weekDays.map((day) => (
              <div
                key={day.iso}
                className={`border-l border-surface-700/70 p-2.5 text-center ${
                  day.isToday ? 'bg-emerald-500/10' : ''
                }`}
              >
                <div className="text-[11px] font-medium text-slate-400">{day.dayLabel}</div>
                <div
                  className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                    day.isToday ? 'bg-emerald-500 text-slate-950' : 'text-white'
                  }`}
                >
                  {day.dayNum}
                </div>
              </div>
            ))}
          </div>

          {/* Filas de horas */}
          <div className="relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="grid h-14 grid-cols-[68px_repeat(7,1fr)] border-b border-surface-700/40 last:border-b-0"
              >
                <div className="flex items-start justify-center pt-1.5 text-[11px] font-medium text-slate-400 tabular-nums">
                  {String(hour).padStart(2, '0')}:00
                </div>
                {weekDays.map((day) => {
                  const slotReservations = reservations.filter(
                    (r) =>
                      r.day_date === day.iso &&
                      Math.floor(r.start_hour) === hour &&
                      r.status !== 'cancelada',
                  );
                  return (
                    <div
                      key={day.iso}
                      onClick={() => openNew(day.iso, hour)}
                      className={`relative cursor-pointer border-l border-surface-700/40 transition hover:bg-surface-800/70 ${
                        day.isToday ? 'bg-emerald-500/[0.03]' : ''
                      }`}
                    >
                      {slotReservations.map((res) => {
                        const topOffset = (res.start_hour - hour) * 56;
                        const heightPx = Math.max(40, res.duration_hours * 56 - 4);
                        return (
                          <button
                            key={res.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(res);
                            }}
                            style={{ top: `${topOffset + 2}px`, height: `${heightPx}px` }}
                            className={`absolute inset-x-1 z-10 overflow-hidden rounded-lg border px-2 py-1 text-left shadow-lg transition hover:brightness-110 ${typeStyles[res.reservation_type]}`}
                          >
                            <div className="truncate text-[11px] font-bold leading-tight">
                              {res.title}
                            </div>
                            <div className="truncate text-[10px] opacity-90 tabular-nums">
                              {formatHour(res.start_hour)} –{' '}
                              {formatHour(res.start_hour + res.duration_hours)} • {res.table_label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal crear/editar reserva */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-surface-700 px-5 py-4">
              <h3 className="text-base font-bold text-white">
                {form.id ? 'Editar Reserva' : 'Nueva Reserva'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-surface-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Cliente
                  </label>
                  <input
                    type="text"
                    required
                    list="customers-list"
                    value={form.customer_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = customers.find((c) => c.name === val);
                      setForm({
                        ...form,
                        customer_name: val,
                        customer_id: match?.id || null,
                        customer_phone: match?.phone || form.customer_phone,
                      });
                    }}
                    placeholder="Ej. Juan Pérez"
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                  <datalist id="customers-list">
                    {customers.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={form.customer_phone}
                    onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                    placeholder="55 1234 5678"
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Título / Descripción
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Opcional — se genera automáticamente"
                  className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Mesa</label>
                  <select
                    value={form.table_label}
                    onChange={(e) => {
                      const t = tables.find((x) => x.name === e.target.value);
                      setForm({ ...form, table_label: e.target.value, table_id: t?.id || null });
                    }}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                    <option value="Mesas 1–4">Mesas 1–4</option>
                    <option value="Salón Completo">Salón Completo</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Tipo</label>
                  <select
                    value={form.reservation_type}
                    onChange={(e) =>
                      setForm({ ...form, reservation_type: e.target.value as ReservationType })
                    }
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    <option value="reserva">Reserva</option>
                    <option value="torneo">Torneo</option>
                    <option value="vip">VIP</option>
                    <option value="evento">Evento</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Estado</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as ReservationStatus })
                    }
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    <option value="confirmada">Confirmada</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="completada">Completada</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Fecha</label>
                  <input
                    type="date"
                    required
                    value={form.day_date}
                    onChange={(e) => setForm({ ...form, day_date: e.target.value })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Hora inicio
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={22}
                    step={0.5}
                    required
                    value={form.start_hour}
                    onChange={(e) => setForm({ ...form, start_hour: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Duración (h)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={10}
                    step={0.5}
                    required
                    value={form.duration_hours}
                    onChange={(e) => setForm({ ...form, duration_hours: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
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

              <div className="flex items-center justify-between gap-2 pt-2">
                {form.id ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-4 w-4" />
                    Eliminar
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-surface-600 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-surface-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    Guardar Reserva
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
