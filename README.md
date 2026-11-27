# Finanzas Personales

PWA móvil para registrar ingresos, gastos, pagos recurrentes y compras de tarjeta de crédito, con el objetivo de dar claridad sobre las finanzas personales.

- Interfaz en español, moneda COP sin decimales (`$1.250.000`).
- Mobile-first, tema claro cálido por defecto (con modo oscuro opcional), navegación inferior de 5 pestañas.
- React + Vite (JavaScript), Supabase (Auth + Postgres + RLS), Tailwind CSS v4.
- Estado actual: **Fase 4 completada** (presupuestos por categoría, alertas y reportes).

Para mantener el hilo entre sesiones, lee también [`CONTEXT.md`](./CONTEXT.md): contiene el inventario de decisiones, el modelo de datos y el estado exacto del trabajo.

## Estado de la Fase 4

Incluye todo lo anterior más: presupuestos por categoría y mes con altas/ediciones/bajas, alertas al 80% y al superar el límite, resumen en el inicio; reporte mensual con ingresos, gastos, balance, categorías y evolución de los últimos 6 meses. Accesibles desde **Más** en rutas `/presupuestos` y `/reportes`.

Fórmulas usadas (los saldos se calculan, nunca se almacenan):

- Gasto de un presupuesto: suma de movimientos `gasto` con la misma `category_id` dentro del mes; transferencias e ingresos no cuentan.
- Estado: `excedido` si el gasto supera el límite, `alerta` si llega al 80%, `ok` en caso contrario.
- Balance del reporte: `ingresos - gastos` del mes; porcentaje por categoría = `monto de la categoría / total del mes`.
- Cuota: `monto * i / (1 - (1+i)^-n)`, o `monto / n` si `i = 0`.
- Saldo del ciclo: compras del ciclo (sin cuotas) + cuotas pendientes; pago mínimo: cuotas pendientes + 5% de las compras, topeado al saldo.
- Próxima fecha recurrente: derivada de `frecuencia` + `dia_cobro`; semanal 1=lunes…7=domingo, quincenal día y día+15, anual mes de creación.

La Fase 5 (ajustes y respaldo de datos) está diferida a petición del usuario; en su lugar se hizo el rediseño UX/UI descrito abajo. Cualquier fase posterior se acordará antes de escribir código.

## Diseño y tema

- Paleta cálida: fondo crema (`#f6f1e8`), superficies marfil, acento terracota (`#b45f3a`) y textos marrón oscuro. El modo oscuro usa carbón sepia (`#17140f`) con ámbar suave (`#e6a36d`).
- El tema claro es el default; se cambia desde el botón de la barra superior o desde **Más → Preferencias → Apariencia**. La preferencia se guarda en `localStorage` (`finanzas-theme`) y se aplica antes del primer render para evitar parpadeo.
- Los tokens viven en `src/styles/tokens.css` con `@theme inline` de Tailwind v4: las utilidades (`bg-bg`, `text-on-accent`, `rounded-card`, `shadow-card`) apuntan a variables `--app-*` que se intercambian con `data-theme="dark"` en `<html>`.
- Detalles móviles: campos de 16 px para evitar el auto-zoom de Safari, `viewport-fit=cover`, área segura del iPhone en la barra inferior, `theme-color` acorde al tema, "grabber" estilo iOS en las hojas y estados de foco visibles.
- Los iconos PWA se generan con `npm run icons` desde `scripts/generate-icons.mjs` con la misma paleta cálida.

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

La 0001 crea las 8 tablas, índices, triggers de perfil/categorías base y todas las políticas RLS. La 0002 agrega `user_id` por defecto (`auth.uid()`) y `cuenta_destino_id` en `transactions` para las transferencias. La Fase 4 no añade migración: `budgets` ya estaba en el esquema inicial y su `mes` se guarda como primer día del mes (`2026-11-01`).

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
  components/           # Shell, nav, formularios, estados vacíos, loaders, diálogos, ProgressBar, ThemeToggle
  features/
    auth/               # login/signup, guard, sesión
    theme/              # ThemeProvider persisted + hook useTheme
    accounts/           # CRUD de cuentas y cálculo de saldos
    transactions/       # CRUD, categorías, filtros, resumen mensual
    home/               # resumen, alertas, próximos cobros
    recurring/          # programación, próxima fecha y pago de cobros
    cards/              # tarjetas, cuotas, saldo del ciclo y pago mínimo
    budgets/            # límites por categoría, alertas y service/hooks
    reports/            # reporte mensual y evolución
    more/               # accesos a herramientas y cerrar sesión
  lib/                  # supabaseClient, money, dates, schedule, queryKeys, helpers
  styles/               # tokens.css (paleta clara/oscura) y base.css (reset móvil)
supabase/migrations/
scripts/generate-icons.mjs
```

Cada feature sigue `service.js` (queries) + `hooks.js` (React Query) + `Page.jsx` (UI). Los servicios no envían `user_id`: la DB lo completa con `auth.uid()`.

## Convenciones

- **Estilos**: Tailwind v4 con tokens centralizados en `src/styles/tokens.css`; las utilidades usan `@theme inline` sobre variables `--app-*` para alternar temas sin recargar.
- **Estado remoto**: TanStack Query v5; sin Redux. Claves en `src/lib/queryKeys.js`.
- **Dinero**: `src/lib/money.js` formatea y parsea COP; `Intl` con `style: currency` agrega un espacio tras `$`, por eso el prefijo se arma a mano.
- **Fechas**: `src/lib/dates.js` (formato, meses y presentación) y `src/lib/schedule.js` (cálculos locales de próximas fechas); fechas de DB en `YYYY-MM-DD` y `budgets.mes` en `YYYY-MM-01`.
- **Saldos, tarjetas y presupuestos**: calculados en el cliente desde movimientos, planes y límites; nunca se almacenan totales derivados.
- **Commits**: Conventional Commits, una responsabilidad por commit.

## Verificación

`npm run build` termina sin errores y genera `manifest.webmanifest`, `sw.js` y los chunks por ruta (el límite de advertencia está en 600 kB porque el SDK de Supabase domina el bundle principal). Se revisó en navegador la redirección `/` → `/acceso` sin errores de consola y se comprobó que ambos temas aplican sus colores (`#f6f1e8`/`#b45f3a` y `#17140f`/`#e6a36d`), actualizando `theme-color`. Las funciones puras se verificaron con casos de ejemplo: saldos y resumen mensual con transferencia; próximas fechas por frecuencia; cuota con y sin interés; saldo y mínimo de tarjeta; límite de presupuesto al 80%/excedido sin contar transferencias; reporte por categoría y serie de 6 meses.

Nota: `npm audit` reporta 4 avisos *moderate* en dependencias de desarrollo de `vite-plugin-pwa` (glob/minimatch vía `workbox-build`). No afectan el bundle de la app.
