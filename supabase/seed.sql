-- ============================================================================
-- Billiards Pro Admin — Datos Iniciales (Seed) para Supabase
-- Ejecuta DESPUÉS de supabase/schema.sql
-- ============================================================================

-- Configuración inicial
insert into public.settings (
  id, business_name, address, phone, tax_id, currency, currency_symbol,
  language, dark_mode, tax_rate, rate_base, rate_weekend, rate_vip,
  receipt_header, receipt_footer, points_per_100
) values (
  1, 'Billiards Pro Admin', 'Av. Insurgentes Sur #482, Col. Roma', '+52 55 4820 1900',
  'BPA-260101-MR8', 'MXN', '$', 'es', true, 0.00, 120.00, 160.00, 220.00,
  '¡Gracias por jugar en Billiards Pro!', '¡Te esperamos pronto! Válido como comprobante interno.', 10
) on conflict (id) do nothing;

-- 12 Mesas de Billar (mismo layout 4x3)
insert into public.billiard_tables (number, name, table_type, status, rate_tier, hourly_rate, session_started_at, session_customer_name, reserved_for, reserved_at) values
  (1, 'Mesa 1', 'Pool', 'disponible', 'base', 120.00, null, null, null, null),
  (2, 'Mesa 2', 'Pool', 'reservada', 'base', 120.00, null, null, 'Juan Pérez', now() + interval '45 minutes'),
  (3, 'Mesa 3', 'Pool', 'reservada', 'base', 120.00, null, null, 'Ana Martínez', now() + interval '1 hour 15 minutes'),
  (4, 'Mesa 4', 'VIP', 'ocupada', 'vip', 220.00, now() - interval '1 hour 45 minutes', 'Carlos Ramírez', null, null),
  (5, 'Mesa 5', 'Pool', 'disponible', 'base', 120.00, null, null, null, null),
  (6, 'Mesa 6', 'Pool', 'ocupada', 'base', 120.00, now() - interval '1 hour 18 minutes', 'Sofía Hernández', null, null),
  (7, 'Mesa 7', 'Carambola', 'disponible', 'weekend', 160.00, null, null, null, null),
  (8, 'Mesa 8', 'Pool', 'disponible', 'base', 120.00, null, null, null, null),
  (9, 'Mesa 9', 'Snooker', 'ocupada', 'vip', 220.00, now() - interval '52 minutes', 'Miguel Ángel', null, null),
  (10, 'Mesa 10', 'Pool', 'ocupada', 'base', 120.00, now() - interval '2 hours 05 minutes', 'Diego Torres', null, null),
  (11, 'Mesa 11', 'VIP', 'ocupada', 'vip', 220.00, now() - interval '35 minutes', 'Valeria Cruz', null, null),
  (12, 'Mesa 12', 'Pool', 'disponible', 'base', 120.00, null, null, null, null)
on conflict (number) do nothing;

