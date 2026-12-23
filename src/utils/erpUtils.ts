import { ALLOWED_EMAIL_DOMAINS, type ExpiryRiskKey, type Product, type RouteStop } from '../types/erp';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatClp(amount: number): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function parseExpiryDate(raw: string): Date | null {
  const clean = String(raw || '').trim();
  if (!clean) return null;
  let m = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  m = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function daysUntilExpiry(expiry: string): number | null {
  const date = parseExpiryDate(expiry);
  if (!date) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((date.getTime() - todayStart.getTime()) / 86400000);
}

export function evaluateExpiry(expiry: string): { key: ExpiryRiskKey; label: string } {
  const days = daysUntilExpiry(expiry);
  if (days === null) return { key: 'SIN_FECHA', label: 'Sin fecha' };
  if (days < 0) return { key: 'VENCIDO', label: 'Vencido' };
  if (days <= 30) return { key: 'PROXIMO_30', label: 'Vence < 30 días' };
  if (days <= 90) return { key: 'PROXIMO_90', label: 'Vence < 90 días' };
  return { key: 'VIGENTE', label: 'Vigente' };
}

export function isExpiryRisk(expiry: string): boolean {
  const key = evaluateExpiry(expiry).key;
  return key === 'VENCIDO' || key === 'PROXIMO_30' || key === 'PROXIMO_90';
}

export function isAllowedEmail(email: string): boolean {
  const norm = String(email || '').trim().toLowerCase();
  const parts = norm.split('@');
  return (
    parts.length === 2 &&
    parts[0].length > 0 &&
    ALLOWED_EMAIL_DOMAINS.some((domain) => norm.endsWith(domain))
  );
}

export function sanitizeText(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

export function sanitizeInt(value: unknown, min: number, max: number, fallback = 0): number {
  if (value === null || value === undefined || String(value).trim() === '') return fallback;
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeNum(value: unknown, min: number, max: number, fallback = 0): number {
  if (value === null || value === undefined || String(value).trim() === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function mapsUrlForStop(stop: RouteStop): string {
  const dest =
    stop.latitude != null && stop.longitude != null
      ? `${stop.latitude},${stop.longitude}`
      : [stop.address, stop.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

export function isSafeImageSrc(src: string): boolean {
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(src);
}

export function compressImageFileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido.'));
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        const b64 = dataUrl.split(',')[1] || '';
        if (b64.length > 340000) {
          reject(new Error('La imagen es demasiado pesada.'));
        } else {
          resolve(b64);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export interface CategoryStockRow {
  category: string;
  shortCategory: string;
  optimoSkus: number;
  bajoSkus: number;
  sinStockSkus: number;
  optimoUnits: number;
  bajoUnits: number;
  sinStockUnits: number;
  totalSkus: number;
  totalUnits: number;
  riskSkus: number;
  riskPct: number;
}

export function aggregateStockByCategory(products: Product[]): CategoryStockRow[] {
  const map = new Map<string, CategoryStockRow>();
  for (const p of products) {
    const category = p.category.trim() || 'General';
    const stock = Math.max(0, Math.trunc(p.stock || 0));
    const minStock = Math.max(0, Math.trunc(p.minStock || 0));

    if (!map.has(category)) {
      map.set(category, {
        category,
        shortCategory: category.length > 16 ? `${category.slice(0, 14)}…` : category,
        optimoSkus: 0,
        bajoSkus: 0,
        sinStockSkus: 0,
        optimoUnits: 0,
        bajoUnits: 0,
        sinStockUnits: 0,
        totalSkus: 0,
        totalUnits: 0,
        riskSkus: 0,
        riskPct: 0,
      });
    }
    const row = map.get(category)!;
    row.totalSkus += 1;
    row.totalUnits += stock;
    if (stock <= 0) {
      row.sinStockSkus += 1;
      row.riskSkus += 1;
    } else if (stock <= minStock) {
      row.bajoSkus += 1;
      row.bajoUnits += stock;
      row.riskSkus += 1;
    } else {
      row.optimoSkus += 1;
      row.optimoUnits += stock;
    }
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      riskPct: row.totalSkus > 0 ? Math.round((row.riskSkus / row.totalSkus) * 100) : 0,
    }))
    .sort((a, b) => b.riskSkus - a.riskSkus || b.totalSkus - a.totalSkus);
}

const MONTH_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

export interface ExpiryBucket {
  key: string;
  label: string;
  fullLabel: string;
  severity: 'EXPIRED' | 'SOON' | 'MID' | 'LATER';
  lotCount: number;
  unitCount: number;
  items: Array<{
    id: string;
    name: string;
    lot: string;
    expiry: string;
    stock: number;
    location: string;
  }>;
}

export function aggregateLotsByExpiryMonth(
  products: Product[],
  referenceDate = new Date(),
  monthsAhead = 6
): ExpiryBucket[] {
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const baseYear = todayStart.getFullYear();
  const baseMonth = todayStart.getMonth();

  const buckets: ExpiryBucket[] = [
    {
      key: 'EXPIRED',
      label: 'Vencidos',
      fullLabel: 'Lotes ya vencidos',
      severity: 'EXPIRED',
      lotCount: 0,
      unitCount: 0,
      items: [],
    },
  ];

  const monthIndexMap = new Map<string, number>();
  for (let offset = 0; offset < monthsAhead; offset += 1) {
    const d = new Date(baseYear, baseMonth + offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    const label = `${MONTH_SHORT_ES[m]} ${String(y).slice(2)}`;
    const severity = offset <= 1 ? 'SOON' : offset <= 3 ? 'MID' : 'LATER';
    monthIndexMap.set(key, buckets.length);
    buckets.push({
      key,
      label,
      fullLabel: `${MONTH_SHORT_ES[m]} ${y}`,
      severity,
      lotCount: 0,
      unitCount: 0,
      items: [],
    });
  }

  const laterBucket: ExpiryBucket = {
    key: 'LATER_PLUS',
    label: `+${monthsAhead}m`,
    fullLabel: `Más de ${monthsAhead} meses`,
    severity: 'LATER',
    lotCount: 0,
    unitCount: 0,
    items: [],
  };
  buckets.push(laterBucket);

  for (const p of products) {
    const parsed = parseExpiryDate(p.expiry);
    if (!parsed) continue;
    const units = Math.max(0, Math.trunc(p.stock || 0));
    let target: ExpiryBucket;
    if (parsed.getTime() < todayStart.getTime()) {
      target = buckets[0];
    } else {
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
      const idx = monthIndexMap.get(key);
      target = idx !== undefined ? buckets[idx] : laterBucket;
    }
    target.lotCount += 1;
    target.unitCount += units;
    target.items.push({
      id: p.id,
      name: p.name,
      lot: p.lot || 'S/L',
      expiry: p.expiry,
      stock: units,
      location: p.location || 'Bodega',
    });
  }

  for (const b of buckets) {
    b.items.sort((a, z) => a.expiry.localeCompare(z.expiry));
  }

  return buckets;
}
