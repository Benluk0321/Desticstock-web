# DenticStock ERP Web

Sistema ERP web para clínicas y depósitos dentales, transformado desde el repositorio Android (`Benluk0321/dentistock`) a una aplicación **React + Vite + TypeScript + Tailwind CSS + Express**.

## Funcionalidades principales

- **Control por perfil (4 roles)**: Administrador, Vendedor, Conductor y Bodeguero, con navegación y acciones adaptadas a cada perfil.
- **Panel Ejecutivo e Indicadores**: KPIs en tiempo real, gráfico apilado de estado de stock por categoría (SKUs o unidades, interactivo para filtrar el catálogo) y resumen de rutas y alertas activas.
- **Catálogo de Inventario**: Búsqueda, filtrado por categoría, ajuste rápido de stock, CRUD completo, registro de nuevos lotes, importación/exportación Excel/CSV (`.xlsx`, `.xls`, `.csv`) y exportación de **Reporte PDF Ejecutivo**.
- **Rutas y Logística**: Hoja de ruta maestro-detalle con enlace directo a Google Maps, actualización de estado de entrega, carga de foto comprobante comprimida, paradas manuales y plantilla CSV.
- **Alertas y Caducidad por Lote**: Gráfico mensual de vencimientos próximos, resolución de alertas activas y matriz automática de riesgo por fecha y stock mínimo.
- **Órdenes de Bodega y Proveedores**: Gestión de órdenes de reposición/despacho y directorio de proveedores.
- **Asistente IA Clínico**: Auditoría de stock y generación de fichas clínicas mediante un endpoint seguro en el servidor (`/api/gemini/analyze`).

## Persistencia y configuración

- **Datos locales**: La aplicación inicia con datos de ejemplo y persiste cambios automáticamente en `localStorage` (`denticstock_erp_state_v1` y `denticstock_theme_v1`), lista para usar sin configuración previa.
- **Asistente IA (`GEMINI_API_KEY`)**: Para habilitar las consultas reales de IA, configura el secreto `GEMINI_API_KEY` en el entorno del servidor (ver `.env.example`).

## Scripts

- `npm run dev` — Inicia el servidor Express + Vite en el puerto `3000`.
- `npm run build` — Compila el frontend de producción en `dist/`.
- `npm run start` — Ejecuta el servidor en modo producción.
- `npm run lint` — Verifica los tipos con TypeScript (`tsc --noEmit`).
- `npx --yes tsx --test src/utils/erpUtils.test.ts` — Ejecuta las pruebas unitarias de lógica pura.
