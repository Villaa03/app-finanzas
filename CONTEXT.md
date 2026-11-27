# CONTEXT.md — memoria del proyecto

> **Leer esto antes de escribir código en una nueva sesión.** Resume las decisiones, el estado real y lo que falta. README.md es la guía de uso; este archivo es la guía de continuidad.
>
> Última actualización: 2026-11-27 · Estado: **Fases 1–4 completadas + rediseño UX/UI (claro cálido / oscuro opcional) terminado; Fase 5 diferida**.

---

## 1. Objetivo del usuario y reglas no negociables

App móvil de finanzas personales para registrar ingresos, gastos, pagos recurrentes (Spotify, etc.) y compras de tarjeta de crédito, con claridad sobre las finanzas.

- Trabajar **por fases** y **esperar confirmación explícita** antes de pasar a la siguiente. La Fase 4 se autorizó respondiendo «Sí, iniciar Fase 4»; cualquier fase posterior **debe acordarse antes de escribir código**.
- La **Fase 5 quedó explícitamente diferida** («Vamos a dejar la fase 5 para después»); en su lugar el usuario pidió el rediseño UX/UI, que ya está terminado. **No reanudar la Fase 5 sin confirmación nueva.**
- Stack: React + Vite (JavaScript), PWA instalable, Supabase (Auth, Postgres, RLS), CSS moderno, Git con commits pequeños y descriptivos.
- Mobile-first para iPhone y Android, navegación inferior, interfaz en español, COP sin decimales. El requisito original de «modo oscuro por defecto» fue **supersedido**: ahora el default es claro cálido con oscuro opcional.
- UX cuidada: estados vacíos, loaders, confirmaciones antes de borrar.
- Código modular por features y componentes reutilizables.
- **Nunca claves en el código**: solo `.env` (que está en `.gitignore`).
- **Todas las tablas con RLS por usuario**.
- Explicar brevemente cada decisión importante.

## 2. Stack y versiones instaladas

| Paquete | Versión instalada | Uso |
| --- | --- | --- |
| react / react-dom | 19.3.1 | UI |
| react-router-dom | 7.18.7 | Rutas y `BrowserRouter` |
| @supabase/supabase-js | 2.119.2 | Auth + Postgres |
| @tanstack/react-query | 5.108.4 | Caché/estados remotos |
| vite | 8.4.0 | Build |
| @vitejs/plugin-react | 6.3.0 | JSX |
| tailwindcss / @tailwindcss/vite | 4.3.5 | Estilos con `@theme` |
| vite-plugin-pwa | 2.0.0 | Manifest + Workbox |

Node 22.15.1, npm 11.1.0, Git 2.53. No hay backend local ni credenciales reales en el repo.

## 3. Estado de fases

| Fase | Estado | Contenido |
| --- | --- | --- |
| 1 | ✅ | Setup Vite/React, Tailwind, PWA con iconos y offline shell, esquema SQL con RLS, shell con nav inferior de 5 pestañas, componentes de estados vacíos/loader/confirmación. |
| 2 | ✅ | Auth email/contraseña, rutas protegidas, ABM de cuentas con saldo calculado, ABM de movimientos (ingreso/gasto/transferencia) con categorías y filtros, resumen mensual en el inicio, lazy-loading de pantallas. |
| 3 | ✅ | Pagos recurrentes (ABM, pausa/activación, próxima fecha y registro del pago) + tarjetas de crédito (cupo, corte, pago, saldo del ciclo, cuotas con interés, pago mínimo y gasto con tarjeta en Movimientos) + próximos cobros en el inicio. |
| 4 | ✅ | Presupuestos por categoría/mes con ABM, alertas al 80% y por exceso, resumen en el inicio y reportes mensuales (ingresos, gastos, balance, categorías y evolución en 6 meses). |

