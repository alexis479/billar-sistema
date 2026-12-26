import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  ActiveOrderItem,
  AppSettings,
  BilliardTable,
  Customer,
  Product,
  Reservation,
  Sale,
  SaleItem,
  StaffUser,
} from '../types';
import {
  defaultSettings,
  seedActiveOrders,
  seedCustomers,
  seedProducts,
  seedReservations,
  seedSales,
  seedStaff,
  seedTables,
} from '../data/seedData';
import { generateId } from '../lib/format';

export interface AppDataSnapshot {
  settings: AppSettings;
  tables: BilliardTable[];
  products: Product[];
  activeOrders: ActiveOrderItem[];
  customers: Customer[];
  reservations: Reservation[];
  sales: Sale[];
  staff: StaffUser[];
}

const STORAGE_KEY = 'billiards_pro_state_v1';

function loadLocal(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
      if (parsed.tables && parsed.products && parsed.settings) {
        return {
          settings: { ...defaultSettings, ...parsed.settings },
          tables: parsed.tables,
          products: parsed.products,
          activeOrders: parsed.activeOrders || [],
          customers: parsed.customers || [],
          reservations: parsed.reservations || [],
          sales: parsed.sales || [],
          staff: parsed.staff || seedStaff(),
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  const initial: AppDataSnapshot = {
    settings: defaultSettings,
    tables: seedTables(),
    products: seedProducts(),
    activeOrders: seedActiveOrders(),
    customers: seedCustomers(),
    reservations: seedReservations(),
    sales: seedSales(),
    staff: seedStaff(),
  };
  saveLocal(initial);
  return initial;
}

function saveLocal(data: AppDataSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function resetLocalDemoData(): AppDataSnapshot {
  const fresh: AppDataSnapshot = {
    settings: defaultSettings,
    tables: seedTables(),
    products: seedProducts(),
    activeOrders: seedActiveOrders(),
    customers: seedCustomers(),
    reservations: seedReservations(),
    sales: seedSales(),
    staff: seedStaff(),
  };
  saveLocal(fresh);
  return fresh;
}

export function persistLocalSnapshot(data: AppDataSnapshot): void {
  saveLocal(data);
}

export async function testSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      message: 'Variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY no configuradas. Modo Demo local activo.',
    };
  }
  try {
    const { error } = await supabase.from('settings').select('id').limit(1);
    if (error) {
      return { ok: false, message: `Error de Supabase: ${error.message}` };
    }
    return { ok: true, message: 'Conectado correctamente a Supabase PostgreSQL.' };
  } catch (err) {
    return {
      ok: false,
      message: `No se pudo conectar: ${err instanceof Error ? err.message : 'Error desconocido'}`,
    };
  }
}

export async function loadAllData(): Promise<{ data: AppDataSnapshot; source: 'supabase' | 'local' }> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: loadLocal(), source: 'local' };
  }

  try {
    const [
      settingsRes,
      tablesRes,
      productsRes,
      ordersRes,
      customersRes,
      reservationsRes,
      salesRes,
      saleItemsRes,
      staffRes,
    ] = await Promise.all([
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('billiard_tables').select('*').order('number', { ascending: true }),
      supabase.from('products').select('*').order('name', { ascending: true }),
      supabase.from('active_orders').select('*').order('created_at', { ascending: true }),
      supabase.from('customers').select('*').order('total_spent', { ascending: false }),
      supabase.from('reservations').select('*').order('day_date', { ascending: true }),
      supabase.from('sales').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('sale_items').select('*'),
      supabase.from('staff_users').select('*').order('created_at', { ascending: true }),
    ]);

    if (tablesRes.error) {
      throw tablesRes.error;
    }

    const itemsBySale = new Map<string, SaleItem[]>();
    for (const item of (saleItemsRes.data || []) as SaleItem[]) {
      const sid = item.sale_id || '';
      const arr = itemsBySale.get(sid) || [];
      arr.push(item);
      itemsBySale.set(sid, arr);
    }

    const sales: Sale[] = ((salesRes.data || []) as Sale[]).map((s) => ({
      ...s,
      table_amount: Number(s.table_amount),
      items_amount: Number(s.items_amount),
      subtotal: Number(s.subtotal),
      tax_rate: Number(s.tax_rate),
      tax_amount: Number(s.tax_amount),
      discount_amount: Number(s.discount_amount),
      total: Number(s.total),
      items: itemsBySale.get(s.id) || [],
    }));

    const tables: BilliardTable[] = ((tablesRes.data || []) as BilliardTable[]).map((t) => ({
      ...t,
      hourly_rate: Number(t.hourly_rate),
    }));

    const products: Product[] = ((productsRes.data || []) as Product[]).map((p) => ({
      ...p,
      purchase_price: Number(p.purchase_price),
      sale_price: Number(p.sale_price),
    }));

    const customers: Customer[] = ((customersRes.data || []) as Customer[]).map((c) => ({
      ...c,
      total_spent: Number(c.total_spent),
    }));

    const activeOrders: ActiveOrderItem[] = ((ordersRes.data || []) as ActiveOrderItem[]).map((o) => ({
      ...o,
      unit_price: Number(o.unit_price),
    }));

    const reservations: Reservation[] = ((reservationsRes.data || []) as Reservation[]).map((r) => ({
      ...r,
      start_hour: Number(r.start_hour),
      duration_hours: Number(r.duration_hours),
    }));

    const rawSettings = settingsRes.data as AppSettings | null;
    const settings: AppSettings = rawSettings
      ? {
          ...defaultSettings,
          ...rawSettings,
          tax_rate: Number(rawSettings.tax_rate),
          rate_base: Number(rawSettings.rate_base),
          rate_weekend: Number(rawSettings.rate_weekend),
          rate_vip: Number(rawSettings.rate_vip),
        }
      : defaultSettings;

    const staff: StaffUser[] = (staffRes.data || []) as StaffUser[];

    return {
      source: 'supabase',
      data: {
        settings,
        tables: tables.length ? tables : seedTables(),
        products,
        activeOrders,
        customers,
        reservations,
        sales,
        staff,
      },
    };
  } catch (err) {
    console.warn('Fallo al cargar Supabase, usando modo local de respaldo:', err);
    return { data: loadLocal(), source: 'local' };
  }
}

