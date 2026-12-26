import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActiveOrderItem,
  AppSettings,
  BilliardTable,
  Customer,
  NavPage,
  PaymentMethod,
  Product,
  Reservation,
  Sale,
  SaleItem,
  StaffUser,
  ToastMessage,
} from '../types';
import { defaultSettings } from '../data/seedData';
import {
  AppDataSnapshot,
  dbClearTableOrders,
  dbDeleteCustomer,
  dbDeleteOrderItem,
  dbDeleteProduct,
  dbDeleteReservation,
  dbDeleteStaff,
  dbDeleteTable,
  dbInsertSale,
  dbSaveSettings,
  dbUpdateProductStock,
  dbUpdateTable,
  dbUpsertCustomer,
  dbUpsertOrderItem,
  dbUpsertProduct,
  dbUpsertReservation,
  dbUpsertStaff,
  dbUpsertTable,
  loadAllData,
  persistLocalSnapshot,
  resetLocalDemoData,
} from '../services/dataService';
import { calculateTableCost, elapsedMinutes, generateId } from '../lib/format';
import { supabase } from '../lib/supabase';

interface CheckoutPayload {
  tableId: string | null;
  customerId: string | null;
  customerName: string;
  items: {
    product_id: string | null;
    product_name: string;
    category: string;
    quantity: number;
    unit_price: number;
  }[];
  discountAmount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  includeTableTime?: boolean;
}