El usuario pidió este README/CONTEXT antes de la Fase 3, autorizó la Fase 3 con «Ya puedes seguir con la fase 3» y la Fase 4 con «Sí, iniciar Fase 4». Luego pidió dejar la Fase 5 para después y hacer el **rediseño UX/UI**: «implementa un diseño cálido y fácil de utilizar para el usuario», con «el claro cálido [...] pero con la posibilidad de poner un modo oscuro si el usuario lo desea». El rediseño está terminado. **No hay una Fase 5 autorizada.**

## 4. Decisiones acumuladas

| Decisión | Justificación | Dónde |
| --- | --- | --- |
| Tailwind v4 con tokens en un solo archivo | Consistencia mobile-first y paleta centralizada; evita CSS Modules boilerplate. | `src/styles/tokens.css`, `vite.config.js` |
| Montos `BIGINT` en centavos | Evita errores de punto flotante en cuotas/interés; COP se muestra sin decimales. | Migraciones, `src/lib/money.js` |
| Formato `$1.250.000` armado a mano | `Intl` con `style: currency` inserta un espacio después de `$` en Chromium. | `src/lib/money.js` |
| TanStack Query, sin Redux | Cache, loaders, errores e invalidación simple. | `src/App.jsx`, `*/hooks.js` |
| Nav inferior de 5 pestañas | Inicio, Movimientos, Recurrentes, Tarjetas, Más. Confirmado por el usuario. | `src/components/BottomNav.jsx` |
| Claro cálido por defecto + oscuro cálido opcional | El usuario eligió el claro cálido y pidió poder cambiar al oscuro. La paleta usa crema/marfil/terracota y carbón/ámbar. | `src/styles/tokens.css`, `ThemeToggle.jsx` |
| Tokens `@theme inline` sobre `--app-*` | Las utilidades de Tailwind resuelven la variable del tema activo; `data-theme="dark"` en `<html>` cambia toda la app sin recargar. Se añadió `--color-on-accent` para contraste correcto en ambos temas. | `src/styles/tokens.css`, `src/styles/base.css` |
| Preferencia persistida en `localStorage` (`finanzas-theme`) + script pre-paint en `index.html` | Respeta la elección entre sesiones y evita el flash de tema claro al arrancar en oscuro. | `ThemeContext.jsx`, `index.html` |
| Toggle compacto en TopBar + control segmentado en Más | Acceso rápido desde cualquier pantalla y preferencia visible en Ajustes. | `ThemeToggle.jsx`, `TopBar.jsx`, `MorePage.jsx` |
| Detalles iOS/Android: inputs de 16 px, safe-area, `viewport-fit=cover`, `theme-color` dinámico, grabber en `Sheet` | Evita auto-zoom en Safari, respeta el notch y hace las hojas y la navegación más naturales en móvil. | `base.css`, `index.html`, `Sheet.jsx`, `BottomNav.jsx` |
| PWA con `vite-plugin-pwa`, icons generados por script | Instalable y offline shell sin dependencia de imagen externa; paleta regenerada a crema/terracota. | `vite.config.js`, `scripts/generate-icons.mjs` |
| Un único cliente Supabase; nunca `service_role` | La anon key es pública; la seguridad la da RLS. | `src/lib/supabaseClient.js` |
| Sin `.env` → pantalla de configuración | Ya no hay modo demo porque todo está protegido por usuario. | `src/components/SetupNotice.jsx`, `AuthGuard.jsx` |
| `profiles` usa `id = auth.uid()` | El modelo del usuario no tiene `user_id` en profiles. | `0001_init.sql` |
| `user_id` con default `auth.uid()` | Los servicios no envían el usuario; menos errores. | `0002_defaults_and_transfers.sql` |
| `cuenta_destino_id` en `transactions` | El modelo original solo tenía una cuenta; sin esto no se puede calcular una transferencia. | `0002_defaults_and_transfers.sql` |
| Transferencia = una fila con origen y destino | Evita duplicar filas o inventar vínculos por nota. | `balances.js`, `TransactionsPage.jsx` |
| Saldo calculado, no almacenado | `saldo_inicial + ingresos − gastos − salientes + entrantes`. | `src/features/accounts/balances.js` |
| Lazy-loading por ruta | Reduce el chunk inicial; el SDK de Supabase sigue dominando el bundle principal. | `src/App.jsx`, `vite.config.js` |
| Fechas locales compartidas (`nextMonthlyDate`, `previousMonthlyDate`, `daysUntil`) | Evita desfases por UTC al calcular cortes y próximos cobros. | `src/lib/schedule.js` |
| Próxima fecha derivada, no almacenada | No hay columna de "próximo cobro": se calcula desde `frecuencia` + `dia_cobro` y la fecha del último pago (`recurring_id` en movimientos). Semanal: 1=lunes…7=domingo; quincenal: día y día+15; anual: mes de `created_at`. | `src/features/recurring/schedule.js` |
| Pago recurrente = movimiento con `recurring_id` | El historial queda en `transactions` y la próxima fecha se recalcula sola. | `RecurringPage.jsx`, `HomePage.jsx` |
| Gasto con tarjeta = `card_id` y `account_id = null` | No descuenta saldo bancario; alimenta el saldo del ciclo. | `TransactionsPage.jsx`, `cards/calculations.js` |
| Cuota con interés compuesto | `monto * i / (1 - (1+i)^-n)`; si `i = 0`, `monto / n`. La EA se convierte a mensual equivalente con `(1+EA)^(1/12)-1`. | `src/features/cards/calculations.js` |
| Saldo del ciclo y pago mínimo calculados | Compras del ciclo + cuotas pendientes; mínimo = cuotas pendientes + 5% de compras (tope: saldo). No se guardan. | `src/features/cards/calculations.js` |
| Sin migración nueva en Fase 4 | `budgets` ya existía con RLS y `user_id` por defecto; solo se usa desde la UI. | `0001_init.sql`, `0002_defaults_and_transfers.sql` |
| Gasto de presupuesto = gastos con categoría del mes | Ingresos, transferencias y movimientos sin categoría no consumen el límite; los totales se derivan de `transactions`. | `src/features/budgets/calculations.js` |
| Alerta al 80%, exceso separado | Permite avisar antes de llegar al límite y distinguir el estado `excedido`; no se guarda el estado. | `src/features/budgets/calculations.js`, `HomePage.jsx` |
| `budgets.mes` como primer día del mes | Coincide con el `date` de la DB y simplifica filtrar por `YYYY-MM` con `startsWith`. | `src/lib/dates.js`, `budgets/service.js` |
| Reportes calculados, sin tabla nueva | Agrupa por `category_id` del mes y calcula serie de 6 meses desde los movimientos. | `src/features/reports/calculations.js` |
| `ProgressBar` compartido | Evita duplicar la barra en presupuestos, reportes e inicio. | `src/components/ProgressBar.jsx` |
| Conventional Commits | Una responsabilidad por commit; 33 commits al cierre del rediseño (28 de fases + 4 de UX/UI + 1 de docs). | Historial de Git |

