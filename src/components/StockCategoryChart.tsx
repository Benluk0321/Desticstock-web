import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Product } from '../types/erp';
import { aggregateStockByCategory, type CategoryStockRow } from '../utils/erpUtils';

interface StockCategoryChartProps {
  products: Product[];
  onCategoryClick: (category: string) => void;
}

type ChartMode = 'SKUS' | 'UNITS';

interface ChartDatum extends CategoryStockRow {
  optimo: number;
  bajo: number;
  sinStock: number;
}

export function StockCategoryChart({ products, onCategoryClick }: StockCategoryChartProps) {
  const [mode, setMode] = useState<ChartMode>('SKUS');

  const categoriesSummary = useMemo(() => aggregateStockByCategory(products), [products]);
  const isUnits = mode === 'UNITS';

  const chartData: ChartDatum[] = useMemo(
    () =>
      categoriesSummary.map((row) => ({
        ...row,
        optimo: isUnits ? row.optimoUnits : row.optimoSkus,
        bajo: isUnits ? row.bajoUnits : row.bajoSkus,
        sinStock: isUnits ? row.sinStockUnits : row.sinStockSkus,
      })),
    [categoriesSummary, isUnits]
  );

  const sinStockCount = products.filter((p) => p.stock <= 0).length;
  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const optimalCount = products.length - sinStockCount - lowCount;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text)]">
            Estado y Quiebres de Stock por Categoría
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Pulsa una barra para filtrar el catálogo · Óptimo: {optimalCount} SKUs · Stock bajo:{' '}
            {lowCount} SKUs · Sin stock: {sinStockCount} SKUs
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setMode('SKUS')}
            className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'SKUS'
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Por SKUs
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

      {!products.length ? (
        <div className="mt-4 rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          Carga productos manualmente o desde Excel (.xlsx / .csv) para visualizar el estado y
          quiebres por categoría.
        </div>
      ) : (
        <div className="mt-4 h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 14, left: -12, bottom: 26 }}
              barCategoryGap="24%"
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="shortCategory"
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={{ stroke: 'var(--border)' }}
                tickLine={false}
                angle={chartData.length > 5 ? -18 : 0}
                textAnchor={chartData.length > 5 ? 'end' : 'middle'}
                interval={0}
                height={chartData.length > 5 ? 52 : 34}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (dataMax: number) => Math.max(dataMax, 3)]}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(11, 110, 117, 0.08)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as ChartDatum;
                  return (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-lg">
                      <div className="font-bold text-[var(--text)]">{item.category}</div>
                      <div className="mt-0.5 text-[var(--muted)]">
                        {item.totalSkus} SKUs · {item.riskPct}% en riesgo o quiebre
                      </div>
                      <div className="mt-2 space-y-1 tabular-nums">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[var(--emerald)]">Óptimo</span>
                          <strong className="font-mono text-[var(--text)]">
                            {isUnits
                              ? `${item.optimoUnits} u. (${item.optimoSkus} SKU)`
                              : `${item.optimoSkus} SKU`}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[var(--amber)]">Stock bajo</span>
                          <strong className="font-mono text-[var(--text)]">
                            {isUnits
                              ? `${item.bajoUnits} u. (${item.bajoSkus} SKU)`
                              : `${item.bajoSkus} SKU`}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[var(--rose)]">Sin stock</span>
                          <strong className="font-mono text-[var(--text)]">
                            {item.sinStockSkus} SKU
                          </strong>
                        </div>
                      </div>
                      <div className="mt-2 border-t border-[var(--border)] pt-1.5 text-[11px] text-[var(--muted)]">
                        Clic en la barra para filtrar el Catálogo
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                verticalAlign="top"
                height={30}
                wrapperStyle={{ fontSize: '12px', color: 'var(--text)' }}
              />
              <Bar
                dataKey="optimo"
                name={isUnits ? 'Óptimo (unidades)' : 'Óptimo (SKUs)'}
                stackId="stock"
                fill="#059669"
                maxBarSize={52}
                cursor="pointer"
                onClick={(entry) => {
                  const cat = (entry as { category?: string })?.category;
                  if (cat) onCategoryClick(cat);
                }}
              />
              <Bar
                dataKey="bajo"
                name={isUnits ? 'Stock bajo (unidades)' : 'Stock bajo (SKUs)'}
                stackId="stock"
                fill="#d97706"
                maxBarSize={52}
                radius={isUnits ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                cursor="pointer"
                onClick={(entry) => {
                  const cat = (entry as { category?: string })?.category;
                  if (cat) onCategoryClick(cat);
                }}
              />
              {!isUnits && (
                <Bar
                  dataKey="sinStock"
                  name="Sin stock (SKUs)"
                  stackId="stock"
                  fill="#e11d48"
                  maxBarSize={52}
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    const cat = (entry as { category?: string })?.category;
                    if (cat) onCategoryClick(cat);
                  }}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
