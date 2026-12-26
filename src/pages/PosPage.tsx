import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  Clock,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PaymentMethod, Product, ProductCategory } from '../types';
import { calculateTableCost, formatCurrency, formatDuration } from '../lib/format';

interface QuickCartItem {
  product_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit_price: number;
}

const categories: ('Todas' | ProductCategory)[] = [
  'Todas',
  'Bebidas',
  'Comida',
  'Botanas',
  'Accesorios',
];

export const PosPage: React.FC = () => {
  const {
    products,
    tables,
    customers,
    activeOrders,
    settings,
    nowMs,
    selectedPosTableId,
    setSelectedPosTableId,
    addItemToTableOrder,
    updateTableOrderQty,
    clearTableOrder,
    completeCheckout,
    addToast,
  } = useApp();

  const [category, setCategory] = useState<'Todas' | ProductCategory>('Todas');
  const [search, setSearch] = useState('');
  const [quickCart, setQuickCart] = useState<QuickCartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [includeTableTime, setIncludeTableTime] = useState(true);

  const sym = settings.currency_symbol;
  const activeTables = tables.filter((t) => t.status === 'ocupada');
  const selectedTable = selectedPosTableId
    ? tables.find((t) => t.id === selectedPosTableId) || null
    : null;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.active) return false;
      if (category !== 'Todas' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, category, search]);

  const tableOrderItems = selectedTable
    ? activeOrders.filter((o) => o.table_id === selectedTable.id)
    : [];

  const handleAddProduct = async (product: Product) => {
    if (product.stock <= 0) {
      addToast('warning', 'Sin stock', `${product.name} está agotado.`);
      return;
    }
    if (selectedTable) {
      await addItemToTableOrder(selectedTable.id, product, 1);
      addToast('success', 'Agregado a comanda', `${product.name} → ${selectedTable.name}`);
    } else {
      setQuickCart((prev) => {
        const existing = prev.find((i) => i.product_id === product.id);
        if (existing) {
          return prev.map((i) =>
            i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
          );
        }
        return [
          ...prev,
          {
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            quantity: 1,
            unit_price: product.sale_price,
          },
        ];
      });
    }
  };

  const updateQuickQty = (productId: string, delta: number) => {
    setQuickCart((prev) =>
      prev
        .map((i) => (i.product_id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    );
  };

  const tableCost =
    selectedTable && selectedTable.status === 'ocupada' && includeTableTime
      ? calculateTableCost(selectedTable.session_started_at, selectedTable.hourly_rate, nowMs)
      : 0;

  const itemsList = selectedTable
    ? tableOrderItems.map((o) => ({
        key: o.id,
        product_id: o.product_id,
        product_name: o.product_name,
        category: o.category,
        quantity: o.quantity,
        unit_price: o.unit_price,
      }))
    : quickCart.map((q) => ({
        key: q.product_id,
        product_id: q.product_id,
        product_name: q.product_name,
        category: q.category,
        quantity: q.quantity,
        unit_price: q.unit_price,
      }));

  const itemsSubtotal = itemsList.reduce((sum, it) => sum + it.quantity * it.unit_price, 0);
  const subtotal = itemsSubtotal + tableCost;
  const grandTotal = subtotal;

  const handleCheckout = async () => {
    if (itemsList.length === 0 && tableCost <= 0) {
      addToast('warning', 'Comanda vacía', 'Agrega al menos un producto o selecciona una mesa activa.');
      return;
    }
    const cust = customers.find((c) => c.id === selectedCustomerId);
    await completeCheckout({
      tableId: selectedTable?.id || null,
      customerId: selectedCustomerId || selectedTable?.session_customer_id || null,
      customerName:
        cust?.name || selectedTable?.session_customer_name || 'Público General',
      items: itemsList.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        category: i.category,
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
      discountAmount: 0,
      paymentMethod,
      includeTableTime: Boolean(selectedTable && selectedTable.status === 'ocupada' && includeTableTime),
    });

    if (!selectedTable) {
      setQuickCart([]);
    }
    if (includeTableTime && selectedTable) {
      setSelectedPosTableId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Izquierda: Catálogo de productos (8 cols) */}
      <div className="space-y-4 xl:col-span-8">
        {/* Filtros de categoría y búsqueda */}
        <div className="flex flex-col gap-3 rounded-2xl border border-surface-700/80 bg-surface-850 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-surface-800 text-slate-300 hover:bg-surface-700 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto..."
              className="w-full rounded-xl border border-surface-700 bg-surface-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Grid de productos con foto (estilo frame 00:01) */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
          {filteredProducts.map((product) => {
            const outOfStock = product.stock <= 0;
            const inCartQty = itemsList
              .filter((i) => i.product_id === product.id)
              .reduce((s, i) => s + i.quantity, 0);

            return (
              <button
                key={product.id}
                onClick={() => void handleAddProduct(product)}
                disabled={outOfStock}
                className={`group relative overflow-hidden rounded-2xl border bg-surface-850 text-left transition-all ${
                  outOfStock
                    ? 'cursor-not-allowed border-surface-700/50 opacity-50'
                    : 'border-surface-700/80 hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-xl hover:shadow-black/40'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-800">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-500">
                      {product.category}
                    </div>
                  )}

                  {/* Check verde superior derecho como en el video */}
                  <span
                    className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full shadow-md ${
                      inCartQty > 0
                        ? 'bg-emerald-500 text-slate-950'
                        : outOfStock
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500/90 text-white'
                    }`}
                  >
                    {inCartQty > 0 ? (
                      <span className="text-[11px] font-black tabular-nums">{inCartQty}</span>
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </span>

                  <span
                    className={`absolute bottom-2 left-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold backdrop-blur ${
                      product.stock <= product.min_stock
                        ? 'bg-amber-500/90 text-slate-950'
                        : 'bg-black/60 text-slate-100'
                    }`}
                  >
                    Stock: {product.stock}
                  </span>
                </div>

                <div className="p-2.5 text-center">
                  <div className="truncate text-xs font-semibold text-white">{product.name}</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-400 tabular-nums">
                    {formatCurrency(product.sale_price, sym)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-surface-700 py-14 text-center text-sm text-slate-400">
            No se encontraron productos con ese filtro.
          </div>
        )}
      </div>

      {/* Derecha: Comanda Actual (4 cols) */}
      <div className="xl:col-span-4">
        <div className="sticky top-20 flex flex-col overflow-hidden rounded-2xl border border-surface-700/90 bg-surface-850 shadow-xl">
          <div className="border-b border-surface-700 px-4 py-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white">Comanda Actual</h2>
              </div>
              {itemsList.length > 0 && (
                <button
                  onClick={() =>
                    selectedTable ? void clearTableOrder(selectedTable.id) : setQuickCart([])
                  }
                  className="text-xs text-rose-400 hover:underline"
                >
                  Vaciar
                </button>
              )}
            </div>

            {/* Selector de mesa o venta rápida */}
            <div className="mt-3 space-y-2">
              <select
                value={selectedPosTableId || ''}
                onChange={(e) => setSelectedPosTableId(e.target.value || null)}
                className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-xs font-medium text-white outline-none focus:border-emerald-500"
              >
                <option value="">🛒 Venta Rápida (Barra / Mostrador)</option>
                {activeTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    🎱 {t.name} — {t.session_customer_name || 'Ocupada'}
                  </option>
                ))}
              </select>

              {!selectedTable && (
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-surface-700 bg-surface-900 px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">Cliente: Público General</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.tier} • {c.points} pts)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Lista de items */}
          <div className="max-h-72 divide-y divide-surface-700/60 overflow-y-auto px-4 py-2">
            {selectedTable && selectedTable.status === 'ocupada' && (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={includeTableTime}
                    onChange={(e) => setIncludeTableTime(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-emerald-500"
                  />
                  <div>
                    <div className="font-semibold text-sky-300">
                      Tiempo {selectedTable.name}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {formatDuration(selectedTable.session_started_at, nowMs)}
                    </div>
                  </div>
                </label>
                <div className="text-xs font-bold text-white tabular-nums">
                  {formatCurrency(tableCost, sym)}
                </div>
              </div>
            )}

            {itemsList.length === 0 && !tableCost && (
              <div className="py-10 text-center text-xs text-slate-500">
                Selecciona productos del catálogo para agregarlos a la comanda.
              </div>
            )}

            {itemsList.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">
                    {item.product_name}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {formatCurrency(item.unit_price, sym)} c/u
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      selectedTable
                        ? void updateTableOrderQty(item.key, -1)
                        : updateQuickQty(item.key, -1)
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-lg border border-surface-600 bg-surface-800 text-slate-300 hover:bg-surface-700 hover:text-white"
                  >
                    {item.quantity === 1 ? (
                      <Trash2 className="h-3 w-3 text-rose-400" />
                    ) : (
                      <Minus className="h-3 w-3" />
                    )}
                  </button>
                  <span className="w-5 text-center text-xs font-bold text-white tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() =>
                      selectedTable
                        ? void updateTableOrderQty(item.key, 1)
                        : updateQuickQty(item.key, 1)
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-lg border border-surface-600 bg-surface-800 text-slate-300 hover:bg-surface-700 hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="w-16 text-right text-xs font-bold text-white tabular-nums">
                  {formatCurrency(item.quantity * item.unit_price, sym)}
                </div>
              </div>
            ))}
          </div>

          {/* Totales y botón Cobrar */}
          <div className="space-y-3 border-t border-surface-700 bg-surface-900/70 p-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-base font-extrabold text-white">
                <span>Total</span>
                <span className="text-emerald-400 tabular-nums">
                  {formatCurrency(grandTotal, sym)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'efectivo', label: 'Efectivo', Icon: Banknote },
                { id: 'qr', label: 'QR', Icon: QrCode },
              ] as const).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setPaymentMethod(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition ${
                    paymentMethod === id
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-surface-700 bg-surface-850 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={handleCheckout}
              className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 active:scale-[0.99]"
            >
              Cobrar {grandTotal > 0 ? formatCurrency(grandTotal, sym) : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