## 5. Modelo de datos real (según el usuario + 2 ajustes)

| Tabla | Columnas |
| --- | --- |
| `profiles` | `id` (FK auth.users), `nombre`, `moneda` (default COP), `created_at` * |
| `accounts` | `id`, `user_id`, `nombre`, `tipo` (efectivo/banco/billetera), `saldo_inicial`, `created_at` * |
| `categories` | `id`, `user_id`, `nombre`, `tipo` (ingreso/gasto), `icono`, `color`, `created_at` *, unique `(user_id, nombre, tipo)` |
| `credit_cards` | `id`, `user_id`, `nombre`, `cupo_total`, `dia_corte`, `dia_pago`, `tasa_ea`, `created_at` * |
| `transactions` | `id`, `user_id`, `tipo` (ingreso/gasto/transferencia), `monto`, `fecha`, `category_id`, `account_id`, `card_id`, `nota`, `recurring_id`, `installment_plan_id`, **`cuenta_destino_id`** (añadida), `created_at` * |
| `recurring_payments` | `id`, `user_id`, `nombre`, `monto`, `frecuencia` (diaria/semanal/quincenal/mensual/anual), `dia_cobro`, `category_id`, `account_id`, `card_id`, `activo`, `created_at` * |
| `installment_plans` | `id`, `user_id`, `card_id`, `descripcion`, `monto_total`, `num_cuotas`, `tasa_mensual`, `fecha_compra`, `created_at` * |
| `budgets` | `id`, `user_id`, `category_id`, `monto_limite`, `mes` (primer día del mes), `created_at` *, unique `(user_id, category_id, mes)` |

