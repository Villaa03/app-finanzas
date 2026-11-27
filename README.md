# Finanzas Personales

PWA móvil para registrar ingresos, gastos, pagos recurrentes y compras de tarjeta de crédito, con el objetivo de dar claridad sobre las finanzas personales.

- Interfaz en español, moneda COP sin decimales (`$1.250.000`).
- Mobile-first, modo oscuro por defecto, navegación inferior de 5 pestañas.
- React + Vite (JavaScript), Supabase (Auth + Postgres + RLS), Tailwind CSS v4.
- Estado actual: **Fase 3 completada** (pagos recurrentes y tarjetas de crédito).

Para mantener el hilo entre sesiones, lee también [`CONTEXT.md`](./CONTEXT.md): contiene el inventario de decisiones, el modelo de datos y el estado exacto del trabajo.

## Estado de la Fase 3

Incluye la Fase 2 más: altas, ediciones, bajas y pausa/activación de pagos recurrentes con próxima fecha calculada; registro del cobro como movimiento; tarjetas de crédito con cupo, día de corte, día de pago y tasa EA; compras a cuotas con cuota mensual e interés; saldo del ciclo, pago mínimo y cupo disponible calculados; gastos pagados con tarjeta desde Movimientos; próximos cobros en el inicio.

Fórmulas usadas (los saldos se calculan, nunca se almacenan):

- Cuota: `monto * i / (1 - (1+i)^-n)`, o `monto / n` si `i = 0`.
- Saldo del ciclo: compras del ciclo (sin cuotas) + cuotas pendientes.
- Pago mínimo: cuotas pendientes + 5% de las compras del ciclo, topeado al saldo.
- Próxima fecha: derivada de `frecuencia` + `dia_cobro`; semanal usa 1=lunes…7=domingo, quincenal usa el día y día+15, y anual usa el mes de creación.

Pendiente para la Fase 4: presupuestos por categoría con alertas y dashboard/reportes.

## Requisitos

- Node 22+ y npm 11+
- Un proyecto de Supabase

## Arrancar

```bash
npm install
copy .env.example .env        # PowerShell en Windows
# completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env
npm run dev
```

Sin `.env`, la app muestra una pantalla de configuración en lugar del login. Es intencional: desde la Fase 2 todo está detrás de Auth y los datos se filtran por usuario.

## Base de datos

En el SQL Editor de Supabase, ejecuta **en este orden**:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_defaults_and_transfers.sql`

La 0001 crea las 8 tablas, índices, triggers de perfil/categorías base y todas las políticas RLS. La 0002 agrega `user_id` por defecto (`auth.uid()`) y `cuenta_destino_id` en `transactions` para las transferencias.

Detalles importantes:

- Los montos se guardan como `BIGINT` en **centavos**: `125000000` = `$1.250.000`.
- Las tasas se guardan como fracción: `0.24` = 24% EA, `0.02` = 2% mensual.
- RLS: `id = auth.uid()` en `profiles`; `user_id = auth.uid()` en el resto de tablas.
- Al registrar un usuario se crea su `profile` y un set de categorías base.
- `service_role` nunca se usa en el navegador: la seguridad depende de RLS.

## Scripts

| Script | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción + service worker PWA |
| `npm run preview` | Probar el build con la PWA instalable |
| `npm run icons` | Regenerar iconos PNG en `public/icons` |

Para instalar en el celular: sirve `dist/` por HTTPS (o `localhost`) con `npm run preview`, abre en Chrome y elige *Añadir a pantalla de inicio*. En producción el host debe redirigir cualquier ruta a `/index.html` (se usa `BrowserRouter`).

## Estructura

```
src/
  app/ (implícito)      # App.jsx: providers, rutas, lazy-loading
  components/           # Shell, nav, formularios, estados vacíos, loaders, diálogos
  features/
    auth/               # login/signup, guard, sesión
    accounts/           # CRUD de cuentas y cálculo de saldos
    transactions/       # CRUD, categorías, filtros, resumen mensual
    home/               # resumen y próximos cobros
    recurring/          # programación, próxima fecha y pago de cobros
    cards/              # tarjetas, cuotas, saldo del ciclo y pago mínimo
    more/               # ajustes y cerrar sesión
  lib/                  # supabaseClient, money, dates, schedule, queryKeys, helpers
  styles/               # tokens.css (paleta) y base.css (reset)
supabase/migrations/
scripts/generate-icons.mjs
```

Cada feature sigue `service.js` (queries) + `hooks.js` (React Query) + `Page.jsx` (UI). Los servicios no envían `user_id`: la DB lo completa con `auth.uid()`.

## Convenciones

- **Estilos**: Tailwind v4 con tokens centralizados en `src/styles/tokens.css`.
- **Estado remoto**: TanStack Query v5; sin Redux. Claves en `src/lib/queryKeys.js`.
- **Dinero**: `src/lib/money.js` formatea y parsea COP; `Intl` con `style: currency` agrega un espacio tras `$`, por eso el prefijo se arma a mano.
- **Fechas**: `src/lib/dates.js` (formato y presentación) y `src/lib/schedule.js` (cálculos locales de próximas fechas); fechas de DB en `YYYY-MM-DD`.
- **Saldos y tarjetas**: calculados en el cliente desde movimientos y planes; nunca se almacenan.
- **Commits**: Conventional Commits, una responsabilidad por commit.

## Verificación

`npm run build` termina sin errores y genera `manifest.webmanifest`, `sw.js` y los chunks por ruta (el límite de advertencia está en 600 kB porque el SDK de Supabase domina el bundle principal). Se revisó en navegador la redirección `/` → `/acceso` sin errores de consola. Las funciones puras se verificaron con casos de ejemplo: saldos y resumen mensual con transferencia; próximas fechas para distintas frecuencias; cuota con y sin interés; saldo del ciclo y pago mínimo de una tarjeta.

Nota: `npm audit` reporta 4 avisos *moderate* en dependencias de desarrollo de `vite-plugin-pwa` (glob/minimatch vía `workbox-build`). No afectan el bundle de la app.
