import * as XLSX from 'xlsx';
import { ROUTE_STATUSES, type Product, type RouteStatusKey, type RouteStop } from '../types/erp';
import { sanitizeInt, sanitizeNum, sanitizeText, uid } from './erpUtils';

function normalizeHeader(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function parseCsvText(text: string): string[][] {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (!lines.length) return [];

  let delim = ';';
  if (/^sep=/i.test(lines[0])) {
    delim = lines[0].slice(4).trim()[0] || ';';
    lines.shift();
  } else {
    const sample = lines.slice(0, 5).join('\n');
    const semi = (sample.match(/;/g) || []).length;
    const comma = (sample.match(/,/g) || []).length;
    const tab = (sample.match(/\t/g) || []).length;
    delim = tab > semi && tab > comma ? '\t' : comma > semi ? ',' : ';';
  }

  return lines.map((line) => {
    const cols: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delim && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  });
}

async function readSpreadsheetRows(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false });
    return rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []));
  }
  const text = await file.text();
  return parseCsvText(text);
}

function cellByKeywords(row: string[], headers: string[], keywords: string[], fallback = -1): string {
  for (const kw of keywords) {
    const idx = headers.findIndex((h) => h.includes(kw));
    if (idx >= 0) return String(row[idx] ?? '').trim();
  }
  return fallback >= 0 ? String(row[fallback] ?? '').trim() : '';
}

function parseCurrency(raw: string, fallback = 0): number {
  const cleaned = String(raw || '')
    .replace(/clp/gi, '')
    .replace(/[$ ]/g, '')
    .trim();
  if (!cleaned) return fallback;
  const dots = (cleaned.match(/\./g) || []).length;
  const commas = (cleaned.match(/,/g) || []).length;
  let norm = cleaned;
  if (dots > 0 && commas > 0) {
    norm =
      cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (dots > 1 || (dots === 1 && /^\d{1,3}\.\d{3}$/.test(cleaned))) {
    norm = cleaned.replace(/\./g, '');
  } else if (commas > 1) {
    norm = cleaned.replace(/,/g, '');
  } else if (commas === 1) {
    norm = cleaned.replace(',', '.');
  }
  const n = Number(norm);
  return Number.isFinite(n) ? n : fallback;
}

function parseRouteStatus(raw: string): RouteStatusKey {
  const upper = raw.trim().toUpperCase().replace(/\s+/g, '_');
  const match = ROUTE_STATUSES.find((s) => s.key === upper || s.label.toUpperCase() === raw.trim().toUpperCase());
  return match ? match.key : 'PENDIENTE';
}

export async function parseProductsFile(file: File): Promise<Product[]> {
  const rows = await readSpreadsheetRows(file);
  if (!rows.length) throw new Error('El archivo Excel está vacío.');

  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const norm = rows[i].map(normalizeHeader);
    const matches = norm.filter((c) =>
      ['nombre', 'producto', 'material', 'stock', 'precio'].some((k) => c.includes(k))
    ).length;
    if (matches >= 2) {
      headerIdx = i;
      break;
    }
  }

  const headers = rows[headerIdx].map(normalizeHeader);
  const now = Date.now();
  const parsed: Product[] = [];

  for (const row of rows.slice(headerIdx + 1)) {
    if (!row || row.every((c) => !c.trim())) continue;
    const first = normalizeHeader(row.find((c) => c.trim()));
    if (first === 'proveedores' || first === 'suppliers') break;

    const name = cellByKeywords(row, headers, ['nombre', 'producto', 'material', 'insumo', 'item'], 0);
    if (!name || normalizeHeader(name) === 'nombre') continue;

    const cost = parseCurrency(cellByKeywords(row, headers, ['costo', 'compra', 'cost'], 5), 0);
    const price = parseCurrency(
      cellByKeywords(row, headers, ['precio', 'venta', 'pvp', 'price'], 6),
      cost * 1.35
    );

    parsed.push({
      id: uid('prod'),
      name: sanitizeText(name, 200),
      description: sanitizeText(
        cellByKeywords(row, headers, ['descripcion', 'detalle', 'ficha'], -1) || name,
        1000
      ),
      category: sanitizeText(
        cellByKeywords(row, headers, ['categoria', 'especialidad', 'linea'], 1) || 'General',
        100
      ),
      stock: sanitizeInt(
        cellByKeywords(row, headers, ['stock actual', 'stock', 'cantidad'], 2).replace(/[^0-9-]/g, ''),
        0,
        10000000,
        0
      ),
      minStock: sanitizeInt(
        cellByKeywords(row, headers, ['stock minimo', 'minimo', 'min'], 3).replace(/[^0-9-]/g, ''),
        0,
        10000000,
        10
      ),
      unit: sanitizeText(
        cellByKeywords(row, headers, ['unidad', 'presentacion', 'formato'], 4) || 'Unidad',
        80
      ),
      cost: sanitizeNum(cost, 0, 1000000000, 0),
      price: sanitizeNum(price, 0, 1000000000, 0),
      lot: sanitizeText(cellByKeywords(row, headers, ['lote', 'lot', 'serie'], 7), 100),
      expiry: sanitizeText(
        cellByKeywords(row, headers, ['vencimiento', 'caducidad', 'fecha', 'expiry'], 8),
        40
      ),
      location: sanitizeText(
        cellByKeywords(row, headers, ['ubicacion', 'bodega', 'estante'], 9) || 'Bodega Principal',
        150
      ),
      supplier: sanitizeText(
        cellByKeywords(row, headers, ['proveedor', 'laboratorio', 'marca'], 10),
        150
      ),
      createdAt: now,
      updatedAt: now,
    });
  }

  if (!parsed.length) {
    throw new Error('No se encontraron productos válidos en el archivo.');
  }
  return parsed;
}