`*` columnas agregadas por nosotros para orden/auditoría. FKs: las referencias opcionales usan `on delete set null`; `installment_plans.card_id` y `budgets.category_id` usan `cascade`.

Restricciones de la 0002: una transferencia exige `cuenta_destino_id`, distinta de `account_id`; los no-transferencias no pueden tener destino.

## 6. RLS y datos iniciales

- Todas las tablas tienen RLS habilitado y políticas `select/insert/update/delete` para `authenticated`.
- `profiles`: `id = auth.uid()`; **sin política de delete** (se borra por cascada al eliminar el usuario).
- Resto: `user_id = auth.uid()` con `USING` y `WITH CHECK`.
- `handle_new_user()` (SECURITY DEFINER) crea el perfil al registrar usuario; `seed_default_categories()` inserta 10 categorías base.
- Orden de ejecución de migraciones: **0001 → 0002**.

## 7. Arquitectura y archivos clave

```
src/App.jsx                      providers (Query, Theme, Session), rutas, lazy
src/components/                  AppShell, TopBar, BottomNav, Button, Input,
                                 Select, Sheet, Alert, EmptyState, Loader,
                                 ConfirmDialog, MoneyText, Icon, SetupNotice,
                                 ProgressBar, ThemeToggle
src/features/auth/               AccessPage, AuthGuard, SessionContext, service
src/features/theme/              ThemeContext (provider + useTheme)
src/features/accounts/           AccountsPage, service, hooks, balances
src/features/transactions/       TransactionsPage, service, hooks, stats
src/features/home/HomePage.jsx   saldos, alertas de presupuesto, próximos cobros
src/features/recurring/          RecurringPage, service, hooks, schedule
src/features/cards/              CardsPage, service, hooks, calculations
src/features/budgets/            BudgetsPage, service, hooks, calculations
src/features/reports/            ReportsPage, calculations
src/features/more/               sesión y accesos a herramientas
src/lib/                         supabaseClient, supabaseHelpers, queryKeys,
                                 money, dates, schedule
src/styles/                      tokens.css (paleta clara/oscura), base.css (reset móvil)
supabase/migrations/             0001_init.sql, 0002_defaults_and_transfers.sql
scripts/generate-icons.mjs       genera PNGs en public/icons
```

Patrón por feature: `service.js` (Supabase) → `hooks.js` (React Query) → `Page.jsx` (UI). Los formularios usan `Sheet` en móvil; los borrados usan `ConfirmDialog`.

## 8. Reglas de negocio ya implementadas

- `computeBalances(accounts, transactions)`: `saldo_inicial + ingresos − gastos − transferencias salientes + entrantes`. Probado con caso de transferencia.
- `summarizeMonth(transactions, monthKey)`: totales de ingresos y gastos del mes en curso.
- `parseMoneyToCents` acepta `1250000`, `1.250.000` y `1,250,000` como pesos.
- `todayISO()` y `formatShortDate()` usan zona local; fechas DB en `YYYY-MM-DD`.
- Las categorías del formulario se filtran por `tipo`; las transferencias no usan categoría.
- Validación en UI: monto > 0, cuenta origen obligatoria (o tarjeta en gastos), destino obligatorio y distinto en transferencias.
- Errores de Supabase se mapean a español en `src/features/auth/service.js`.
- Recurrentes: frecuencias diaria/semanal/quincenal/mensual/anual; `dia_cobro` se interpreta según la frecuencia; el cobro puede pausarse sin borrarse.
- Tarjetas: `tasa_ea` y `tasa_mensual` se ingresan como porcentaje y se guardan como fracción; cuotas 1–360.
- `planSummary` cuenta las cuotas pagadas por movimientos con `installment_plan_id` y tipo `gasto`; `cardSummary` excluye esas cuotas de las compras del ciclo para no duplicarlas.
- `cardSummary` devuelve ciclo, saldo, mínimo, cupo disponible, próximos corte/pago, tasa mensual y resumen de planes; todo calculado en el cliente.
- `summarizeBudgets` suma solo gastos con categoría del mes; `budgetStatus` marca `excedido` si gasto > límite y `alerta` desde el 80%.
- `budgets.mes` se envía como `YYYY-MM-01`; los filtros de UI usan `YYYY-MM` con `startsWith`.
- `monthlyReport` calcula ingresos, gastos, balance y agrupación por categoría; `monthlyTrend` devuelve la serie de 6 meses para las barras.
- No se almacenan totales derivados: presupuestos guardan solo `monto_limite`; reportes y alertas se calculan al renderizar.

