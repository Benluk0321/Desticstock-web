export type ErpRoleKey = 'ADMIN' | 'VENDEDOR' | 'CONDUCTOR' | 'BODEGUERO';

export type RouteStatusKey = 'PENDIENTE' | 'EN_RUTA' | 'ENTREGADO' | 'INCIDENCIA';

export type ExpiryRiskKey = 'VENCIDO' | 'PROXIMO_30' | 'PROXIMO_90' | 'VIGENTE' | 'SIN_FECHA';

export type ErpSectionKey = 'dashboard' | 'inventory' | 'routes' | 'alerts' | 'orders' | 'ai';

export type AlertTypeKey = 'QUIEBRE_STOCK' | 'STOCK_BAJO' | 'PROXIMO_VENCIMIENTO' | 'VENCIDO';

export type AlertSeverityKey = 'CRITICA' | 'ALTA' | 'MEDIA';

export type OrderTypeKey = 'REPOSICION' | 'DESPACHO' | 'AJUSTE_LOTE';

export type OrderStatusKey = 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADO';

export interface RoleDefinition {
  key: ErpRoleKey;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  stock: number;
  minStock: number;
  unit: string;
  price: number;
  cost: number;
  lot: string;
  expiry: string;
  location: string;
  supplier: string;
  createdAt: number;
  updatedAt: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  category: string;
  createdAt: number;
  updatedAt: number;
}

export interface RouteStop {
  id: string;
  sequence: number;
  clientName: string;
  address: string;
  city: string;
  contactName: string;
  contactPhone: string;
  itemsSummary: string;
  driverName: string;
  status: RouteStatusKey;
  notes: string;
  photoBase64?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  deliveredAt?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  lot: string;
  expiry: string;
  currentStock: number;
  minStock: number;
  alertType: AlertTypeKey;
  severity: AlertSeverityKey;
  message: string;
  reportedByRole: ErpRoleKey;
  status: 'ACTIVA' | 'RESUELTA';
  createdAt: number;
  updatedAt: number;
}

export interface WarehouseOrder {
  id: string;
  orderCode: string;
  orderType: OrderTypeKey;
  productName: string;
  lot: string;
  quantity: number;
  targetDestination: string;
  notes: string;
  status: OrderStatusKey;
  createdByRole: ErpRoleKey;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceUser {
  displayName: string;
  email: string;
}

export const ROLES: RoleDefinition[] = [
  {
    key: 'ADMIN',
    label: 'Administrador',
    shortLabel: 'Admin',
    subtitle: 'Control total de catálogo, rutas, entregas, Excel, PDF e IA.',
  },
  {
    key: 'VENDEDOR',
    label: 'Vendedor',
    shortLabel: 'Ventas',
    subtitle: 'Precios, descripciones, stock en vivo, rutas y alertas de quiebre.',
  },
  {
    key: 'CONDUCTOR',
    label: 'Conductor',
    shortLabel: 'Ruta',
    subtitle: 'Hoja de ruta Excel, navegación en Google Maps, fotos y estado de envío.',
  },
  {
    key: 'BODEGUERO',
    label: 'Bodeguero',
    shortLabel: 'Bodega',
    subtitle: 'Rutas de despacho, quiebre por fecha y lote, órdenes de reposición.',
  },
];

export const ROUTE_STATUSES: Array<{ key: RouteStatusKey; label: string }> = [
  { key: 'PENDIENTE', label: 'Pendiente' },
  { key: 'EN_RUTA', label: 'En Ruta' },
  { key: 'ENTREGADO', label: 'Entregado' },
  { key: 'INCIDENCIA', label: 'Incidencia' },
];

export const SECTIONS: Record<ErpSectionKey, { key: ErpSectionKey; label: string }> = {
  dashboard: { key: 'dashboard', label: 'Panel' },
  inventory: { key: 'inventory', label: 'Catálogo' },
  routes: { key: 'routes', label: 'Rutas' },
  alerts: { key: 'alerts', label: 'Alertas y Lotes' },
  orders: { key: 'orders', label: 'Gestión' },
  ai: { key: 'ai', label: 'Asistente IA' },
};

export function sectionsForRole(role: ErpRoleKey): Array<{ key: ErpSectionKey; label: string }> {
  if (role === 'VENDEDOR') {
    return [SECTIONS.dashboard, SECTIONS.inventory, SECTIONS.routes, SECTIONS.alerts];
  }
  if (role === 'CONDUCTOR') {
    return [SECTIONS.routes, SECTIONS.dashboard, SECTIONS.inventory];
  }
  if (role === 'BODEGUERO') {
    return [
      SECTIONS.dashboard,
      SECTIONS.inventory,
      SECTIONS.alerts,
      SECTIONS.routes,
      SECTIONS.orders,
    ];
  }
  return [
    SECTIONS.dashboard,
    SECTIONS.inventory,
    SECTIONS.routes,
    SECTIONS.alerts,
    SECTIONS.orders,
    SECTIONS.ai,
  ];
}

export function roleInfo(key: ErpRoleKey): RoleDefinition {
  return ROLES.find((r) => r.key === key) || ROLES[0];
}

export function routeStatusLabel(key: string): string {
  return ROUTE_STATUSES.find((s) => s.key === key)?.label || 'Pendiente';
}

export const ALLOWED_EMAIL_DOMAINS = ['@mayordent.cl', '@mayordent.com', '@gmail.com'];
