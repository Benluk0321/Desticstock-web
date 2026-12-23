import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateLotsByExpiryMonth,
  aggregateStockByCategory,
  evaluateExpiry,
  isAllowedEmail,
  isExpiryRisk,
  isSafeImageSrc,
  mapsUrlForStop,
  parseExpiryDate,
  sanitizeInt,
  sanitizeNum,
} from './erpUtils';
import type { Product, RouteStop } from '../types/erp';

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: 'p1',
    name: 'Resina A2',
    description: '',
    category: 'Restauración',
    stock: 10,
    minStock: 5,
    unit: 'Unidad',
    price: 15000,
    cost: 9000,
    lot: 'L-100',
    expiry: '2028-01-15',
    location: 'Bodega A',
    supplier: 'DentalPro',
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

test('parseExpiryDate parses ISO and DD/MM/YYYY formats and rejects invalid input', () => {
  const iso = parseExpiryDate('2027-06-15');
  assert.ok(iso);
  assert.equal(iso.getFullYear(), 2027);
  assert.equal(iso.getMonth(), 5);
  assert.equal(iso.getDate(), 15);

  const dmy = parseExpiryDate('15/06/2027');
  assert.ok(dmy);
  assert.equal(dmy.getFullYear(), 2027);
  assert.equal(dmy.getMonth(), 5);
  assert.equal(dmy.getDate(), 15);

  assert.equal(parseExpiryDate(''), null);
  assert.equal(parseExpiryDate('not-a-date'), null);
});

test('evaluateExpiry and isExpiryRisk classify dates relative to today', () => {
  const fmt = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  assert.equal(evaluateExpiry('').key, 'SIN_FECHA');
  assert.equal(evaluateExpiry(fmt(-5)).key, 'VENCIDO');
  assert.equal(isExpiryRisk(fmt(-5)), true);
  assert.equal(evaluateExpiry(fmt(10)).key, 'PROXIMO_30');
  assert.equal(isExpiryRisk(fmt(10)), true);
  assert.equal(evaluateExpiry(fmt(60)).key, 'PROXIMO_90');
  assert.equal(isExpiryRisk(fmt(60)), true);
  assert.equal(evaluateExpiry(fmt(180)).key, 'VIGENTE');
  assert.equal(isExpiryRisk(fmt(180)), false);
});

test('isAllowedEmail validates authorized domains only', () => {
  assert.equal(isAllowedEmail('operaciones@mayordent.cl'), true);
  assert.equal(isAllowedEmail('USER@MAYORDENT.COM'), true);
  assert.equal(isAllowedEmail('doc@gmail.com'), true);
  assert.equal(isAllowedEmail('bad@evil.org'), false);
  assert.equal(isAllowedEmail('@mayordent.cl'), false);
  assert.equal(isAllowedEmail('not-an-email'), false);
});

test('sanitizeInt and sanitizeNum clamp and fall back cleanly', () => {
  assert.equal(sanitizeInt('42.9', 0, 100), 42);
  assert.equal(sanitizeInt(-10, 0, 100), 0);
  assert.equal(sanitizeInt(500, 0, 100), 100);
  assert.equal(sanitizeInt('', 0, 100, 7), 7);
  assert.equal(sanitizeNum('12.5', 0, 50), 12.5);
  assert.equal(sanitizeNum('abc', 0, 50, 3), 3);
});

test('mapsUrlForStop prefers coordinates when present and falls back to address', () => {
  const base: RouteStop = {
    id: 's1',
    sequence: 1,
    clientName: 'Clínica Norte',
    address: 'Av. Providencia 123',
    city: 'Santiago',
    contactName: 'Dra. Ana',
    contactPhone: '',
    itemsSummary: '1x Resina',
    driverName: 'Ruta 1',
    status: 'PENDIENTE',
    notes: '',
    createdAt: 0,
    updatedAt: 0,
  };
  const byAddress = mapsUrlForStop(base);
  assert.ok(byAddress.includes(encodeURIComponent('Av. Providencia 123, Santiago')));

  const byCoords = mapsUrlForStop({ ...base, latitude: -33.43, longitude: -70.61 });
  assert.ok(byCoords.includes(encodeURIComponent('-33.43,-70.61')));
});

test('isSafeImageSrc permits only base64 image data URLs', () => {
  assert.equal(isSafeImageSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeImageSrc('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
});

test('aggregateStockByCategory groups and sorts categories by risk SKU count', () => {
  const rows = aggregateStockByCategory([
    makeProduct({ id: '1', category: 'Guantes', stock: 0, minStock: 5 }),
    makeProduct({ id: '2', category: 'Guantes', stock: 2, minStock: 5 }),
    makeProduct({ id: '3', category: 'Resinas', stock: 20, minStock: 5 }),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].category, 'Guantes');
  assert.equal(rows[0].sinStockSkus, 1);
  assert.equal(rows[0].bajoSkus, 1);
  assert.equal(rows[0].riskPct, 100);
  assert.equal(rows[1].category, 'Resinas');
  assert.equal(rows[1].optimoSkus, 1);
  assert.equal(rows[1].riskPct, 0);
});

test('aggregateLotsByExpiryMonth buckets expired, current month, and later lots', () => {
  const ref = new Date(2026, 5, 10); // June 10, 2026
  const buckets = aggregateLotsByExpiryMonth(
    [
      makeProduct({ id: 'e', expiry: '2026-05-01', stock: 4 }),
      makeProduct({ id: 'c', expiry: '2026-06-20', stock: 7 }),
      makeProduct({ id: 'f', expiry: '2028-01-01', stock: 12 }),
    ],
    ref,
    6
  );
  assert.equal(buckets[0].key, 'EXPIRED');
  assert.equal(buckets[0].lotCount, 1);
  assert.equal(buckets[0].unitCount, 4);

  assert.equal(buckets[1].key, '2026-06');
  assert.equal(buckets[1].lotCount, 1);
  assert.equal(buckets[1].unitCount, 7);

  const last = buckets[buckets.length - 1];
  assert.equal(last.key, 'LATER_PLUS');
  assert.equal(last.lotCount, 1);
  assert.equal(last.unitCount, 12);
});