export async function parseRoutesFile(file: File): Promise<RouteStop[]> {
  const rows = await readSpreadsheetRows(file);
  if (!rows.length) throw new Error('La hoja de ruta está vacía.');

  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const norm = rows[i].map(normalizeHeader);
    const matches = norm.filter((c) =>
      ['cliente', 'clinica', 'direccion', 'destino'].some((k) => c.includes(k))
    ).length;
    if (matches >= 2) {
      headerIdx = i;
      break;
    }
  }

  const headers = rows[headerIdx].map(normalizeHeader);
  const now = Date.now();
  const parsed: RouteStop[] = [];
  let seq = 1;

  for (const row of rows.slice(headerIdx + 1)) {
    if (!row || row.every((c) => !c.trim())) continue;
    const client = cellByKeywords(row, headers, ['cliente', 'clinica', 'destinatario', 'nombre'], 0);
    const address = cellByKeywords(row, headers, ['direccion', 'domicilio', 'calle', 'destino'], 1);
    if (!client || !address) continue;

    parsed.push({
      id: uid('stop'),
      sequence: sanitizeInt(
        cellByKeywords(row, headers, ['orden', 'parada', 'secuencia', 'seq'], -1),
        1,
        10000,
        seq
      ),
      clientName: sanitizeText(client, 200),
      address: sanitizeText(address, 300),
      city: sanitizeText(cellByKeywords(row, headers, ['comuna', 'ciudad', 'zona'], 2), 120),
      contactName: sanitizeText(cellByKeywords(row, headers, ['contacto', 'receptor', 'doctor'], 3), 150),
      contactPhone: sanitizeText(cellByKeywords(row, headers, ['telefono', 'fono', 'celular', 'tel'], 4), 60),
      itemsSummary: sanitizeText(
        cellByKeywords(row, headers, ['productos', 'pedido', 'paquete', 'detalle'], 5) || 'Pedido dental',
        1000
      ),
      driverName: sanitizeText(
        cellByKeywords(row, headers, ['conductor', 'chofer', 'ruta'], 6) || 'Ruta Asignada',
        150
      ),
      status: parseRouteStatus(cellByKeywords(row, headers, ['estado', 'status'], -1)),
      notes: sanitizeText(cellByKeywords(row, headers, ['notas', 'observacion', 'horario'], 7), 1000),
      createdAt: now,
      updatedAt: now,
    });
    seq++;
  }

  if (!parsed.length) {
    throw new Error('No se encontraron paradas válidas (Cliente y Dirección).');
  }
  return parsed;
}

function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportProductsCsv(products: Product[]): void {
  const safeCell = (v: unknown) => String(v ?? '').replace(/;/g, ',').replace(/\r?\n/g, ' ');
  const lines = [
    'sep=;',
    'Nombre;Descripcion;Categoria;Stock;Stock Minimo;Unidad;Costo;Precio;Lote;Vencimiento;Ubicacion;Proveedor',
    ...products.map((p) =>
      [
        p.name,
        p.description,
        p.category,
        p.stock,
        p.minStock,
        p.unit,
        p.cost,
        p.price,
        p.lot,
        p.expiry,
        p.location,
        p.supplier,
      ]
        .map(safeCell)
        .join(';')
    ),
  ];
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(`DenticStock_Productos_${date}.csv`, lines.join('\n'));
}

export function exportRouteTemplateCsv(): void {
  const content = [
    'sep=;',
    'Orden;Cliente;Direccion;Comuna;Contacto;Telefono;Productos;Conductor;Notas',
    '1;Clinica Dental Centro;Av. Libertador Bernardo OHiggins 1449;Santiago;Dra. Paula Rios;+56 9 8811 2233;3x Resina Filtek Z250;Conductor 1;Entregar antes de las 13:00',
  ].join('\n');
  downloadCsv('Plantilla_Hoja_De_Ruta_DenticStock.csv', content);
}
