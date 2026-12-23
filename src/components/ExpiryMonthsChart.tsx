import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { X } from 'lucide-react';
import type { Product } from '../types/erp';
import { aggregateLotsByExpiryMonth, type ExpiryBucket } from '../utils/erpUtils';

interface ExpiryMonthsChartProps {
  products: Product[];
}

function severityColor(severity: ExpiryBucket['severity']): string {
  if (severity === 'EXPIRED') return '#e11d48';
  if (severity === 'SOON') return '#d97706';
  if (severity === 'MID') return '#4f46e5';
  return '#059669';
}

export function ExpiryMonthsChart({ products }: ExpiryMonthsChartProps) {
  const [mode, setMode] = useState<'LOTS' | 'UNITS'>('LOTS');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const buckets = useMemo(() => aggregateLotsByExpiryMonth(products), [products]);
  const totalDated = buckets.reduce((acc, b) => acc + b.lotCount, 0);
  const expiredCount = buckets[0]?.lotCount || 0;
  const soonCount = (buckets[1]?.lotCount || 0) + (buckets[2]?.lotCount || 0);
  const isUnits = mode === 'UNITS';

  const chartData = useMemo(
    () => buckets.map((b) => ({ ...b, value: isUnits ? b.unitCount : b.lotCount })),
    [buckets, isUnits]
  );

  const activeBucket = selectedKey ? buckets.find((b) => b.key === selectedKey) || null : null;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text)]">
            Caducidad de Lotes por Meses Próximos
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Pulsa una barra para inspeccionar los lotes · Vencidos: {expiredCount} · Próx. 2 meses:{' '}
            {soonCount} · Con fecha: {totalDated} lote(s)
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setMode('LOTS')}
            className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'LOTS'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Por Lotes
          </button>
          <button
            type="button"
            onClick={() => setMode('UNITS')}
            className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'UNITS'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Por Unidades
          </button>
        </div>
      </div>

      {!totalDated ? (
        <div className="mt-4 rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          No hay lotes con fecha de caducidad registrada. Usa &ldquo;Nuevo Lote&rdquo; para
          comenzar.
        </div>
      ) : (
        <>
          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 12, left: -14, bottom: 8 }}
                barCategoryGap="20%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(11, 110, 117, 0.08)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as ExpiryBucket;
                    const preview = item.items.slice(0, 4);
                    const remaining = Math.max(0, item.items.length - preview.length);
                    return (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-lg">
                        <div
                          className="font-bold"
                          style={{ color: severityColor(item.severity) }}
                        >
                          {item.fullLabel}
                        </div>
                        <div className="mt-0.5 text-[var(--muted)] tabular-nums">
                          {item.lotCount} lote(s) · {item.unitCount} unidad(es)
                        </div>
                        {preview.length ? (
                          <div className="mt-2 space-y-1">
                            {preview.map((it) => (
                              <div
                                key={`${it.id}-${it.lot}`}
                                className="flex items-center justify-between gap-4"
                              >
                                <span className="truncate max-w-[160px] text-[var(--text)]">
                                  {it.name}
                                </span>
                                <strong className="font-mono tabular-nums text-[var(--muted)]">
                                  {it.expiry}
                                </strong>
                              </div>
                            ))}
                            {remaining > 0 && (
                              <div className="text-[11px] text-[var(--muted)]">
                                +{remaining} lote(s) más…
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1.5 text-[var(--muted)]">Sin lotes por caducar</div>
                        )}
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  name={isUnits ? 'Unidades por caducar' : 'Lotes por caducar'}
                  maxBarSize={48}
                  radius={[8, 8, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    const key = (entry as { key?: string })?.key;
                    if (key) {
                      setSelectedKey((prev) => (prev === key ? null : key));
                    }
                  }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={severityColor(entry.severity)}
                      fillOpacity={selectedKey && selectedKey !== entry.key ? 0.42 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {activeBucket && (
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-[var(--primary)]">
                  {activeBucket.fullLabel} · {activeBucket.lotCount} lote(s) ·{' '}
                  {activeBucket.unitCount} unidad(es)
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                  aria-label="Cerrar detalle"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {activeBucket.items.length ? (
                <div className="mt-3 divide-y divide-[var(--border)]">
                  {activeBucket.items.map((item) => (
                    <div
                      key={`${item.id}-${item.lot}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <span className="text-[var(--text)]">
                        {item.name} · <span className="font-mono text-[var(--muted)]">LOT: {item.lot}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[var(--muted)]">
                        {item.expiry} · {item.stock} u. · {item.location}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--muted)]">Sin lotes en este período.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
