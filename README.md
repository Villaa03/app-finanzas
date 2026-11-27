# Finanzas Personales (Fase 1)

PWA móvil para registrar ingresos, gastos, pagos recurrentes y tarjetas de crédito. Interfaz en español, moneda COP sin decimales y tema oscuro por defecto.

## Requisitos

- Node 22+
- Cuenta de Supabase

## Arrancar

```bash
npm install
cp .env.example .env   # en Windows: copy .env.example .env
# completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env
npm run dev
```

> La app abre sin `.env`: el shell y las pantallas vacías funcionan igual. Solo las funciones que necesitan Supabase quedan desactivadas.

## Base de datos

1. Crea un proyecto en Supabase.
2. Pega `supabase/migrations/0001_init.sql` en el SQL Editor y ejecútalo.
3. Verifica en *Authentication → Policies* que las 8 tablas tienen RLS activo.

La migración:

- Guarda montos como `BIGINT` en centavos (`125000000` = `$1.250.000`).
- Usa `id = auth.uid()` en `profiles` y `user_id = auth.uid()` en el resto.
- Crea el perfil y las categorías base automáticamente al registrar un usuario.
- Añade índices por usuario/fecha para el dashboard y los listados.

## Convenciones

- **Estilos**: Tailwind CSS v4 con tokens en `src/styles/tokens.css`. Un solo archivo define la paleta oscura.
- **Estructura**: `src/features/<feature>/{components,hooks,service.js}`; componentes compartidos en `src/components`.
- **Dinero**: helpers en `src/lib/money.js`; nunca cálculos con `float` en la DB.
- **Supabase**: un único cliente en `src/lib/supabaseClient.js`. `service_role` jamás se usa en el navegador; la seguridad depende de RLS.
- **Commits**: Conventional Commits, una responsabilidad por commit.

## Scripts

| Script | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción + service worker PWA |
| `npm run preview` | Probar el build con la PWA instalable |
| `npm run icons` | Regenerar iconos PNG (`public/icons`) |

Para instalar la PWA en el celular: sirve `dist/` por HTTPS (o `localhost`) con `npm run preview`, abre en Chrome y usa *Añadir a pantalla de inicio*. En producción el host debe redirigir las rutas a `/index.html`.

## Estado de la Fase 1

Incluido: setup Vite/React, Tailwind + tema oscuro, PWA con iconos y offline shell, esquema SQL con RLS, shell con navegación inferior de 5 pestañas, estados vacíos, loaders y diálogo de confirmación reutilizables.

Pendiente para fases siguientes: Auth con email/contraseña, ABM de cuentas y movimientos, recurrentes con próxima fecha, tarjetas y cuotas con interés, presupuestos con alertas, dashboard y reportes.

Nota: `npm audit` reporta avisos *moderate* en dependencias de desarrollo de `vite-plugin-pwa` (glob/minimatch vía workbox-build). No afectan el bundle de la app.
