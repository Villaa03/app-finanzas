# CONTEXT.md — memoria del proyecto

> **Leer esto antes de escribir código en una nueva sesión.** Resume las decisiones, el estado real y lo que falta. README.md es la guía de uso; este archivo es la guía de continuidad.
>
> Última actualización: 2026-11-27 · Estado: **Fases 1 y 2 completadas, Fase 3 no iniciada**.

---

## 1. Objetivo del usuario y reglas no negociables

App móvil de finanzas personales para registrar ingresos, gastos, pagos recurrentes (Spotify, etc.) y compras de tarjeta de crédito, con claridad sobre las finanzas.

- Trabajar **por fases** y **esperar confirmación explícita** antes de pasar a la siguiente. El usuario descartó la última pregunta de alcance de la Fase 3: **no iniciarla sin volver a preguntar**.
- Stack: React + Vite (JavaScript), PWA instalable, Supabase (Auth, Postgres, RLS), CSS moderno, Git con commits pequeños y descriptivos.
- Mobile-first, modo oscuro, navegación inferior, interfaz en español, COP sin decimales.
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
| 1 | ✅ | Setup Vite/React, Tailwind + tema oscuro, PWA con iconos y offline shell, esquema SQL con RLS, shell con nav inferior de 5 pestañas, componentes de estados vacíos/loader/confirmación. |
| 2 | ✅ | Auth email/contraseña, rutas protegidas, ABM de cuentas con saldo calculado, ABM de movimientos (ingreso/gasto/transferencia) con categorías y filtros, resumen mensual en el inicio, lazy-loading de pantallas. |
| 3 | ⏸ **Pendiente de confirmación** | Propuesta: pagos recurrentes con próxima fecha de cobro + tarjetas de crédito (cupo, corte, pago, saldo del ciclo, cuotas con interés, pago mínimo). |
| 4 | ⏸ Pendiente | Presupuestos por categoría con alertas y dashboard/reportes. |

El usuario pidió explícitamente este README/CONTEXT **antes** de la Fase 3. No hay autorización para empezar Fase 3 todavía.

## 4. Decisiones acumuladas

| Decisión | Justificación | Dónde |
| --- | --- | --- |
| Tailwind v4 con tokens en un solo archivo | Consistencia mobile-first y tema oscuro centralizado; evita CSS Modules boilerplate. | `src/styles/tokens.css`, `vite.config.js` |
| Montos `BIGINT` en centavos | Evita errores de punto flotante en cuotas/interés; COP se muestra sin decimales. | Migraciones, `src/lib/money.js` |
| Formato `$1.250.000` armado a mano | `Intl` con `style: currency` inserta un espacio después de `$` en Chromium. | `src/lib/money.js` |
| TanStack Query, sin Redux | Cache, loaders, errores e invalidación simple. | `src/App.jsx`, `*/hooks.js` |
| Nav inferior de 5 pestañas | Inicio, Movimientos, Recurrentes, Tarjetas, Más. Confirmado por el usuario. | `src/components/BottomNav.jsx` |
| Dark mode fijo, sin toggle | Menos superficie; tokens listos para agregarlo después. | `src/styles/base.css` |
| PWA con `vite-plugin-pwa`, icons generados por script | Instalable y offline shell sin dependencia de imagen externa. | `vite.config.js`, `scripts/generate-icons.mjs` |
| Un único cliente Supabase; nunca `service_role` | La anon key es pública; la seguridad la da RLS. | `src/lib/supabaseClient.js` |
| Sin `.env` → pantalla de configuración | Ya no hay modo demo porque todo está protegido por usuario. | `src/components/SetupNotice.jsx`, `AuthGuard.jsx` |
| `profiles` usa `id = auth.uid()` | El modelo del usuario no tiene `user_id` en profiles. | `0001_init.sql` |
| `user_id` con default `auth.uid()` | Los servicios no envían el usuario; menos errores. | `0002_defaults_and_transfers.sql` |
| `cuenta_destino_id` en `transactions` | El modelo original solo tenía una cuenta; sin esto no se puede calcular una transferencia. | `0002_defaults_and_transfers.sql` |
| Transferencia = una fila con origen y destino | Evita duplicar filas o inventar vínculos por nota. | `balances.js`, `TransactionsPage.jsx` |
| Saldo calculado, no almacenado | `saldo_inicial + ingresos − gastos − salientes + entrantes`. | `src/features/accounts/balances.js` |
| Lazy-loading por ruta | Reduce el chunk inicial; el SDK de Supabase sigue dominando el bundle principal. | `src/App.jsx`, `vite.config.js` |
| Conventional Commits | Una responsabilidad por commit; 17 commits actuales. | Historial de Git |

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
src/App.jsx                      providers, rutas protegidas, Suspense/lazy
src/components/                  AppShell, TopBar, BottomNav, Button, Input,
                                 Select, Sheet, Alert, EmptyState, Loader,
                                 ConfirmDialog, MoneyText, Icon, SetupNotice