interface AppContextValue {
  loading: boolean;
  dataSource: 'supabase' | 'local';
  nowMs: number;
  currentPage: NavPage;
  setCurrentPage: (page: NavPage) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  selectedPosTableId: string | null;
  setSelectedPosTableId: (id: string | null) => void;
  settings: AppSettings;
  tables: BilliardTable[];
  products: Product[];
  activeOrders: ActiveOrderItem[];
  customers: Customer[];
  reservations: Reservation[];
  sales: Sale[];
  staff: StaffUser[];
  toasts: ToastMessage[];
  lastReceipt: Sale | null;
  setLastReceipt: (sale: Sale | null) => void;
  addToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  refreshData: () => Promise<void>;
  // Mesas
  openTableSession: (
    tableId: string,
    customerId: string | null,
    customerName: string,
    hourlyRate?: number,
    notes?: string,
  ) => Promise<void>;
  reserveTableSlot: (tableId: string, reservedFor: string, reservedAtIso: string) => Promise<void>;
  freeTable: (tableId: string) => Promise<void>;
  saveTable: (table: BilliardTable) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;
  // Comandas / POS
  addItemToTableOrder: (tableId: string, product: Product, qty?: number) => Promise<void>;
  updateTableOrderQty: (orderItemId: string, delta: number) => Promise<void>;
  clearTableOrder: (tableId: string) => Promise<void>;
  completeCheckout: (payload: CheckoutPayload) => Promise<Sale>;
  // Inventario
  saveProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustProductStock: (id: string, delta: number) => Promise<void>;
  // Clientes
  saveCustomer: (customer: Customer) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  redeemPoints: (customerId: string, pointsToRedeem: number) => Promise<void>;
  // Reservas
  saveReservation: (reservation: Reservation) => Promise<void>;
  deleteReservation: (id: string) => Promise<void>;
  // Ajustes / Personal
  saveSettings: (next: AppSettings) => Promise<void>;
  saveStaffUser: (user: StaffUser) => Promise<void>;
  deleteStaffUser: (id: string) => Promise<void>;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [currentPage, setCurrentPage] = useState<NavPage>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedPosTableId, setSelectedPosTableId] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [tables, setTables] = useState<BilliardTable[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeOrders, setActiveOrders] = useState<ActiveOrderItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastReceipt, setLastReceipt] = useState<Sale | null>(null);

  const initializedRef = useRef(false);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId();
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applySnapshot = useCallback((snap: AppDataSnapshot) => {
    setSettings(snap.settings);
    setTables(snap.tables);
    setProducts(snap.products);
    setActiveOrders(snap.activeOrders);
    setCustomers(snap.customers);
    setReservations(snap.reservations);
    setSales(snap.sales);
    setStaff(snap.staff);
  }, []);

  const refreshData = useCallback(async () => {
    const res = await loadAllData();
    applySnapshot(res.data);
    setDataSource(res.source);
    setLoading(false);
    initializedRef.current = true;
  }, [applySnapshot]);

  // Carga inicial
  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Aplicar tema claro/oscuro al elemento <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.dark_mode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.dark_mode]);

  // Reloj en vivo (cada 1 segundo) para cronómetros de mesas
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persistencia local automática en modo demo
  useEffect(() => {
    if (!initializedRef.current || dataSource !== 'local') return;
    persistLocalSnapshot({
      settings,
      tables,
      products,
      activeOrders,
      customers,
      reservations,
      sales,
      staff,
    });
  }, [dataSource, settings, tables, products, activeOrders, customers, reservations, sales, staff]);

  // Suscripción Supabase Realtime cuando esté conectado
  useEffect(() => {
    if (dataSource !== 'supabase' || !supabase) return;
    const channel = supabase
      .channel('billiards-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billiard_tables' }, () => {
        void refreshData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'active_orders' }, () => {
        void refreshData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, () => {
        void refreshData();
      })
      .subscribe();
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [dataSource, refreshData]);

  // ---------------------------------------------------------------------------
  // Acciones de Mesas
  // ---------------------------------------------------------------------------
  const openTableSession = async (
    tableId: string,
    customerId: string | null,
    customerName: string,
    hourlyRate?: number,
    notes?: string,
  ) => {
    const startedAt = new Date().toISOString();
    const patch: Partial<BilliardTable> = {
      status: 'ocupada',
      session_started_at: startedAt,
      session_customer_id: customerId,
      session_customer_name: customerName.trim() || 'Público General',
      session_notes: notes?.trim() || null,
      reserved_for: null,
      reserved_at: null,
    };
    if (typeof hourlyRate === 'number' && hourlyRate > 0) {
      patch.hourly_rate = hourlyRate;
    }
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, ...patch } : t)));
    if (dataSource === 'supabase') {
      try {
        await dbUpdateTable(tableId, patch);
      } catch (err) {
        addToast('error', 'Error al guardar en Supabase', String(err));
      }
    }
    addToast('success', 'Mesa abierta', `Cronómetro iniciado para ${patch.session_customer_name}.`);
  };

  const reserveTableSlot = async (tableId: string, reservedFor: string, reservedAtIso: string) => {
    const patch: Partial<BilliardTable> = {
      status: 'reservada',
      reserved_for: reservedFor.trim() || 'Cliente',
      reserved_at: reservedAtIso,
      session_started_at: null,
      session_customer_id: null,
      session_customer_name: null,
    };
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, ...patch } : t)));
    if (dataSource === 'supabase') {
      try {
        await dbUpdateTable(tableId, patch);
      } catch (err) {
        addToast('error', 'Error al reservar en Supabase', String(err));
      }
    }
    addToast('info', 'Mesa reservada', `Apartada para ${patch.reserved_for}.`);
  };

  const freeTable = async (tableId: string) => {
    const patch: Partial<BilliardTable> = {
      status: 'disponible',
      session_started_at: null,
      session_customer_id: null,
      session_customer_name: null,
      session_notes: null,
      reserved_for: null,
      reserved_at: null,
    };
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, ...patch } : t)));
    setActiveOrders((prev) => prev.filter((o) => o.table_id !== tableId));
    if (dataSource === 'supabase') {
      try {
        await dbUpdateTable(tableId, patch);
        await dbClearTableOrders(tableId);
      } catch (err) {
        addToast('error', 'Error al liberar mesa', String(err));
      }
    }
    addToast('success', 'Mesa disponible', 'La mesa quedó lista para un nuevo cliente.');
  };

  const saveTable = async (table: BilliardTable) => {
    const saved = dataSource === 'supabase' ? await dbUpsertTable(table) : table;
    setTables((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      const next = exists ? prev.map((t) => (t.id === saved.id ? saved : t)) : [...prev, saved];
      return next.sort((a, b) => a.number - b.number);
    });
    addToast('success', 'Mesa guardada', `${saved.name} actualizada.`);
  };

  const deleteTable = async (id: string) => {
    setTables((prev) => prev.filter((t) => t.id !== id));
    if (dataSource === 'supabase') {
      await dbDeleteTable(id);
    }
    addToast('info', 'Mesa eliminada');
  };

  // ---------------------------------------------------------------------------
  // Comandas / Punto de Venta
  // ---------------------------------------------------------------------------
  const addItemToTableOrder = async (tableId: string, product: Product, qty = 1) => {
    const existing = activeOrders.find(
      (o) => o.table_id === tableId && o.product_id === product.id,
    );
    if (existing) {
      const updated: ActiveOrderItem = { ...existing, quantity: existing.quantity + qty };
      setActiveOrders((prev) => prev.map((o) => (o.id === existing.id ? updated : o)));
      if (dataSource === 'supabase') {
        await dbUpsertOrderItem(updated);
      }
    } else {
      const item: ActiveOrderItem = {
        id: generateId(),
        table_id: tableId,
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        quantity: qty,
        unit_price: product.sale_price,
      };
      setActiveOrders((prev) => [...prev, item]);
      if (dataSource === 'supabase') {
        await dbUpsertOrderItem(item);
      }
    }
  };

  const updateTableOrderQty = async (orderItemId: string, delta: number) => {
    const target = activeOrders.find((o) => o.id === orderItemId);
    if (!target) return;
    const nextQty = target.quantity + delta;
    if (nextQty <= 0) {
      setActiveOrders((prev) => prev.filter((o) => o.id !== orderItemId));
      if (dataSource === 'supabase') {
        await dbDeleteOrderItem(orderItemId);
      }
    } else {
      const updated = { ...target, quantity: nextQty };
      setActiveOrders((prev) => prev.map((o) => (o.id === orderItemId ? updated : o)));
      if (dataSource === 'supabase') {
        await dbUpsertOrderItem(updated);
      }
    }
  };

  const clearTableOrder = async (tableId: string) => {
    setActiveOrders((prev) => prev.filter((o) => o.table_id !== tableId));
    if (dataSource === 'supabase') {
      await dbClearTableOrders(tableId);
    }
  };

  const completeCheckout = async (payload: CheckoutPayload): Promise<Sale> => {
    const table = payload.tableId ? tables.find((t) => t.id === payload.tableId) || null : null;
    const includeTime = Boolean(table && payload.includeTableTime !== false && table.session_started_at);

    const mins = includeTime && table ? Math.max(1, Math.ceil(elapsedMinutes(table.session_started_at, Date.now()))) : 0;
    const tableAmount = includeTime && table ? calculateTableCost(table.session_started_at, table.hourly_rate, Date.now()) : 0;
    const itemsAmount = Number(
      payload.items.reduce((acc, it) => acc + it.quantity * it.unit_price, 0).toFixed(2),
    );
    const grossSubtotal = Number((tableAmount + itemsAmount).toFixed(2));
    const discount = Math.min(grossSubtotal, Math.max(0, Number(payload.discountAmount) || 0));
    const subtotal = Number((grossSubtotal - discount).toFixed(2));
    const taxRate = 0;
    const taxAmount = 0;
    const total = subtotal;

    const saleType: Sale['sale_type'] =
      includeTime && payload.items.length > 0 ? 'mixta' : includeTime ? 'mesa' : 'pos';

    const saleId = generateId();
    const ticketNum = `BP-${String(1011 + sales.length).padStart(4, '0')}`;
    const saleItems: SaleItem[] = payload.items.map((it) => ({
      id: generateId(),
      sale_id: saleId,
      product_id: it.product_id,
      product_name: it.product_name,
      category: it.category,
      quantity: it.quantity,
      unit_price: it.unit_price,
      subtotal: Number((it.quantity * it.unit_price).toFixed(2)),
    }));

    const sale: Sale = {
      id: saleId,
      ticket_number: ticketNum,
      table_id: table?.id || null,
      table_number: table?.number || null,
      customer_id: payload.customerId,
      customer_name: payload.customerName.trim() || table?.session_customer_name || 'Público General',
      sale_type: saleType,
      table_minutes: mins,
      table_amount: tableAmount,
      items_amount: itemsAmount,
      subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      discount_amount: discount,
      total,
      payment_method: payload.paymentMethod,
      notes: payload.notes || '',
      created_at: new Date().toISOString(),
      items: saleItems,
    };

    // Registrar venta
    setSales((prev) => [sale, ...prev]);
    if (dataSource === 'supabase') {
      try {
        await dbInsertSale(sale);
      } catch (err) {
        addToast('error', 'Error al registrar venta en Supabase', String(err));
      }
    }

    // Descontar inventario
    if (payload.items.length > 0) {
      const updates: { id: string; stock: number }[] = [];
      setProducts((prev) =>
        prev.map((p) => {
          const soldQty = payload.items
            .filter((it) => it.product_id === p.id)
            .reduce((sum, it) => sum + it.quantity, 0);
          if (soldQty > 0) {
            const nextStock = Math.max(0, p.stock - soldQty);
            updates.push({ id: p.id, stock: nextStock });
            return { ...p, stock: nextStock };
          }
          return p;
        }),
      );
      if (dataSource === 'supabase') {
        for (const u of updates) {
          await dbUpdateProductStock(u.id, u.stock).catch(() => {});
        }
      }
    }

    // Sumar puntos y visita al cliente si aplica
    if (payload.customerId) {
      const customer = customers.find((c) => c.id === payload.customerId);
      if (customer) {
        const earnedPoints = Math.floor((total / 100) * settings.points_per_100);
        const updatedCustomer: Customer = {
          ...customer,
          points: customer.points + earnedPoints,
          visits: customer.visits + 1,
          total_spent: Number((customer.total_spent + total).toFixed(2)),
          last_visit: new Date().toISOString(),
        };
        setCustomers((prev) => prev.map((c) => (c.id === customer.id ? updatedCustomer : c)));
        if (dataSource === 'supabase') {
          await dbUpsertCustomer(updatedCustomer).catch(() => {});
        }
      }
    }

    // Liberar mesa y limpiar comanda si se cobró el tiempo de mesa
    if (table && includeTime) {
      await freeTable(table.id);
    } else if (table && payload.items.length > 0) {
      await clearTableOrder(table.id);
    }

    setLastReceipt(sale);
    addToast('success', `Ticket ${sale.ticket_number} cobrado`, `Total: ${settings.currency_symbol}${sale.total.toFixed(2)}`);
    return sale;
  };

  // ---------------------------------------------------------------------------
  // Inventario
  // ---------------------------------------------------------------------------
  const saveProduct = async (product: Product) => {
    const saved = dataSource === 'supabase' ? await dbUpsertProduct(product) : product;
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
    addToast('success', 'Producto guardado', saved.name);
  };

  const deleteProduct = async (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (dataSource === 'supabase') {
      await dbDeleteProduct(id);
    }
    addToast('info', 'Producto eliminado');
  };

  const adjustProductStock = async (id: string, delta: number) => {
    const prod = products.find((p) => p.id === id);
    if (!prod) return;
    const nextStock = Math.max(0, prod.stock + delta);
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock: nextStock } : p)));
    if (dataSource === 'supabase') {
      await dbUpdateProductStock(id, nextStock);
    }
  };

  // ---------------------------------------------------------------------------
  // Clientes
  // ---------------------------------------------------------------------------
  const saveCustomer = async (customer: Customer) => {
    const saved = dataSource === 'supabase' ? await dbUpsertCustomer(customer) : customer;
    setCustomers((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
    addToast('success', 'Cliente guardado', saved.name);
  };

  const deleteCustomer = async (id: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    if (dataSource === 'supabase') {
      await dbDeleteCustomer(id);
    }
    addToast('info', 'Cliente eliminado');
  };

  const redeemPoints = async (customerId: string, pointsToRedeem: number) => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer || pointsToRedeem <= 0 || pointsToRedeem > customer.points) return;
    const updated: Customer = { ...customer, points: customer.points - pointsToRedeem };
    setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
    if (dataSource === 'supabase') {
      await dbUpsertCustomer(updated);
    }
    addToast('success', 'Puntos canjeados', `Se descontaron ${pointsToRedeem} pts a ${customer.name}.`);
  };

  // ---------------------------------------------------------------------------
  // Reservas
  // ---------------------------------------------------------------------------
  const saveReservation = async (reservation: Reservation) => {
    const saved = dataSource === 'supabase' ? await dbUpsertReservation(reservation) : reservation;
    setReservations((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved];
    });
    addToast('success', 'Reserva guardada', saved.title);
  };

  const deleteReservation = async (id: string) => {
    setReservations((prev) => prev.filter((r) => r.id !== id));
    if (dataSource === 'supabase') {
      await dbDeleteReservation(id);
    }
    addToast('info', 'Reserva eliminada');
  };

  // ---------------------------------------------------------------------------
  // Ajustes y Personal
  // ---------------------------------------------------------------------------
  const saveSettings = async (next: AppSettings) => {
    setSettings(next);
    if (dataSource === 'supabase') {
      try {
        await dbSaveSettings(next);
      } catch (err) {
        addToast('error', 'Error al guardar ajustes', String(err));
        return;
      }
    }
    addToast('success', 'Configuración actualizada');
  };

  const saveStaffUser = async (user: StaffUser) => {
    setStaff((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev.map((u) => (u.id === user.id ? user : u)) : [...prev, user];
    });
    if (dataSource === 'supabase') {
      await dbUpsertStaff(user);
    }
    addToast('success', 'Usuario guardado', user.name);
  };

  const deleteStaffUser = async (id: string) => {
    setStaff((prev) => prev.filter((u) => u.id !== id));
    if (dataSource === 'supabase') {
      await dbDeleteStaff(id);
    }
    addToast('info', 'Usuario eliminado');
  };

  const resetDemoData = () => {
    const fresh = resetLocalDemoData();
    applySnapshot(fresh);
    addToast('info', 'Datos demo restaurados', 'Se recargaron mesas, productos y ventas de ejemplo.');
  };

  return (
    <AppContext.Provider
      value={{
        loading,
        dataSource,
        nowMs,
        currentPage,
        setCurrentPage,
        globalSearch,
        setGlobalSearch,
        selectedPosTableId,
        setSelectedPosTableId,
        settings,
        tables,
        products,
        activeOrders,
        customers,
        reservations,
        sales,
        staff,
        toasts,
        lastReceipt,
        setLastReceipt,
        addToast,
        dismissToast,
        refreshData,
        openTableSession,
        reserveTableSlot,
        freeTable,
        saveTable,
        deleteTable,
        addItemToTableOrder,
        updateTableOrderQty,
        clearTableOrder,
        completeCheckout,
        saveProduct,
        deleteProduct,
        adjustProductStock,
        saveCustomer,
        deleteCustomer,
        redeemPoints,
        saveReservation,
        deleteReservation,
        saveSettings,
        saveStaffUser,
        deleteStaffUser,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