-- Productos e Inventario
insert into public.products (name, sku, category, stock, min_stock, purchase_price, sale_price, image_url, active) values
  ('Cerveza Nacional', 'BEB-001', 'Bebidas', 120, 24, 18.00, 45.00, 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400&h=300&fit=crop', true),
  ('Cerveza Artesanal IPA', 'BEB-002', 'Bebidas', 42, 12, 32.00, 75.00, 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400&h=300&fit=crop', true),
  ('Refresco 500ml', 'BEB-003', 'Bebidas', 85, 20, 12.00, 30.00, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&h=300&fit=crop', true),
  ('Agua Mineral', 'BEB-004', 'Bebidas', 64, 15, 8.00, 25.00, 'https://images.unsplash.com/photo-1560023907-5f339617ea30?w=400&h=300&fit=crop', true),
  ('Papas Fritas', 'BOT-001', 'Botanas', 38, 12, 18.00, 55.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&h=300&fit=crop', true),
  ('Alitas BBQ (8 pzas)', 'COM-001', 'Comida', 10, 15, 52.00, 135.00, 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&h=300&fit=crop', true),
  ('Hamburguesa con Queso', 'COM-002', 'Comida', 26, 10, 48.00, 125.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', true),
  ('Nachos Supremos', 'BOT-002', 'Botanas', 22, 10, 34.00, 95.00, 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&h=300&fit=crop', true),
  ('Dedos de Queso', 'BOT-003', 'Botanas', 8, 12, 32.00, 85.00, 'https://images.unsplash.com/photo-1531749668029-2db88e4276c7?w=400&h=300&fit=crop', true),
  ('Tacos de Arrachera', 'COM-003', 'Comida', 30, 10, 45.00, 115.00, 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=400&h=300&fit=crop', true),
  ('Tiza Profesional Azul', 'ACC-001', 'Accesorios', 35, 10, 15.00, 40.00, 'https://images.unsplash.com/photo-1611371805429-8b5c1b2c34ba?w=400&h=300&fit=crop', true),
  ('Guante para Billar', 'ACC-002', 'Accesorios', 6, 8, 45.00, 110.00, 'https://images.unsplash.com/photo-1589726836922-279072d08f4e?w=400&h=300&fit=crop', true);

-- Clientes y Membresías
insert into public.customers (name, phone, email, tier, points, visits, total_spent, last_visit, notes, avatar_color) values
  ('Carlos Ramírez', '55 4120 8832', 'carlos.ramirez@correo.com', 'Oro', 1240, 42, 12400.00, now() - interval '2 hours', 'Prefiere Mesa 4 VIP y cerveza artesanal.', '#eab308'),
  ('Sofía Hernández', '55 8392 1044', 'sofia.hdz@correo.com', 'Plata', 680, 26, 6850.00, now() - interval '1 day', 'Capitán del equipo de liga de los miércoles.', '#0ea5e9'),
  ('Miguel Ángel Torres', '55 2918 4401', 'miguel.torres@correo.com', 'Bronce', 340, 15, 3420.00, now() - interval '3 days', 'Juega snooker los fines de semana.', '#f97316'),
  ('Laura Mendoza', '55 7741 9920', 'laura.mendoza@correo.com', 'Oro', 980, 31, 9860.00, now() - interval '4 days', 'Reserva torneos corporativos mensualmente.', '#10b981'),
  ('Diego Navarro', '55 6120 3385', 'diego.navarro@correo.com', 'Regular', 120, 6, 1250.00, now() - interval '6 days', 'Cliente nuevo referido por Sofía.', '#8b5cf6'),
  ('Valeria Cruz', '55 9012 5567', 'valeria.cruz@correo.com', 'Plata', 510, 19, 5140.00, now() - interval '1 day', 'Mesa favorita: 11 VIP.', '#ec4899');

-- Personal
insert into public.staff_users (name, email, role, active, last_login) values
  ('Alejandro Vega', 'admin@billiardspro.com', 'Admin', true, now()),
  ('Mariana Soto', 'caja@billiardspro.com', 'Cajero', true, now() - interval '2 hours'),
  ('Luis Ortega', 'mesero@billiardspro.com', 'Mesero', true, now() - interval '5 hours')
on conflict (email) do nothing;

-- Reservas de ejemplo para la semana actual
insert into public.reservations (table_label, customer_name, customer_phone, title, reservation_type, day_date, start_hour, duration_hours, status, notes) values
  ('Mesa 3', 'Juan Pérez', '55 1122 3344', 'Reserva — Juan P. (Mesa 3)', 'reserva', current_date, 17.0, 2.0, 'confirmada', 'Llegada puntual.'),
  ('Mesa 8', 'Ana Martínez', '55 2233 4455', 'Reserva — Ana M. (Mesa 8)', 'reserva', current_date, 19.5, 2.0, 'confirmada', 'Cumpleaños, piden alitas.'),
  ('Mesas 1–4', 'Liga Nocturna', '55 9988 7766', 'Torneo de Billar (Mesas 1–4)', 'torneo', current_date + 1, 18.0, 4.0, 'confirmada', '16 jugadores inscritos.'),
  ('Mesa 11', 'Grupo VIP', '55 4455 6677', 'Evento VIP (Mesa 11)', 'vip', current_date + 2, 20.0, 3.0, 'confirmada', 'Servicio de botella y botanas.'),
  ('Mesa 4', 'Carlos Ramírez', '55 4120 8832', 'Reserva — Carlos R. (Mesa 4)', 'vip', current_date + 3, 16.0, 2.5, 'pendiente', 'Confirmar una hora antes.');

-- Ventas recientes para poblar gráficas
insert into public.sales (ticket_number, table_number, customer_name, sale_type, table_minutes, table_amount, items_amount, subtotal, tax_rate, tax_amount, total, payment_method, created_at) values
  ('BP-1001', 4, 'Carlos Ramírez', 'mixta', 120, 440.00, 345.00, 785.00, 0.00, 0.00, 910.60, 'qr', now() - interval '1 day'),
  ('BP-1002', 6, 'Sofía Hernández', 'mixta', 90, 180.00, 210.00, 390.00, 16.00, 62.40, 452.40, 'efectivo', now() - interval '1 day'),
  ('BP-1003', null, 'Público General', 'pos', 0, 0.00, 270.00, 270.00, 16.00, 43.20, 313.20, 'efectivo', now() - interval '2 days'),
  ('BP-1004', 9, 'Miguel Ángel Torres', 'mesa', 150, 550.00, 0.00, 550.00, 16.00, 88.00, 638.00, 'qr', now() - interval '3 days'),
  ('BP-1005', 1, 'Laura Mendoza', 'mixta', 180, 360.00, 520.00, 880.00, 16.00, 140.80, 1020.80, 'qr', now() - interval '4 days'),
  ('BP-1006', 11, 'Valeria Cruz', 'mixta', 120, 440.00, 290.00, 730.00, 16.00, 116.80, 846.80, 'qr', now() - interval '5 days'),
  ('BP-1007', 2, 'Diego Navarro', 'mesa', 60, 120.00, 0.00, 120.00, 16.00, 19.20, 139.20, 'efectivo', now() - interval '12 days'),
  ('BP-1008', 4, 'Carlos Ramírez', 'mixta', 180, 660.00, 480.00, 1140.00, 16.00, 182.40, 1322.40, 'qr', now() - interval '28 days'),
  ('BP-1009', 7, 'Laura Mendoza', 'mixta', 120, 320.00, 310.00, 630.00, 16.00, 100.80, 730.80, 'qr', now() - interval '45 days'),
  ('BP-1010', 9, 'Sofía Hernández', 'mixta', 150, 550.00, 420.00, 970.00, 16.00, 155.20, 1125.20, 'qr', now() - interval '75 days');
