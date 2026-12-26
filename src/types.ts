export type TableStatus = 'disponible' | 'ocupada' | 'reservada' | 'mantenimiento';
export type TableType = 'Pool' | 'Carambola' | 'Snooker' | 'VIP';
export type RateTier = 'base' | 'weekend' | 'vip';
export type ProductCategory = 'Bebidas' | 'Comida' | 'Botanas' | 'Accesorios';
export type CustomerTier = 'Oro' | 'Plata' | 'Bronce' | 'Regular';
export type ReservationType = 'reserva' | 'torneo' | 'vip' | 'evento';
export type ReservationStatus = 'confirmada' | 'pendiente' | 'cancelada' | 'completada';
export type PaymentMethod = 'efectivo' | 'qr';
export type StaffRole = 'Admin' | 'Cajero' | 'Mesero';
export type NavPage =
  | 'dashboard'
  | 'mesas'
  | 'pos'
  | 'inventario'
  | 'reservas'
  | 'clientes'
  | 'reportes'
  | 'ajustes';

export interface AppSettings {
  id: number;
  business_name: string;
  address: string;
  phone: string;
  tax_id: string;
  currency: string;
  currency_symbol: string;
  language: string;
  dark_mode: boolean;
  tax_rate: number;
  rate_base: number;
  rate_weekend: number;
  rate_vip: number;
  receipt_header: string;
  receipt_footer: string;
  points_per_100: number;
}

export interface BilliardTable {
  id: string;
  number: number;
  name: string;
  table_type: TableType;
  status: TableStatus;
  rate_tier: RateTier;
  hourly_rate: number;
  session_started_at: string | null;
  session_customer_id: string | null;
  session_customer_name: string | null;
  session_notes: string | null;
  reserved_for: string | null;
  reserved_at: string | null;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  stock: number;
  min_stock: number;
  purchase_price: number;
  sale_price: number;
  image_url: string;
  active: boolean;
}

export interface ActiveOrderItem {
  id: string;
  table_id: string;
  product_id: string | null;
  product_name: string;
  category: string;
  quantity: number;
  unit_price: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  tier: CustomerTier;
  points: number;
  visits: number;
  total_spent: number;
  last_visit: string;
  notes: string;
  avatar_color: string;
}

export interface Reservation {
  id: string;
  table_id: string | null;
  table_label: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  title: string;
  reservation_type: ReservationType;
  day_date: string; // YYYY-MM-DD
  start_hour: number; // e.g. 14.5 = 14:30
  duration_hours: number;
  status: ReservationStatus;
  notes: string;
}

export interface SaleItem {
  id: string;
  sale_id?: string;
  product_id: string | null;
  product_name: string;
  category: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  ticket_number: string;
  table_id: string | null;
  table_number: number | null;
  customer_id: string | null;
  customer_name: string;
  sale_type: 'mesa' | 'pos' | 'mixta';
  table_minutes: number;
  table_amount: number;
  items_amount: number;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  total: number;
  payment_method: PaymentMethod;
  notes: string;
  created_at: string;
  items?: SaleItem[];
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  last_login: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
