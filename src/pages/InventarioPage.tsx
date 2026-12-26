import React, { useMemo, useState } from 'react';
import { Download, Edit3, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product, ProductCategory } from '../types';
import { exportToCsv, formatCurrency, generateId } from '../lib/format';

const emptyProduct: Product = {
  id: '',
  name: '',
  sku: '',
  category: 'Bebidas',
  stock: 20,
  min_stock: 10,
  purchase_price: 15,
  sale_price: 35,
  image_url: '',
  active: true,
};

export const InventarioPage: React.FC = () => {
  const { products, settings, saveProduct, deleteProduct, adjustProductStock } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'Todas' | ProductCategory>('Todas');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'optimo' | 'bajo' | 'agotado'>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Product>(emptyProduct);

  const sym = settings.currency_symbol;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'Todas' && p.category !== catFilter) return false;
      if (statusFilter === 'agotado' && p.stock > 0) return false;
      if (statusFilter === 'bajo' && (p.stock <= 0 || p.stock > p.min_stock)) return false;
      if (statusFilter === 'optimo' && p.stock <= p.min_stock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter, statusFilter]);

  const handleExport = () => {
    exportToCsv(
      'inventario-billar.csv',
      ['SKU', 'Producto', 'Categoría', 'Stock', 'Mínimo', 'Precio Compra', 'Precio Venta', 'Estado'],
      filtered.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.stock,
        p.min_stock,
        p.purchase_price,
        p.sale_price,
        p.stock <= 0 ? 'Agotado' : p.stock <= p.min_stock ? 'Bajo Stock' : 'Óptimo',
      ]),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProduct({
      ...form,
      id: form.id || generateId(),
      sku: form.sku.trim() || `${form.category.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Barra superior (estilo frame 00:04) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setForm(emptyProduct);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Agregar Producto
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-surface-700 bg-surface-850 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-surface-800"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o SKU..."
              className="rounded-xl border border-surface-700 bg-surface-850 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'Todas' | ProductCategory)}
            className="rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
          >
            <option value="Todas">Categoría: Todas</option>
            <option value="Bebidas">Bebidas</option>
            <option value="Comida">Comida</option>
            <option value="Botanas">Botanas</option>
            <option value="Accesorios">Accesorios</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
          >
            <option value="todos">Estado: Todos</option>
            <option value="optimo">Óptimo</option>
            <option value="bajo">Bajo Stock</option>
            <option value="agotado">Agotado</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-surface-700/80 bg-surface-850">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-surface-700 bg-surface-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Producto</th>
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">Categoría</th>
                <th className="px-4 py-3.5 text-center">Stock Actual</th>
                <th className="px-4 py-3.5 text-right">Precio Compra</th>
                <th className="px-4 py-3.5 text-right">Precio Venta</th>
                <th className="px-4 py-3.5 text-center">Estado</th>
                <th className="px-4 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700/50">
              {filtered.map((p) => {
                const status =
                  p.stock <= 0 ? 'Agotado' : p.stock <= p.min_stock ? 'Bajo Stock' : 'Óptimo';
                const badgeClass =
                  status === 'Óptimo'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : status === 'Bajo Stock'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/30';
                return (
                  <tr key={p.id} className="transition hover:bg-surface-800/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-surface-800">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-slate-500">
                              {p.category.slice(0, 3)}
                            </div>
                          )}
                        </div>
                        <span className="font-semibold text-white">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400">{p.sku}</td>
                    <td className="px-4 py-3 text-slate-300">{p.category}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => void adjustProductStock(p.id, -1)}
                          className="rounded-md border border-surface-600 bg-surface-800 p-1 text-slate-300 hover:text-white"
                          title="Restar 1"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-bold text-white tabular-nums">
                          {p.stock}
                        </span>
                        <button
                          onClick={() => void adjustProductStock(p.id, 1)}
                          className="rounded-md border border-surface-600 bg-surface-800 p-1 text-slate-300 hover:text-white"
                          title="Sumar 1"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-300 tabular-nums">
                      {formatCurrency(p.purchase_price, sym)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-400 tabular-nums">
                      {formatCurrency(p.sale_price, sym)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setForm({ ...p });
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-surface-700 hover:text-white"
                          title="Editar"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => void deleteProduct(p.id)}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                          title="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-surface-700 px-4 py-3 text-xs text-slate-400">
          <span>Mostrando {filtered.length} de {products.length} productos</span>
          <span>
            Valor en inventario:{' '}
            <strong className="text-white tabular-nums">
              {formatCurrency(
                filtered.reduce((s, p) => s + p.stock * p.sale_price, 0),
                sym,
              )}
            </strong>
          </span>
        </div>
      </div>

      {/* Modal crear/editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-surface-700 px-5 py-4">
              <h3 className="text-base font-bold text-white">
                {form.id ? 'Editar Producto' : 'Nuevo Producto'}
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
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Nombre</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">SKU</label>
                  <input
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Auto si queda vacío"
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Categoría</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    <option value="Bebidas">Bebidas</option>
                    <option value="Comida">Comida</option>
                    <option value="Botanas">Botanas</option>
                    <option value="Accesorios">Accesorios</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Mínimo</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.min_stock}
                    onChange={(e) => setForm({ ...form, min_stock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Precio Compra ({sym})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={form.purchase_price}
                    onChange={(e) => setForm({ ...form, purchase_price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Precio Venta ({sym})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={form.sale_price}
                    onChange={(e) => setForm({ ...form, sale_price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  URL de imagen (opcional)
                </label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-surface-700 bg-surface-850 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
                  Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
