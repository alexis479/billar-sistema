# Billiards Pro Admin — Sistema Web de Billar

Sistema web completo para administración de salón de billar construido con **React + TypeScript + Vite + Tailwind CSS**, base de datos **Supabase (PostgreSQL + Realtime)** y listo para desplegar en **Vercel**.

## Módulos incluidos

1. **Dashboard**: KPIs en tiempo real (ventas del día, ocupación, reservas activas, alertas de stock) + vista en vivo de las 12 mesas.
2. **Control de Mesas**: Tarjetas visuales por estado (`Disponible`, `Ocupada` con cronómetro y costo en vivo, `Reservada`, `Mantenimiento`), apertura rápida, reserva, carga de consumo y cobro con ticket.
3. **Punto de Venta (POS)**: Catálogo de bebidas, comida, botanas y accesorios con fotos, filtro por categoría, comanda ligada a cualquier mesa ocupada o venta rápida en barra, cálculo automático de IVA y cobro con efectivo, tarjeta o transferencia.
4. **Inventario y Productos**: Alta/edición/baja de productos, ajuste rápido de stock, alertas automáticas de bajo stock/agotado y exportación a CSV.
5. **Calendario de Reservas**: Vista semanal interactiva (Lunes–Domingo) con bloques codificados por tipo (`Reserva`, `Torneo`, `VIP`, `Evento`) y creación/edición al hacer clic en cualquier horario.
6. **Clientes y Membresías**: Niveles `Oro`, `Plata`, `Bronce` y `Regular`, acumulación automática de puntos por compra, canje de puntos e historial de visitas/tickets.
7. **Reportes y Estadísticas**: Gráficas interactivas con Recharts (Ingresos por fecha, Ventas por categoría, Tendencia de tickets), tabla de últimas ventas y exportación a CSV.
8. **Ajustes**: Configuración del negocio, moneda, IVA, tarifas (Base / Fin de semana / VIP), gestión de mesas, datos del ticket térmico, usuarios/roles y diagnóstico de conexión a Supabase.

---

## 1. Ejecutar en local

```bash
npm install
npm run dev
```

Si aún no configuras variables de Supabase, el sistema funciona automáticamente en **Modo Demo Local** (guarda todos los cambios en `localStorage`) para que puedas probar todo de inmediato.

---

## 2. Configurar Base de Datos en Supabase

1. Crea un proyecto nuevo en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor › New query**.
3. Copia y ejecuta completo el archivo [`supabase/schema.sql`](./supabase/schema.sql).
4. Copia y ejecuta completo el archivo [`supabase/seed.sql`](./supabase/seed.sql) para cargar las 12 mesas, productos, clientes, reservas y ventas iniciales.
5. Ve a **Project Settings › API** y copia:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
6. Crea un archivo `.env.local` en la raíz del proyecto (puedes copiar `.env.example`):

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
```

7. Reinicia `npm run dev` y verifica en **Ajustes › Supabase / Seguridad** que aparezca **Supabase Conectado**.

> **Nota de seguridad para producción:** El esquema incluye políticas RLS abiertas para agilizar el arranque interno. Si habilitas inicio de sesión con Supabase Auth, actualiza las políticas en `supabase/schema.sql` de `using (true)` a `using (auth.role() = 'authenticated')`.

---

## 3. Desplegar en Vercel

1. Sube este proyecto a un repositorio en **GitHub**, **GitLab** o **Bitbucket**.
2. Entra a [vercel.com](https://vercel.com) › **Add New Project** e importa tu repositorio.
3. Vercel detectará Vite automáticamente (el archivo `vercel.json` ya está incluido).
4. En **Environment Variables**, agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Haz clic en **Deploy**.

---

## Scripts disponibles

- `npm run dev` — servidor de desarrollo en `http://localhost:5173`
- `npm run build` — verificación TypeScript (`tsc -b`) y compilación de producción en `dist/`
- `npm run preview` — vista previa local del build de producción
