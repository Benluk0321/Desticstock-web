import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  QrCode,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type {
  ErpRoleKey,
  Product,
  StockAlert,
  Supplier,
  WarehouseOrder,
} from '../types/erp';
import { daysUntilExpiry, isExpiryRisk } from '../utils/erpUtils';
import { ExpiryMonthsChart } from './ExpiryMonthsChart';
import {
  btnOutline,
  btnPrimary,
  btnSecondary,
  EmptyState,
  ExpiryStatusText,
  inputClass,
  StockLevelText,
} from './ErpPrimitives';

export function AlertsScreen({
  role,
  products,
  alerts,
  onRegisterLot,
  onResolveAlert,
  onNotifyStockout,
  onCreateOrder,
}: {
  role: ErpRoleKey;
  products: Product[];
  alerts: StockAlert[];
  onRegisterLot: (prefill?: Product | null) => void;
  onResolveAlert: (alert: StockAlert) => void;
  onNotifyStockout: (product: Product) => void;
  onCreateOrder: (product: Product) => void;
}) {
  const [filter, setFilter] = useState<'TODOS' | 'QUIEBRE' | 'FECHA' | 'ALERTAS'>('TODOS');
  const activeCount = alerts.filter((a) => a.status === 'ACTIVA').length;

  const riskyProducts = useMemo(() => {
    return products
      .filter((p) => {
        const low = p.stock <= p.minStock;
        const exp = isExpiryRisk(p.expiry);
        if (filter === 'QUIEBRE') return low;
        if (filter === 'FECHA') return exp;
        if (filter === 'TODOS') return low || exp;
        return false;
      })
      .sort((a, b) => (daysUntilExpiry(a.expiry) ?? 999999) - (daysUntilExpiry(b.expiry) ?? 999999));
  }, [products, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">
            Alertas de Quiebre, Fechas y Control por Lote
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Supervisa vencimientos por mes y responde a quiebres de stock en tiempo real.
          </p>
        </div>
        {(role === 'ADMIN' || role === 'BODEGUERO') && (
          <button type="button" onClick={() => onRegisterLot(null)} className={btnPrimary}>
            <QrCode className="h-4 w-4" />
            Nuevo Lote
          </button>
        )}
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
        {(
          [
            ['TODOS', 'Todo Riesgo'],
            ['QUIEBRE', 'Quiebre Stock'],
            ['FECHA', 'Fecha / Lote'],
            ['ALERTAS', `Alertas (${activeCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === key
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {(filter === 'TODOS' || filter === 'FECHA') && <ExpiryMonthsChart products={products} />}

      {(filter === 'TODOS' || filter === 'ALERTAS') && (
        <section className="space-y-3">
          <h3 className="text-base font-bold text-[var(--rose)]">Alertas Notificadas</h3>
          {!alerts.length ? (
            <EmptyState
              title="Sin alertas registradas"
              subtitle="Las alertas enviadas por Vendedores o Bodega aparecerán aquí."
            />
          ) : (
            <div className="space-y-2.5">
              {alerts.map((a) => {
                const isActive = a.status === 'ACTIVA';
                return (
                  <div
                    key={a.id}
                    className={`space-y-2 rounded-2xl border bg-[var(--surface)] p-4 ${
                      isActive ? 'border-[var(--rose)]/45' : 'border-[var(--emerald)]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-bold text-[var(--text)]">{a.productName}</span>
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isActive ? 'text-[var(--rose)]' : 'text-[var(--emerald)]'
                        }`}
                      >
                        {isActive ? `${a.severity} · ACTIVA` : 'RESUELTA'}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">{a.message}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                      <span className="tabular-nums">
                        Lote: <span className="font-mono">{a.lot || 'S/L'}</span> · Vence:{' '}
                        <span className="font-mono">{a.expiry || 'S/F'}</span> · Por:{' '}
                        {a.reportedByRole}
                      </span>
                      {isActive && (role === 'ADMIN' || role === 'BODEGUERO') && (
                        <button
                          type="button"
                          onClick={() => onResolveAlert(a)}
                          className={`${btnSecondary} px-3 py-1.5 text-xs`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolver
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {filter !== 'ALERTAS' && (
        <section className="space-y-3">
          <h3 className="text-base font-bold text-[var(--text)]">
            Matriz Automática por Fecha de Vencimiento y Lote
          </h3>
          {!riskyProducts.length ? (
            <EmptyState
              title="Sin riesgos en este filtro"
              subtitle="No se detectan lotes próximos a vencer ni quiebres de stock."
            />
          ) : (
            <div className="space-y-2.5">
              {riskyProducts.map((p) => (
                <div
                  key={p.id}
                  className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-[var(--text)]">{p.name}</div>
                      <div className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                        LOT: {p.lot || 'Sin lote'} · {p.location} · Prov: {p.supplier || 'N/A'}
                      </div>
                    </div>
                    <StockLevelText stock={p.stock} minStock={p.minStock} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    <ExpiryStatusText expiry={p.expiry} />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onNotifyStockout(p)}
                        className={`${btnOutline} px-3 py-1.5 text-xs`}
                      >
                        Notificar
                      </button>
                      {(role === 'ADMIN' || role === 'BODEGUERO') && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRegisterLot(p)}
                            className={`${btnOutline} px-3 py-1.5 text-xs`}
                          >
                            Nuevo Lote
                          </button>
                          <button
                            type="button"
                            onClick={() => onCreateOrder(p)}
                            className={`${btnSecondary} px-3 py-1.5 text-xs`}
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Reponer
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function OrdersAndSuppliersScreen({
  role,
  orders,
  suppliers,
  onNewOrder,
  onAdvanceOrder,
  onNewSupplier,
  onDeleteSupplier,
}: {
  role: ErpRoleKey;
  orders: WarehouseOrder[];
  suppliers: Supplier[];
  onNewOrder: () => void;
  onAdvanceOrder: (order: WarehouseOrder) => void;
  onNewSupplier: () => void;
  onDeleteSupplier: (supplier: Supplier) => void;
}) {
  const [tab, setTab] = useState<'ORDENES' | 'PROVEEDORES'>('ORDENES');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setTab('ORDENES')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'ORDENES'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Órdenes Bodega ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('PROVEEDORES')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'PROVEEDORES'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Proveedores ({suppliers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={tab === 'ORDENES' ? onNewOrder : onNewSupplier}
          className={btnPrimary}
        >
          <Plus className="h-4 w-4" />
          {tab === 'ORDENES' ? 'Generar Orden' : 'Nuevo Proveedor'}
        </button>
      </div>

      {tab === 'ORDENES' ? (
        !orders.length ? (
          <EmptyState
            title="Sin órdenes de bodega"
            subtitle="Genera órdenes de reposición, despacho o ajuste de lote para coordinar con compras y rutas."
          />
        ) : (
          <div className="space-y-2.5">
            {orders.map((o) => {
              const statusColor =
                o.status === 'COMPLETADO'
                  ? 'text-[var(--emerald)]'
                  : o.status === 'EN_PROCESO'
                    ? 'text-[var(--indigo)]'
                    : 'text-[var(--amber)]';
              return (
                <div
                  key={o.id}
                  className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-mono text-xs font-bold text-[var(--primary)]">
                      {o.orderCode} · {o.orderType}
                    </span>
                    <span className={`text-xs font-bold ${statusColor}`}>{o.status}</span>
                  </div>
                  <div className="font-bold text-[var(--text)]">{o.productName}</div>
                  <div className="text-xs text-[var(--muted)] tabular-nums">
                    Cantidad: {o.quantity} u. · Lote: {o.lot || 'S/L'} · Destino:{' '}
                    {o.targetDestination || 'Bodega'}
                  </div>
                  {o.notes && <p className="text-xs text-[var(--text-secondary)]">{o.notes}</p>}
                  {o.status !== 'COMPLETADO' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => onAdvanceOrder(o)}
                        className={`${btnSecondary} px-3 py-1.5 text-xs`}
                      >
                        {o.status === 'PENDIENTE' ? 'Iniciar Proceso' : 'Marcar Completada'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : !suppliers.length ? (
        <EmptyState
          title="Sin proveedores registrados"
          subtitle="Agrega distribuidores y laboratorios dentales para agilizar reposiciones."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {suppliers.map((s) => (
            <div
              key={s.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="space-y-1">
                <div className="font-bold text-[var(--text)]">{s.name}</div>
                <div className="text-xs font-semibold text-[var(--primary)]">{s.category}</div>
                <div className="text-xs text-[var(--muted)]">
                  {[s.contact, s.phone].filter(Boolean).join(' · ')}
                </div>
                {s.email && <div className="text-xs text-[var(--muted)]">{s.email}</div>}
              </div>
              {role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => onDeleteSupplier(s)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--rose)]/30 text-[var(--rose)] hover:bg-[var(--rose-bg)]"
                  aria-label={`Eliminar proveedor ${s.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEFAULT_PROMPTS = {
  audit:
    'Analiza mi inventario clínico actual. Identifica los 3 mayores riesgos de quiebre o productos vencidos y sugiéreme un pedido de reabastecimiento con cantidades exactas.',
  info: 'Anestesia Tubocaína 2% c/Epinefrina',
};

export function AiAssistantScreen({ products }: { products: Product[] }) {
  const [mode, setMode] = useState<'audit' | 'info'>('audit');
  const [prompt, setPrompt] = useState(DEFAULT_PROMPTS.audit);
  const [response, setResponse] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleModeChange = (next: 'audit' | 'info') => {
    setMode(next);
    setPrompt(DEFAULT_PROMPTS[next]);
    setResponse(null);
    setError(null);
  };

  const runQuery = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setResponse(null);
    setError(null);
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim(),
          products: products.map((p) => ({
            name: p.name,
            category: p.category,
            stock: p.stock,
            minStock: p.minStock,
            unit: p.unit,
            cost: p.cost,
            price: p.price,
            lot: p.lot,
            expiry: p.expiry,
          })),
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'No se pudo completar el análisis.');
      } else {
        setResponse(data.text || '');
      }
    } catch {
      setError('No se pudo conectar con el servidor de análisis.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[var(--text)]">
          Asistente Clínico y Auditoría IA
        </h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Analiza tu inventario actual ({products.length} SKUs) para detectar quiebres y generar
          propuestas de reposición o fichas clínicas.
        </p>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
        <button
          type="button"
          onClick={() => handleModeChange('audit')}
          className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'audit'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Auditoría de Stock y Quiebres
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('info')}
          className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'info'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Ficha Clínica de Insumo
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">Consulta</span>
          <textarea
            className={inputClass}
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={runQuery}
          disabled={loading || !prompt.trim()}
          className={btnPrimary}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? 'Analizando inventario...' : 'Ejecutar Análisis'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--rose)]/35 bg-[var(--rose-bg)] p-4 text-sm text-[var(--rose)]"
        >
          {error}
        </div>
      )}

      {response && (
        <div className="rounded-2xl border border-[var(--primary)]/30 bg-[var(--surface)] p-5">
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text)]">
            {response}
          </div>
        </div>
      )}
    </div>
  );
}