## 9. Estado de la interfaz

- Tema claro cálido por defecto; alternancia en el botón lunar/solar de la barra superior y en **Más → Preferencias → Apariencia** (segmentado Claro/Oscuro). Se persiste en `finanzas-theme`.
- Barra superior con fecha local, título de la ruta, toggle de tema y avatar con inicial del correo; navegación inferior con estado activo en terracota (claro) o ámbar (oscuro).
- Hojas (`Sheet`) con "grabber" estilo iOS; campos de 16 px; estados vacíos y alertas con iconos y tonos cálidos.
- Pestañas: `/`, `/movimientos`, `/recurrentes`, `/tarjetas`, `/mas` + `/cuentas`, `/presupuestos`, `/reportes` (accesibles desde Más) y `/acceso` (público).
- `AuthGuard`: sin `.env` → SetupNotice; cargando → Loader; sin usuario → `/acceso`; con usuario → shell.
- Inicio: saldo total, ingresos/gastos del mes con link a Reportes, alertas de presupuesto con link a Presupuestos, próximos 3 cobros reales, últimos 4 movimientos.
- Movimientos: filtros por tipo, agrupación por día, editar/borrar; en gastos permite elegir cuenta o tarjeta.
- Recurrentes: lista ordenada por próxima fecha, pausa/activar, registrar pago, ABM en `Sheet` y borrado confirmado.
- Tarjetas: pestañas Tarjetas/Cuotas; tarjetas con barra de uso, saldo, mínimo, cupo y fechas; cuotas con pago individual y ABM.
- Presupuestos: selector de mes (mes pasado, actual y 3 futuros), resumen, alertas, ABM en `Sheet` y borrado confirmado.
- Reportes: selector de 6 meses, tiles de ingresos/gastos/balance/categorías, categorías con barras y evolución mensual.
- Más: sesión (email + cerrar sesión), accesos a Cuentas, Presupuestos y Reportes, preferencia de apariencia; Ajustes/respaldo quedan para la Fase 5 diferida.

## 10. Comandos y verificación

```bash
npm install
copy .env.example .env
npm run dev
npm run build
npm run preview
npm run icons
```

Última verificación: `npm run build` OK (chunk principal ~313 kB, warning limit 600 kB, 35 entradas precacheadas), `/` redirige a `/acceso` sin errores de consola. Tras el rediseño se comprobó en navegador que el tema claro aplica `rgb(246,241,232)` con acento `rgb(180,95,58)` y el oscuro `rgb(23,20,15)` con acento `rgb(230,163,109)`, actualizando `theme-color` a `#17140f`; sin errores de consola. Funciones puras probadas con Node: saldos/resumen mensual con transferencia, próximas fechas de todas las frecuencias, cuota con y sin interés, saldo del ciclo y pago mínimo, presupuesto al 80%/excedido sin contar transferencias, reporte por categoría y serie de 6 meses. El `.env` usado para revisar la UI tenía valores ficticios y **fue eliminado**; no hay secretos en el repo.

