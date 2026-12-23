import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Product, RouteStop, StockAlert, WarehouseOrder } from '../types/erp';
import { aggregateStockByCategory, evaluateExpiry, formatClp, isExpiryRisk } from './erpUtils';

interface ReportSnapshot {
  products: Product[];
  routeStops: RouteStop[];
  alerts: StockAlert[];
  orders: WarehouseOrder[];
  userName: string;
  userEmail: string;
}

type Rgb = [number, number, number];

function drawRoundedRect(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillRgb: Rgb | null,
  strokeRgb: Rgb | null = null
) {
  if (fillRgb) doc.setFillColor(...fillRgb);
  if (strokeRgb) {
    doc.setDrawColor(...strokeRgb);
    doc.setLineWidth(0.3);
  }
  const style = fillRgb && strokeRgb ? 'FD' : fillRgb ? 'F' : 'S';
  doc.roundedRect(x, y, w, h, r, r, style);
}

export function exportAdminPdfReport(snapshot: ReportSnapshot): string {
  const products = [...snapshot.products].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const activeAlerts = snapshot.alerts.filter((a) => a.status === 'ACTIVA');
  const lowStock = products.filter((p) => p.stock <= p.minStock);
  const outOfStock = products.filter((p) => p.stock <= 0);
  const expiringProducts = products.filter((p) => isExpiryRisk(p.expiry));
  const delivered = snapshot.routeStops.filter((s) => s.status === 'ENTREGADO').length;
  const openOrders = snapshot.orders.filter((o) => o.status !== 'COMPLETADO').length;
  const totalValue = products.reduce((acc, p) => acc + Math.max(0, p.stock) * Math.max(0, p.price), 0);
  const totalCost = products.reduce((acc, p) => acc + Math.max(0, p.stock) * Math.max(0, p.cost), 0);
  const totalUnits = products.reduce((acc, p) => acc + Math.max(0, Math.trunc(p.stock)), 0);
  const categories = aggregateStockByCategory(products);

  const now = new Date();
  const timestamp = now.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
  const dateSlug = now.toISOString().slice(0, 10);
  const filename = `DenticStock_Reporte_Admin_${dateSlug}.pdf`;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentW = pageW - margin * 2;

  const TEAL: Rgb = [11, 110, 117];
  const SLATE: Rgb = [15, 23, 42];
  const MUTED: Rgb = [82, 98, 119];
  const BORDER: Rgb = [213, 224, 227];
  const TRACK: Rgb = [232, 239, 242];
  const EMERALD: Rgb = [5, 150, 105];
  const AMBER: Rgb = [217, 119, 6];
  const ROSE: Rgb = [225, 29, 72];
  const INDIGO: Rgb = [79, 70, 229];

  // Header Banner
  drawRoundedRect(doc, margin, 12, contentW, 24, 4, TEAL);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('DenticStock ERP — Reporte Ejecutivo', margin + 6, 21);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(210, 241, 243);
  doc.text('Estado de Inventario y Estadísticas para Administración', margin + 6, 27);
  doc.setFontSize(7.5);
  doc.setTextColor(228, 250, 252);
  const author = [snapshot.userName, snapshot.userEmail].filter(Boolean).join(' • ');
  doc.text(`Generado: ${timestamp}${author ? `  |  ${author}` : ''}`, margin + 6, 32.5);

  let y = 43;

  // Section 1: KPIs
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Resumen Ejecutivo', margin, y);
  y += 4;

  const gap = 3;
  const cardW = (contentW - gap * 3) / 4;
  const cardH = 20;
  const kpis: Array<[string, string, string, Rgb]> = [
    ['SKUs en Catálogo', String(products.length), `${formatClp(totalValue)} venta`, TEAL],
    [
      'Posible Quiebre',
      String(lowStock.length),
      `${outOfStock.length} sin stock • ${activeAlerts.length} alertas`,
      lowStock.length ? ROSE : EMERALD,
    ],
    ['Riesgo Fecha / Lote', String(expiringProducts.length), 'Vencidos o < 90 días', AMBER],
    [
      'Entregas y Bodega',
      `${delivered}/${snapshot.routeStops.length}`,
      `${openOrders} órdenes activas`,
      INDIGO,
    ],
  ];

  kpis.forEach(([title, val, sub, accent], i) => {
    const x = margin + i * (cardW + gap);
    drawRoundedRect(doc, x, y, cardW, cardH, 2.5, [255, 255, 255], BORDER);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.text(title, x + 3.5, y + 5.5);
    doc.setTextColor(...SLATE);
    doc.setFontSize(14);
    doc.text(val, x + 3.5, y + 12.8);
    doc.setTextColor(...accent);
    doc.setFontSize(6.5);
    doc.text(sub, x + 3.5, y + 17.5, { maxWidth: cardW - 5 });
  });

  y += cardH + 5;
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Valorización costo: ${formatClp(totalCost)}  •  Valorización venta: ${formatClp(totalValue)}  •  Unidades totales: ${totalUnits}`,
    margin,
    y
  );
  y += 7;

  // Section 2: Category chart
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Estado y Quiebres de Stock por Categoría', margin, y);
  y += 4;

  if (!categories.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('Sin productos registrados para graficar categorías.', margin, y + 5);
    y += 10;
  } else {
    const shown = categories.slice(0, 10);
    const maxSkus = Math.max(1, ...shown.map((c) => c.totalSkus));
    const boxH = shown.length * 7 + 12;
    drawRoundedRect(doc, margin, y, contentW, boxH, 2.5, [255, 255, 255], BORDER);

    const labelW = 45;
    const statsW = 46;
    const trackW = contentW - labelW - statsW - 10;
    let ry = y + 5.5;

    shown.forEach((cat) => {
      doc.setTextColor(...SLATE);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      const label = cat.category.length > 24 ? `${cat.category.slice(0, 22)}…` : cat.category;
      doc.text(label, margin + 3.5, ry + 1.8);

      const tx = margin + labelW;
      const ty = ry - 1.2;
      const th = 3.8;
      drawRoundedRect(doc, tx, ty, trackW, th, 1.5, TRACK);
      let sx = tx;
      const optW = (cat.optimoSkus / maxSkus) * trackW;
      const lowW = (cat.bajoSkus / maxSkus) * trackW;
      const outW = (cat.sinStockSkus / maxSkus) * trackW;
      if (optW > 0) {
        doc.setFillColor(...EMERALD);
        doc.rect(sx, ty, optW, th, 'F');
        sx += optW;
      }
      if (lowW > 0) {
        doc.setFillColor(...AMBER);
        doc.rect(sx, ty, lowW, th, 'F');
        sx += lowW;
      }
      if (outW > 0) {
        doc.setFillColor(...ROSE);
        doc.rect(sx, ty, Math.min(tx + trackW - sx, outW), th, 'F');
      }

      const col = cat.sinStockSkus > 0 ? ROSE : cat.bajoSkus > 0 ? AMBER : EMERALD;
      doc.setTextColor(...col);
      doc.setFontSize(6.8);
      doc.text(
        `${cat.totalSkus} SKU (${cat.optimoSkus}/${cat.bajoSkus}/${cat.sinStockSkus}) • ${cat.riskPct}%`,
        tx + trackW + 3,
        ry + 1.8
      );
      ry += 7;
    });

    const ly = y + boxH - 3.5;
    (
      [
        ['Óptimo', EMERALD, margin + 4],
        ['Stock bajo', AMBER, margin + 28],
        ['Sin stock', ROSE, margin + 58],
      ] as Array<[string, Rgb, number]>
    ).forEach(([lbl, col, lx]) => {
      doc.setFillColor(...col);
      doc.circle(lx, ly - 1, 1.3, 'F');
      doc.setTextColor(...MUTED);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.text(lbl, lx + 2.8, ly);
    });
    doc.text('Formato: Total (Óptimo / Bajo / Sin stock) • % Riesgo', margin + 88, ly);
    y += boxH + 7;
  }

  let sectionNum = 3;
  if (activeAlerts.length || expiringProducts.length) {
    if (y > pageH - 45) {
      doc.addPage();
      y = 16;
    }
    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${sectionNum}. Alertas Activas y Vencimientos Críticos`, margin, y);
    sectionNum += 1;
    y += 3;

    const alertRows = [
      ...activeAlerts.slice(0, 6).map((a) => [
        `ALERTA ${a.severity}`.trim(),
        a.productName,
        a.lot || 'S/L',
        a.expiry || 'S/F',
        a.message,
      ]),
      ...expiringProducts.slice(0, 6).map((p) => [
        evaluateExpiry(p.expiry).label.toUpperCase(),
        p.name,
        p.lot || 'S/L',
        p.expiry || 'S/F',
        `Stock actual: ${p.stock}/${p.minStock}`,
      ]),
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Tipo', 'Producto', 'Lote', 'Vence', 'Detalle']],
      body: alertRows,
      styles: { fontSize: 7.2, cellPadding: 2, textColor: SLATE },
      headStyles: { fillColor: ROSE, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [255, 245, 246] },
    });
    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (lastY ?? y + 20) + 7;
  }

  if (y > pageH - 40) {
    doc.addPage();
    y = 16;
  }
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`${sectionNum}. Detalle de Inventario Actual (${products.length} SKUs)`, margin, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 16 },
    head: [['Producto', 'Categoría', 'Lote', 'Vence', 'Stock/Mín', 'Precio', 'Estado']],
    body: products.length
      ? products.map((p) => {
          const status = p.stock <= 0 ? 'SIN STOCK' : p.stock <= p.minStock ? 'BAJO' : 'ÓPTIMO';
          return [
            p.name,
            p.category || 'General',
            p.lot || 'S/L',
            p.expiry || 'S/F',
            `${p.stock}/${p.minStock}`,
            formatClp(p.price),
            status,
          ];
        })
      : [['Sin productos registrados en el inventario.', '', '', '', '', '', '']],
    styles: { fontSize: 7.2, cellPadding: 2.1, textColor: SLATE, lineColor: BORDER, lineWidth: 0.1 },
    headStyles: { fillColor: TEAL, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 247, 250] },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 6) {
        const val = String(data.cell.raw || '');
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = val === 'SIN STOCK' ? ROSE : val === 'BAJO' ? AMBER : EMERALD;
      }
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.line(margin, pageH - 11, pageW - margin, pageH - 11);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(
      `DenticStock ERP • Reporte ejecutivo de administración • Generado ${timestamp}`,
      margin,
      pageH - 7
    );
    doc.text(`Página ${p} de ${totalPages}`, pageW - margin, pageH - 7, { align: 'right' });
  }

  doc.save(filename);
  return filename;
}