src/features/auth/               AccessPage, AuthGuard, SessionContext, service
src/features/accounts/           AccountsPage, service, hooks, balances
src/features/transactions/       TransactionsPage, service, hooks, stats
src/features/home/HomePage.jsx   dashboard con datos reales
src/features/{recurring,cards,more}/  pantallas placeholder para fases futuras
src/lib/                         supabaseClient, supabaseHelpers, queryKeys,
                                 money, dates
src/styles/                      tokens.css, base.css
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
- Validación en UI: monto > 0, cuenta origen obligatoria, destino obligatorio y distinto.
- Errores de Supabase se mapean a español en `src/features/auth/service.js`.

## 9. Estado de la interfaz

- Pestañas: `/`, `/movimientos`, `/recurrentes`, `/tarjetas`, `/mas` + `/cuentas` (accesible desde Más) y `/acceso` (público).
- `AuthGuard`: sin `.env` → SetupNotice; cargando → Loader; sin usuario → `/acceso`; con usuario → shell.
- Inicio: saldo total, ingresos/gastos del mes, próximos cobros (vacío), últimos 4 movimientos.
- Movimientos: filtros por tipo, agrupación por día, editar/borrar.
- Recurrentes y Tarjetas: `EmptyState` con texto de "próximamente".
- Más: sesión (email + cerrar sesión), acceso a Cuentas, lista de "Por venir".

## 10. Comandos y verificación

```bash
npm install
copy .env.example .env
npm run dev
npm run build
npm run preview
npm run icons
```

Última verificación: `npm run build` OK (chunk principal ~517 kB, 27 entradas precacheadas), `/` redirige a `/acceso` sin errores de consola. Árbol Git limpio. El `.env` usado para revisar la UI tenía valores ficticios y **fue eliminado**; no hay secretos en el repo.

**Trampa del entorno**: en este harness el browser tool devuelve 502 para `localhost`/`127.0.0.1`. Para revisar la UI, iniciar Vite con `npx vite --host 0.0.0.0 --port 5174` y abrir `http://192.168.56.1:5174/`.

## 11. Problemas conocidos

- `npm audit`: 4 avisos *moderate* en deps de desarrollo de `vite-plugin-pwa` (glob/minimatch vía workbox-build). No afectan runtime.
- `BrowserRouter` requiere rewrite a `/index.html` en el host de producción.
- El bundle principal supera 500 kB por el SDK de Supabase; se subió `chunkSizeWarningLimit` a 600 con comentario. Las pantallas ya están divididas por ruta.
- Supabase puede exigir confirmación de correo al crear cuenta; `signUp` devuelve `needsConfirmation` y la UI lo avisa.

## 12. Checklist para reanudar

1. **Preguntar al usuario qué alcance quiere para la Fase 3** (propuesta: recurrentes + tarjetas). No asumir.
2. Confirmar que las migraciones 0001 y 0002 están ejecutadas en su proyecto Supabase.
3. Para recurrentes: derivar próxima fecha de cobro desde `frecuencia` + `dia_cobro` (no hay columna de fecha próxima). Definir cómo tratar frecuencias semanal/anual con `dia_cobro` 1–31.
4. Para tarjetas: decidir fórmula de cuotas con `tasa_mensual` del plan y `tasa_ea` de la tarjeta; saldo del ciclo y pago mínimo se calculan desde `transactions` + `installment_plans` + `credit_cards`, no se almacenan.
5. Conectar las pestañas `Recurrentes` y `Tarjetas` (hoy son `EmptyState`).
6. Mantener el patrón `service.js` + `hooks.js` + `Page.jsx`, nuevos commits pequeños y docs actualizados al final.

## 13. Historial de commits

```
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