**Trampa del entorno**: en este harness el browser tool devuelve 502 para `localhost`/`127.0.0.1`. Para revisar la UI, iniciar Vite con `npx vite --host 0.0.0.0 --port 5174` y abrir `http://192.168.56.1:5174/`.

## 11. Problemas conocidos

- `npm audit`: 4 avisos *moderate* en deps de desarrollo de `vite-plugin-pwa` (glob/minimatch vía workbox-build). No afectan runtime.
- `BrowserRouter` requiere rewrite a `/index.html` en el host de producción.
- El bundle principal ronda los 310 kB por el SDK de Supabase; se subió `chunkSizeWarningLimit` a 600 con comentario para absorber el resto de fases. Las pantallas ya están divididas por ruta.
- Supabase puede exigir confirmación de correo al crear cuenta; `signUp` devuelve `needsConfirmation` y la UI lo avisa.

## 12. Checklist para reanudar

1. **No iniciar trabajo adicional sin confirmación del usuario.** La Fase 5 está diferida; si se retoma, acordar alcance primero.
2. Confirmar que las migraciones 0001 y 0002 están ejecutadas en su proyecto Supabase (ni la Fase 4 ni el rediseño añadieron esquema).
3. Para cualquier cambio visual, modificar solo `--app-*` en `tokens.css`; no fijar colores en componentes. El toggle ya funciona en todo el árbol por `data-theme`.
4. Si se agrega una pantalla de Ajustes (Fase 5), reutilizar `ThemeToggle` y no duplicar la preferencia de tema.
5. Para cambios futuros en presupuestos, recordar que `budgets.mes` es `YYYY-MM-01` y que los totales se calculan desde `transactions`, nunca se almacenan.
6. Si se amplían los reportes, reutilizar `monthlyReport`/`monthlyTrend` y el selector de meses en vez de crear nuevas tablas.
7. Mantener el patrón `service.js` + `hooks.js` + `Page.jsx`, nuevos commits pequeños y docs actualizados al final de cada fase.

## 13. Historial de commits

```
71746b4 feat(pwa): regenerate icons with warm terracotta palette
5063e07 refactor(ui): warm up shared components for mobile
1e33572 feat(theme): add appearance toggle in top bar and More page
ee54410 feat(theme): add warm light palette with optional dark theme
d523397 docs: update README and context for phase 4
19282f2 feat(dashboard): show budget alerts and report link on home
d4bd29f feat(reports): add monthly category and trend report
584b8a4 refactor(ui): share progress bar between budgets and reports
c559150 feat(budgets): add monthly budget screen with alerts
f3542ec feat(budgets): add category limits with alert calculations
d04baf1 docs: update README and context for phase 3
34c2ed6 feat(dashboard): show upcoming recurring charges on home
7a756dc feat(transactions): allow expenses funded by credit card
2af7281 feat(cards): add card and installment CRUD with cycle balance calculations
d16240d feat(recurring): add schedules, next charge dates and payment registration
cd075eb perf: lazy-load feature screens and tune chunk warning
15c6fe7 fix: accept COP thousands separators and document phase 2
adc115d feat(dashboard): show real balances, totals and linked account management
b256baa feat(transactions): add income, expense and transfer CRUD with filters
d6ab4ae feat(accounts): add account CRUD with computed balances
60261c0 feat(auth): add email/password access and protected routes
7f2cdbb feat: add form inputs, bottom sheet and feedback components
9764ac1 feat(db): default user_id to auth.uid and support transfers
af540c5 fix: format COP without space after currency symbol
ee41a20 docs: add setup, database and conventions guide
dd408ab feat: add app shell with bottom navigation and reusable UI states
aef42b6 feat(db): add initial schema with RLS policies for all tables
953fab6 feat: add Supabase client, env template and COP money helpers
6edfa1c feat: make app installable as a PWA with offline shell
ce55c9c style: add Tailwind v4 design tokens and dark base styles
9d08980 chore: scaffold React + Vite project
```

Al actualizar este documento, hacerlo en el último commit de cada fase para que siempre refleje el estado real.