// ============================================================================
// Mutaciones con sincronización automática a Supabase (si está conectado)
// ============================================================================

export async function dbSaveSettings(settings: AppSettings): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('settings').upsert(settings);
  if (error) throw error;
}

export async function dbUpsertTable(table: BilliardTable): Promise<BilliardTable> {
  if (!supabase) return table;
  const { data, error } = await supabase
    .from('billiard_tables')
    .upsert(table)
    .select()
    .single();
  if (error) throw error;
  return { ...(data as BilliardTable), hourly_rate: Number((data as BilliardTable).hourly_rate) };
}

export async function dbUpdateTable(id: string, patch: Partial<BilliardTable>): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('billiard_tables').update(patch).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteTable(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('billiard_tables').delete().eq('id', id);
  if (error) throw error;
}

export async function dbUpsertProduct(product: Product): Promise<Product> {
  if (!supabase) return product;
  const payload = { ...product, id: product.id || generateId() };
  const { data, error } = await supabase
    .from('products')
    .upsert(payload)
    .select()
    .single();
  if (error) throw error;
  const p = data as Product;
  return { ...p, purchase_price: Number(p.purchase_price), sale_price: Number(p.sale_price) };
}

export async function dbDeleteProduct(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function dbUpdateProductStock(id: string, stock: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('products').update({ stock: Math.max(0, stock) }).eq('id', id);
  if (error) throw error;
}

export async function dbUpsertOrderItem(item: ActiveOrderItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('active_orders').upsert(item);
  if (error) throw error;
}

export async function dbDeleteOrderItem(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('active_orders').delete().eq('id', id);
  if (error) throw error;
}

export async function dbClearTableOrders(tableId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('active_orders').delete().eq('table_id', tableId);
  if (error) throw error;
}

export async function dbUpsertCustomer(customer: Customer): Promise<Customer> {
  if (!supabase) return customer;
  const { data, error } = await supabase
    .from('customers')
    .upsert(customer)
    .select()
    .single();
  if (error) throw error;
  const c = data as Customer;
  return { ...c, total_spent: Number(c.total_spent) };
}

export async function dbDeleteCustomer(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('customers').delete().eq('id', id);
  if (error) throw error;
}

export async function dbUpsertReservation(res: Reservation): Promise<Reservation> {
  if (!supabase) return res;
  const { data, error } = await supabase
    .from('reservations')
    .upsert(res)
    .select()
    .single();
  if (error) throw error;
  const r = data as Reservation;
  return { ...r, start_hour: Number(r.start_hour), duration_hours: Number(r.duration_hours) };
}

export async function dbDeleteReservation(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('reservations').delete().eq('id', id);
  if (error) throw error;
}

export async function dbInsertSale(sale: Sale): Promise<void> {
  if (!supabase) return;
  const { items, ...saleRow } = sale;
  const { error: saleErr } = await supabase.from('sales').insert(saleRow);
  if (saleErr) throw saleErr;
  if (items && items.length > 0) {
    const { error: itemsErr } = await supabase.from('sale_items').insert(
      items.map((it) => ({
        id: it.id,
        sale_id: sale.id,
        product_id: it.product_id,
        product_name: it.product_name,
        category: it.category,
        quantity: it.quantity,
        unit_price: it.unit_price,
        subtotal: it.subtotal,
      })),
    );
    if (itemsErr) throw itemsErr;
  }
}

export async function dbUpsertStaff(user: StaffUser): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('staff_users').upsert(user);
  if (error) throw error;
}

export async function dbDeleteStaff(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('staff_users').delete().eq('id', id);
  if (error) throw error;
}
