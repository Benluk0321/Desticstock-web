import { useMemo, useState } from 'react';
import {
  Bell,
  Download,
  FileText,
  Minus,
  Pencil,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  Upload,
} from 'lucide-react';
import { roleInfo, type ErpRoleKey, type Product, type RouteStop, type StockAlert, type WarehouseOrder } from '../types/erp';
import { evaluateExpiry, formatClp, isExpiryRisk } from '../utils/erpUtils';
import { StockCategoryChart } from './StockCategoryChart';
import {
  btnOutline,
  btnPrimary,
  btnSecondary,
  EmptyState,
  ExpiryStatusText,
  inputClass,
  RouteStatusText,
  StockLevelText,
} from './ErpPrimitives';

export function DashboardScreen({
  role,
  products,
  routeStops,
  alerts,
  orders,
  onAddProduct,
  onRegisterLot,
  onImportProducts,
  onExportProducts,
  onExportPdf,
  onImportRoutes,
  onOpenRoutes,
  onOpenAlerts,
  onOpenCategory,
  onNotifyStockout,
  onAdjustStock,
  onCreateOrder,
}: {
  role: ErpRoleKey;
  products: Product[];
  routeStops: RouteStop[];
  alerts: StockAlert[];
  orders: WarehouseOrder[];
  onAddProduct: () => void;
  onRegisterLot: (p?: Product | null) => void;
  onImportProducts: () => void;
  onExportProducts: () => void;
  onExportPdf: () => void;
  onImportRoutes: () => void;
  onOpenRoutes: () => void;
  onOpenAlerts: () => void;
  onOpenCategory: (category: string) => void;
  onNotifyStockout: (product: Product) => void;
  onAdjustStock: (product: Product, delta: number) => void;
  onCreateOrder: (product: Product) => void;
}) {
  const info = roleInfo(role);
  const lowStock = products.filter((p) => p.stock <= p.minStock);
  const expRisk = products.filter((p) => isExpiryRisk(p.expiry));
  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVA');
  const delivered = routeStops.filter((s) => s.status === 'ENTREGADO').length;
  const openOrders = orders.filter((o) => o.status !== 'COMPLETADO').length;
  const totalValue = products.reduce((acc, p) => acc + p.stock * p.price, 0);
  const priorityWarehouse = useMemo(() => {
    const seen = new Set<string>();
    return [...lowStock, ...expRisk].filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [lowStock, expRisk]);

  return (
    <div className="space-y-6">
      <section className="hero-gradient rounded-2xl p-5 text-white sm:p-6">
        <h2 className="text-2xl font-extrabold tracking-tight">Panel {info.label}</h2>
        <p className="mt-1 max-w-2xl text-sm text-white/90">{info.subtitle}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(role === 'ADMIN' || role === 'BODEGUERO') && (
            <>
              <button
                type="button"
                onClick={onAddProduct}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#074f54] transition-opacity hover:opacity-95 sm:px-3.5 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Nuevo Producto
              </button>
              <button
                type="button"
                onClick={() => onRegisterLot(null)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:px-3.5 sm:text-sm"
              >
                <QrCode className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Registrar Lote
              </button>
              <button
                type="button"
                onClick={onImportProducts}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:px-3.5 sm:text-sm"
              >
                <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Cargar Excel
              </button>
              <button
                type="button"
                onClick={onExportProducts}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:px-3.5 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Exportar
              </button>
            </>
          )}
          {role === 'ADMIN' && (
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:px-3.5 sm:text-sm"
            >
              <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              PDF
            </button>
          )}
          {(role === 'ADMIN' || role === 'CONDUCTOR') && (
            <button
              type="button"
              onClick={onImportRoutes}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:px-3.5 sm:text-sm"
            >
              <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Subir Ruta
            </button>
          )}
          <button
            type="button"
            onClick={onOpenRoutes}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-white/30 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/12 sm:px-3.5 sm:text-sm"
          >
            Ver Rutas ({routeStops.length})
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          title="SKUs en Catálogo"
          value={String(products.length)}
          sub={formatClp(totalValue)}
          subColor="text-[var(--primary)]"
        />
        <KpiCard
          title="Posible Quiebre Stock"
          value={String(lowStock.length)}
          sub={`${activeAlerts.length} alertas activas`}
          subColor={lowStock.length ? 'text-[var(--rose)]' : 'text-[var(--emerald)]'}
        />
        <KpiCard
          title="Riesgo Fecha / Lote"
          value={String(expRisk.length)}
          sub="Vencidos o < 90 días"
          subColor="text-[var(--amber)]"
        />
        <KpiCard
          title="Entregas en Ruta"
          value={`${delivered}/${routeStops.length}`}
          sub={`${openOrders} órdenes bodega`}
          subColor="text-[var(--indigo)]"
        />
      </section>

      {role === 'ADMIN' && (
        <StockCategoryChart products={products} onCategoryClick={onOpenCategory} />
      )}

      {role === 'VENDEDOR' && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-[var(--text)]">
            Stock, Precios y Descripciones en Tiempo Real
          </h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {products.slice(0, 8).map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-[var(--text)]">{p.name}</div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      {p.category} · {p.unit}
                    </div>
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[var(--primary)]">
                    {formatClp(p.price)}
                  </div>
                </div>
                {p.description && (
                  <p className="text-xs text-[var(--muted)] line-clamp-2">{p.description}</p>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                  <StockLevelText stock={p.stock} minStock={p.minStock} />
                  <button
                    type="button"
                    onClick={() => onNotifyStockout(p)}
                    className={`${btnSecondary} py-1.5 px-3 text-xs`}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Notificar Quiebre
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {role === 'BODEGUERO' && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-[var(--text)]">
            Control de Quiebre por Fecha, Lote y Stock Mínimo
          </h3>
          {!priorityWarehouse.length ? (
            <EmptyState
              title="Bodega sin alertas críticas"
              subtitle="Todos los lotes se encuentran sobre stock mínimo y vigentes."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {priorityWarehouse.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-[var(--text)]">{p.name}</div>
                      <div className="mt-0.5 text-xs text-[var(--muted)]">
                        Lote: <span className="font-mono">{p.lot || 'S/L'}</span> · {p.location}
                      </div>
                    </div>
                    <StockLevelText stock={p.stock} minStock={p.minStock} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    <ExpiryStatusText expiry={p.expiry} />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAdjustStock(p, -1)}
                        className={`${btnOutline} px-2.5 py-1.5 text-xs`}
                        aria-label={`Restar 1 a ${p.name}`}
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustStock(p, 5)}
                        className={`${btnOutline} px-2.5 py-1.5 text-xs`}
                        aria-label={`Sumar 5 a ${p.name}`}
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateOrder(p)}
                        className={`${btnSecondary} px-3 py-1.5 text-xs`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Orden
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[var(--text)]">Entregas y Hoja de Ruta</h3>
          <button type="button" onClick={onOpenRoutes} className={`${btnOutline} py-1.5 px-3 text-xs`}>
            Abrir Ruta
          </button>
        </div>
        {!routeStops.length ? (
          <EmptyState
            title="Sin paradas cargadas"
            subtitle="Sube un archivo Excel (.xlsx o .csv) para gestionar las entregas."
          />
        ) : (
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {routeStops.slice(0, 4).map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[var(--text)]">
                    #{s.sequence} · {s.clientName}
                  </div>
                  <div className="truncate text-xs text-[var(--muted)]">
                    {s.address} {s.city}
                  </div>
                  <div className="truncate text-xs text-[var(--primary)]">{s.itemsSummary}</div>
                </div>
                <RouteStatusText status={s.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      {activeAlerts.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--rose)]/30 bg-[var(--rose-bg)] px-5 py-4">
          <div>
            <div className="text-sm font-bold text-[var(--rose)]">
              Alertas Activas de Quiebre ({activeAlerts.length})
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Revisa las alertas notificadas y los lotes próximos a vencer.
            </p>
          </div>
          <button type="button" onClick={onOpenAlerts} className={`${btnPrimary} py-1.5 px-3 text-xs`}>
            Gestionar
          </button>
        </section>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  sub,
  subColor,
}: {
  title: string;
  value: string;
  sub: string;
  subColor: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="text-[11px] font-semibold text-[var(--muted)] sm:text-xs">{title}</div>
      <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--text)] sm:mt-2 sm:text-3xl">
        {value}
      </div>
      <div className={`mt-1 truncate text-[11px] font-semibold tabular-nums sm:text-xs ${subColor}`}>
        {sub}
      </div>
    </div>
  );
}

export function InventoryScreen({
  role,
  products,
  selectedCategory,
  onSelectCategory,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onRegisterLot,
  onImportExcel,
  onExportExcel,
  onExportPdf,
  onAdjustStock,
  onNotifyStockout,
  onCreateOrder,
}: {
  role: ErpRoleKey;
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onAddProduct: () => void;
  onEditProduct: (p: Product) => void;
  onDeleteProduct: (p: Product) => void;
  onRegisterLot: () => void;
  onImportExcel: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onAdjustStock: (p: Product, delta: number) => void;
  onNotifyStockout: (p: Product) => void;
  onCreateOrder: (p: Product) => void;
}) {
  const [search, setSearch] = useState('');
  const canEdit = role === 'ADMIN' || role === 'BODEGUERO';
  const canDelete = role === 'ADMIN';

  const categories = useMemo(
    () => [
      'Todas',
      ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'es')
      ),
    ],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'Todas' || p.category === selectedCategory;
      const matchQ =
        !q ||
        [p.name, p.description, p.lot, p.supplier].some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
      return matchCat && matchQ;
    });
  }, [products, search, selectedCategory]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Buscar producto, lote, descripción o proveedor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onAddProduct} className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Ingresar Producto
            </button>
            <button type="button" onClick={onRegisterLot} className={btnSecondary}>
              <QrCode className="h-4 w-4" />
              Nuevo Lote
            </button>
            <button type="button" onClick={onImportExcel} className={btnOutline}>
              <Upload className="h-4 w-4" />
              Importar Excel
            </button>
            <button type="button" onClick={onExportExcel} className={btnOutline}>
              <Download className="h-4 w-4" />
              Exportar
            </button>
            {role === 'ADMIN' && (
              <button type="button" onClick={onExportPdf} className={btnSecondary}>
                <FileText className="h-4 w-4" />
                PDF
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === cat
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-text)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <EmptyState
          title="No se encontraron productos"
          subtitle="Ajusta los filtros o agrega un producto manualmente o desde Excel (.xlsx / .csv)."
        />
      ) : (
        <>
          {/* Desktop ERP Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--muted)]">
                  <th className="px-4 py-3">Producto y Descripción</th>
                  <th className="px-4 py-3">Lote / Vence</th>
                  <th className="px-4 py-3 text-right">Precio / Costo</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-[var(--surface-subtle)]/50"
                  >
                    <td className="max-w-md px-4 py-3">
                      <div className="font-semibold text-[var(--text)]">{p.name}</div>
                      {p.description && (
                        <div className="mt-0.5 line-clamp-2 text-xs text-[var(--muted)]">
                          {p.description}
                        </div>
                      )}
                      <div className="mt-1 text-xs text-[var(--primary)]">
                        {p.category} · {p.unit} · {p.location}
                        {p.supplier ? ` · ${p.supplier}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono text-xs text-[var(--text)]">
                        LOT: {p.lot || 'S/L'}
                      </div>
                      <div className="mt-0.5">
                        <ExpiryStatusText expiry={p.expiry} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <div className="font-mono font-bold tabular-nums text-[var(--primary)]">
                        {formatClp(p.price)}
                      </div>
                      {canEdit && (
                        <div className="mt-0.5 font-mono text-xs tabular-nums text-[var(--muted)]">
                          Costo: {formatClp(p.cost)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <StockLevelText stock={p.stock} minStock={p.minStock} />
                      <div className="mt-0.5 text-xs tabular-nums text-[var(--muted)]">
                        Mín: {p.minStock}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1">
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p, -1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                              aria-label={`Restar 1 a ${p.name}`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p, 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                              aria-label={`Sumar 1 a ${p.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditProduct(p)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--primary)] hover:bg-[var(--primary-soft)]"
                              aria-label={`Editar ${p.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--rose)]/30 text-[var(--rose)] hover:bg-[var(--rose-bg)]"
                            aria-label={`Eliminar ${p.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {role === 'VENDEDOR' && (
                          <button
                            type="button"
                            onClick={() => onNotifyStockout(p)}
                            className={`${btnSecondary} px-3 py-1.5 text-xs`}
                          >
                            Alertar
                          </button>
                        )}
                        {role === 'BODEGUERO' && (
                          <button
                            type="button"
                            onClick={() => onCreateOrder(p)}
                            className={`${btnOutline} px-2.5 py-1.5 text-xs`}
                          >
                            Orden
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((p) => {
              const exp = evaluateExpiry(p.expiry);
              return (
                <div
                  key={p.id}
                  className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-[var(--text)]">{p.name}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {p.category} · {p.unit}
                      </div>
                    </div>
                    <div className="font-mono text-sm font-bold tabular-nums text-[var(--primary)]">
                      {formatClp(p.price)}
                    </div>
                  </div>
                  {p.description && <p className="text-xs text-[var(--muted)]">{p.description}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <StockLevelText stock={p.stock} minStock={p.minStock} />
                    <span className="font-mono text-[var(--muted)]">
                      LOT: {p.lot || 'S/L'} · {exp.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] pt-2.5">
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p, -1)}
                          className={`${btnOutline} px-3 py-1.5 text-xs`}
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p, 1)}
                          className={`${btnOutline} px-3 py-1.5 text-xs`}
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditProduct(p)}
                          className={`${btnSecondary} px-3 py-1.5 text-xs`}
                        >
                          Editar
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(p)}
                        className="rounded-xl border border-[var(--rose)]/30 bg-[var(--rose-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--rose)]"
                      >
                        Eliminar
                      </button>
                    )}
                    {role === 'VENDEDOR' && (
                      <button
                        type="button"
                        onClick={() => onNotifyStockout(p)}
                        className={`${btnSecondary} px-3 py-1.5 text-xs`}
                      >
                        Alertar Quiebre
                      </button>
                    )}
                    {role === 'BODEGUERO' && (
                      <button
                        type="button"
                        onClick={() => onCreateOrder(p)}
                        className={`${btnOutline} px-3 py-1.5 text-xs`}
                      >
                        Orden
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
