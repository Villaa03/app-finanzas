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

> Sin `.env` la app muestra una pantalla de configuración. Es intencional: con Auth y datos por usuario ya no hay modo demo.

## Base de datos

1. Crea un proyecto en Supabase.
2. Pega y ejecuta, en orden, `supabase/migrations/0001_init.sql` y `0002_defaults_and_transfers.sql`.
3. Verifica en *Authentication → Policies* que las 8 tablas tienen RLS activo.

Las migraciones:

- Guardan montos como `BIGINT` en centavos (`125000000` = `$1.250.000`).
- Usan `id = auth.uid()` en `profiles` y `user_id = auth.uid()` en el resto.
- Crean el perfil y las categorías base automáticamente al registrar un usuario.
- Añaden índices por usuario/fecha para el dashboard y los listados.
- La 0002 establece `user_id` por defecto y agrega `cuenta_destino_id` para transferencias.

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

## Estado de la Fase 2

Incluido: Fase 1 + Auth (email/contraseña con confirmación), rutas protegidas, ABM de cuentas con saldo calculado, ABM de movimientos (ingreso, gasto y transferencia entre cuentas) con categorías, filtros y resumen mensual en el inicio.

Pendiente para fases siguientes: recurrentes con próxima fecha, tarjetas y cuotas con interés, presupuestos con alertas y reportes.

Nota: `npm audit` reporta avisos *moderate* en dependencias de desarrollo de `vite-plugin-pwa` (glob/minimatch vía workbox-build). No afectan el bundle de la app.
