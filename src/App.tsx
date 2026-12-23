import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Sparkles,
  Sun,
  Truck,
} from 'lucide-react';
import {
  INITIAL_ALERTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_ROUTE_STOPS,
  INITIAL_SUPPLIERS,
} from './data/seedData';
import {
  roleInfo,
  ROLES,
  sectionsForRole,
  type ErpRoleKey,
  type ErpSectionKey,
  type OrderTypeKey,
  type Product,
  type RouteStatusKey,
  type RouteStop,
  type StockAlert,
  type Supplier,
  type WarehouseOrder,
  type WorkspaceUser,
} from './types/erp';
import {
  compressImageFileToBase64,
  evaluateExpiry,
  uid,
} from './utils/erpUtils';
import {
  exportProductsCsv,
  exportRouteTemplateCsv,
  parseProductsFile,
  parseRoutesFile,
} from './utils/excelUtils';
import { exportAdminPdfReport } from './utils/pdfReport';
import { AuthView } from './components/AuthView';
import { DashboardScreen, InventoryScreen } from './components/DashboardAndInventory';
import { RoutesScreen } from './components/RoutesScreen';
import {
  AiAssistantScreen,
  AlertsScreen,
  OrdersAndSuppliersScreen,
} from './components/AlertsOrdersAndAi';
import {
  ConfirmDeleteModal,
  DeliveryStatusModal,
  NewStopModal,
  OrderModal,
  PhotoPreviewModal,
  ProductModal,
  RegisterLotModal,
  SupplierModal,
} from './components/ErpModals';

const STORAGE_KEY = 'denticstock_erp_state_v1';
const THEME_KEY = 'denticstock_theme_v1';

interface PersistedState {
  user: WorkspaceUser | null;
  role: ErpRoleKey;
  products: Product[];
  suppliers: Supplier[];
  routeStops: RouteStop[];
  alerts: StockAlert[];
  orders: WarehouseOrder[];
}

function loadPersistedState(): PersistedState {
  const defaults: PersistedState = {
    user: { displayName: 'Equipo Mayordent', email: 'operaciones@mayordent.cl' },
    role: 'ADMIN',
    products: INITIAL_PRODUCTS,
    suppliers: INITIAL_SUPPLIERS,
    routeStops: INITIAL_ROUTE_STOPS,
    alerts: INITIAL_ALERTS,
    orders: INITIAL_ORDERS,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      user: parsed.user === undefined ? defaults.user : parsed.user,
      role: parsed.role && ROLES.some((r) => r.key === parsed.role) ? parsed.role : 'ADMIN',
      products: Array.isArray(parsed.products) ? parsed.products : defaults.products,
      suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : defaults.suppliers,
      routeStops: Array.isArray(parsed.routeStops) ? parsed.routeStops : defaults.routeStops,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : defaults.alerts,
      orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
    };
  } catch {
    return defaults;
  }
}

function sectionIcon(key: ErpSectionKey) {
  switch (key) {
    case 'dashboard':
      return LayoutDashboard;
    case 'inventory':
      return Package;
    case 'routes':
      return Truck;
    case 'alerts':
      return AlertTriangle;
    case 'orders':
      return ClipboardList;
    case 'ai':
      return Sparkles;
  }
}

export function App() {
  const [store, setStore] = useState<PersistedState>(() => loadPersistedState());
  const [section, setSection] = useState<ErpSectionKey>(() =>
    loadPersistedState().role === 'CONDUCTOR' ? 'routes' : 'dashboard'
  );
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [lotModalOpen, setLotModalOpen] = useState(false);
  const [lotPrefillProduct, setLotPrefillProduct] = useState<Product | null>(null);
  const [newStopOpen, setNewStopOpen] = useState(false);
  const [statusModalStop, setStatusModalStop] = useState<RouteStop | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderPrefillProduct, setOrderPrefillProduct] = useState<Product | null>(null);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // File inputs
  const productsFileRef = useRef<HTMLInputElement>(null);
  const routesFileRef = useRef<HTMLInputElement>(null);
  const photoFileRef = useRef<HTMLInputElement>(null);
  const pendingPhotoStopRef = useRef<RouteStop | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [store]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  useEffect(() => {
    const allowed = sectionsForRole(store.role).map((s) => s.key);
    if (!allowed.includes(section)) {
      setSection(store.role === 'CONDUCTOR' ? 'routes' : 'dashboard');
    }
  }, [store.role, section]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  };

  // Actions
  const handleSelectRole = (nextRole: ErpRoleKey) => {
    setStore((prev) => ({ ...prev, role: nextRole }));
    setSection(nextRole === 'CONDUCTOR' ? 'routes' : 'dashboard');
  };

  const handleSaveProduct = (
    data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = Date.now();
    if (existingId) {
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === existingId ? { ...p, ...data, updatedAt: now } : p
        ),
      }));
      showToast('Producto actualizado.');
    } else {
      setStore((prev) => ({
        ...prev,
        products: [
          ...prev.products,
          { id: uid('prod'), ...data, createdAt: now, updatedAt: now },
        ].sort((a, b) => a.name.localeCompare(b.name, 'es')),
      }));
      showToast('Producto ingresado al catálogo.');
    }
  };

  const handleAdjustStock = (product: Product, delta: number) => {
    const next = Math.max(0, product.stock + delta);
    setStore((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === product.id ? { ...p, stock: next, updatedAt: Date.now() } : p
      ),
    }));
  };

  const handleDeleteProduct = (product: Product) => {
    setConfirmDelete({
      title: 'Eliminar Producto',
      message: `¿Eliminar "${product.name}" del catálogo? Esta acción no se puede deshacer.`,
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          products: prev.products.filter((p) => p.id !== product.id),
        }));
        showToast(`Producto "${product.name}" eliminado.`);
      },
    });
  };

  const handleSaveLot = (payload: {
    mode: 'NEW_BATCH' | 'UPDATE_STOCK';
    baseProductId: string;
    name: string;
    category: string;
    unit: string;
    lot: string;
    expiry: string;
    quantity: number;
    minStock: number;
    location: string;
    supplier: string;
  }) => {
    const now = Date.now();
    const base = payload.baseProductId
      ? store.products.find((p) => p.id === payload.baseProductId) || null
      : null;

    if (base && payload.mode === 'UPDATE_STOCK') {
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === base.id
            ? {
                ...p,
                stock: Math.min(10000000, p.stock + payload.quantity),
                lot: payload.lot,
                expiry: payload.expiry,
                location: payload.location || p.location,
                supplier: payload.supplier || p.supplier,
                updatedAt: now,
              }
            : p
        ),
      }));
      showToast(`Stock sumado al lote ${payload.lot}.`);
    } else {
      const nextProd: Product = {
        id: uid('prod'),
        name: payload.name,
        description: base?.description || payload.name,
        category: payload.category,
        stock: payload.quantity,
        minStock: payload.minStock,
        unit: payload.unit,
        cost: base?.cost ?? 0,
        price: base?.price ?? 0,
        lot: payload.lot,
        expiry: payload.expiry,
        location: payload.location,
        supplier: payload.supplier,
        createdAt: now,
        updatedAt: now,
      };
      setStore((prev) => ({
        ...prev,
        products: [...prev.products, nextProd].sort((a, b) => a.name.localeCompare(b.name, 'es')),
      }));
      showToast(`Lote ${payload.lot} registrado.`);
    }
  };

  const handleNotifyStockout = (product: Product) => {
    const exp = evaluateExpiry(product.expiry);
    const alertType =
      product.stock <= 0
        ? 'QUIEBRE_STOCK'
        : exp.key === 'VENCIDO'
          ? 'VENCIDO'
          : exp.key === 'PROXIMO_30' || exp.key === 'PROXIMO_90'
            ? 'PROXIMO_VENCIMIENTO'
            : 'STOCK_BAJO';
    const severity =
      product.stock <= 0 || exp.key === 'VENCIDO'
        ? 'CRITICA'
        : product.stock <= product.minStock || exp.key === 'PROXIMO_30'
          ? 'ALTA'
          : 'MEDIA';
    const now = Date.now();
    const alert: StockAlert = {
      id: uid('alert'),
      productId: product.id,
      productName: product.name,
      lot: product.lot,
      expiry: product.expiry,
      currentStock: product.stock,
      minStock: product.minStock,
      alertType,
      severity,
      message: `Alerta (${product.stock}/${product.minStock} ${product.unit}) - Lote ${product.lot || 'S/L'}.`,
      reportedByRole: store.role,
      status: 'ACTIVA',
      createdAt: now,
      updatedAt: now,
    };
    setStore((prev) => ({ ...prev, alerts: [alert, ...prev.alerts] }));
    showToast(`Alerta enviada para "${product.name}".`);
  };

  const handleResolveAlert = (alert: StockAlert) => {
    setStore((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) =>
        a.id === alert.id ? { ...a, status: 'RESUELTA', updatedAt: Date.now() } : a
      ),
    }));
    showToast('Alerta marcada como resuelta.');
  };

  const handleAddStop = (stop: Omit<RouteStop, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
    const now = Date.now();
    const created: RouteStop = {
      id: uid('stop'),
      ...stop,
      status: 'PENDIENTE',
      createdAt: now,
      updatedAt: now,
    };
    setStore((prev) => ({
      ...prev,
      routeStops: [...prev.routeStops, created].sort((a, b) => a.sequence - b.sequence),
    }));
    showToast('Parada agregada a la hoja de ruta.');
  };

  const handleUpdateStopStatus = (stop: RouteStop, status: RouteStatusKey, notes: string) => {
    const now = Date.now();
    setStore((prev) => ({
      ...prev,
      routeStops: prev.routeStops.map((s) =>
        s.id === stop.id
          ? {
              ...s,
              status,
              notes,
              deliveredAt: status === 'ENTREGADO' ? now : s.deliveredAt,
              updatedAt: now,
            }
          : s
      ),
    }));
    showToast(`Estado actualizado a ${status}.`);
  };

  const handleDeleteStop = (stop: RouteStop) => {
    setConfirmDelete({
      title: 'Eliminar Parada',
      message: `¿Eliminar la parada "${stop.clientName}" de la hoja de ruta?`,
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          routeStops: prev.routeStops.filter((s) => s.id !== stop.id),
        }));
        showToast('Parada eliminada.');
      },
    });
  };

  const handleCreateOrder = (data: {
    orderType: OrderTypeKey;
    productName: string;
    lot: string;
    quantity: number;
    targetDestination: string;
    notes: string;
  }) => {
    const code = `BOD-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = Date.now();
    const order: WarehouseOrder = {
      id: uid('ord'),
      orderCode: code,
      ...data,
      status: 'PENDIENTE',
      createdByRole: store.role,
      createdAt: now,
      updatedAt: now,
    };
    setStore((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
    showToast(`Orden ${code} creada.`);
  };

  const handleAdvanceOrder = (order: WarehouseOrder) => {
    const next =
      order.status === 'PENDIENTE'
        ? 'EN_PROCESO'
        : order.status === 'EN_PROCESO'
          ? 'COMPLETADO'
          : null;
    if (!next) return;
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === order.id ? { ...o, status: next, updatedAt: Date.now() } : o
      ),
    }));
    showToast(`Orden ${order.orderCode} actualizada a ${next}.`);
  };

  const handleSaveSupplier = (data: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = Date.now();
    const supplier: Supplier = { id: uid('sup'), ...data, createdAt: now, updatedAt: now };
    setStore((prev) => ({
      ...prev,
      suppliers: [...prev.suppliers, supplier].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }));
    showToast(`Proveedor "${data.name}" guardado.`);
  };

  const handleDeleteSupplier = (supplier: Supplier) => {
    setConfirmDelete({
      title: 'Eliminar Proveedor',
      message: `¿Eliminar al proveedor "${supplier.name}"?`,
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          suppliers: prev.suppliers.filter((s) => s.id !== supplier.id),
        }));
        showToast('Proveedor eliminado.');
      },
    });
  };

  const handleImportProductsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await parseProductsFile(file);
      setStore((prev) => ({
        ...prev,
        products: [...prev.products, ...imported].sort((a, b) => a.name.localeCompare(b.name, 'es')),
      }));
      showToast(`${imported.length} productos importados desde Excel.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error importando productos.');
    }
  };

  const handleImportRoutesFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await parseRoutesFile(file);
      setStore((prev) => ({
        ...prev,
        routeStops: [...prev.routeStops, ...imported].sort((a, b) => a.sequence - b.sequence),
      }));
      showToast(`Hoja de ruta cargada (${imported.length} paradas).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error importando rutas.');
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetStop = pendingPhotoStopRef.current;
    pendingPhotoStopRef.current = null;
    if (!file || !targetStop) return;
    try {
      const base64 = await compressImageFileToBase64(file);
      setStore((prev) => ({
        ...prev,
        routeStops: prev.routeStops.map((s) =>
          s.id === targetStop.id ? { ...s, photoBase64: base64, updatedAt: Date.now() } : s
        ),
      }));
      showToast('Foto comprobante adjuntada correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error procesando la foto.');
    }
  };

  const handleExportPdf = () => {
    try {
      const filename = exportAdminPdfReport({
        products: store.products,
        routeStops: store.routeStops,
        alerts: store.alerts,
        orders: store.orders,
        userName: store.user?.displayName || 'Administrador',
        userEmail: store.user?.email || '',
      });
      showToast(`Reporte PDF descargado: ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error generando reporte PDF.');
    }
  };

  if (!store.user) {
    return (
      <AuthView
        onEnterWorkspace={(user) => {
          setStore((prev) => ({ ...prev, user }));
          setSection(store.role === 'CONDUCTOR' ? 'routes' : 'dashboard');
        }}
      />
    );
  }

  const visibleSections = sectionsForRole(store.role);
  const activeAlertsCount = store.alerts.filter((a) => a.status === 'ACTIVA').length;
  const currentRole = roleInfo(store.role);
  const nextSeq = Math.max(0, ...store.routeStops.map((s) => s.sequence || 0)) + 1;

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] font-display text-base font-extrabold text-white dark:text-slate-950">
            D
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-extrabold text-[var(--text)]">
              DenticStock ERP
            </div>
            <div className="truncate text-[11px] text-[var(--muted)]">Gestión Dental Web</div>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <div className="px-2 pb-2 text-[11px] font-semibold text-[var(--muted)]">
              Perfil activo
            </div>
            <div className="space-y-1">
              {ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => handleSelectRole(r.key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${
                    store.role === r.key
                      ? 'bg-[var(--primary-soft)] text-[var(--primary-soft-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span className="truncate">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="px-2 pb-2 text-[11px] font-semibold text-[var(--muted)]">Módulos</div>
            <nav className="space-y-1" aria-label="Navegación principal">
              {visibleSections.map((sec) => {
                const Icon = sectionIcon(sec.key);
                const isActive = section === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => setSection(sec.key)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[var(--primary)] text-white dark:text-slate-950'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{sec.label}</span>
                    </span>
                    {sec.key === 'alerts' && activeAlertsCount > 0 && (
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isActive ? 'text-white dark:text-slate-950' : 'text-[var(--rose)]'
                        }`}
                      >
                        {activeAlertsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[var(--text)]">
                {store.user.displayName}
              </div>
              <div className="truncate text-[11px] text-[var(--muted)]">{store.user.email}</div>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              aria-label="Cambiar tema"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setStore((prev) => ({ ...prev, user: null }))}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cambiar cuenta
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-extrabold text-[var(--text)]">
              DenticStock ERP
            </div>
            <div className="truncate text-[11px] text-[var(--muted)]">
              {currentRole.label} · {store.user.email}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={store.role}
              onChange={(e) => handleSelectRole(e.target.value as ErpRoleKey)}
              aria-label="Cambiar perfil"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs font-semibold text-[var(--text)]"
            >
              {ROLES.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
              aria-label="Cambiar tema"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Desktop Minimal Top Context Bar */}
        <div className="sticky top-0 z-10 hidden items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3 lg:flex">
          <div className="text-sm font-semibold text-[var(--muted)]">
            {currentRole.label} <span className="mx-1.5">/</span>
            <span className="text-[var(--text)]">
              {visibleSections.find((s) => s.key === section)?.label || 'Panel'}
            </span>
          </div>
          <div className="text-xs text-[var(--muted)] tabular-nums">
            {store.products.length} SKUs · {store.routeStops.length} paradas ·{' '}
            {store.suppliers.length} proveedores
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-4 z-40 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl dark:bg-slate-100 dark:text-slate-900 lg:bottom-6 lg:right-6"
          >
            {toast}
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-8">
          {section === 'dashboard' && (
            <DashboardScreen
              role={store.role}
              products={store.products}
              routeStops={store.routeStops}
              alerts={store.alerts}
              orders={store.orders}
              onAddProduct={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              onRegisterLot={(p = null) => {
                setLotPrefillProduct(p);
                setLotModalOpen(true);
              }}
              onImportProducts={() => productsFileRef.current?.click()}
              onExportProducts={() => {
                exportProductsCsv(store.products);
                showToast('Excel de productos descargado.');
              }}
              onExportPdf={handleExportPdf}
              onImportRoutes={() => routesFileRef.current?.click()}
              onOpenRoutes={() => setSection('routes')}
              onOpenAlerts={() => setSection('alerts')}
              onOpenCategory={(cat) => {
                setCategoryFilter(cat);
                setSection('inventory');
              }}
              onNotifyStockout={handleNotifyStockout}
              onAdjustStock={handleAdjustStock}
              onCreateOrder={(p) => {
                setOrderPrefillProduct(p);
                setOrderModalOpen(true);
              }}
            />
          )}

          {section === 'inventory' && (
            <InventoryScreen
              role={store.role}
              products={store.products}
              selectedCategory={categoryFilter}
              onSelectCategory={setCategoryFilter}
              onAddProduct={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              onEditProduct={(p) => {
                setEditingProduct(p);
                setProductModalOpen(true);
              }}
              onDeleteProduct={handleDeleteProduct}
              onRegisterLot={() => {
                setLotPrefillProduct(null);
                setLotModalOpen(true);
              }}
              onImportExcel={() => productsFileRef.current?.click()}
              onExportExcel={() => {
                exportProductsCsv(store.products);
                showToast('Excel de productos descargado.');
              }}
              onExportPdf={handleExportPdf}
              onAdjustStock={handleAdjustStock}
              onNotifyStockout={handleNotifyStockout}
              onCreateOrder={(p) => {
                setOrderPrefillProduct(p);
                setOrderModalOpen(true);
              }}
            />
          )}

          {section === 'routes' && (
            <RoutesScreen
              role={store.role}
              routeStops={store.routeStops}
              onImportRoutes={() => routesFileRef.current?.click()}
              onAddStop={() => setNewStopOpen(true)}
              onDownloadTemplate={() => {
                exportRouteTemplateCsv();
                showToast('Plantilla de hoja de ruta descargada.');
              }}
              onOpenStatusModal={(stop) => setStatusModalStop(stop)}
              onUploadPhoto={(stop) => {
                pendingPhotoStopRef.current = stop;
                photoFileRef.current?.click();
              }}
              onPreviewPhoto={(b64) => setPreviewPhoto(b64)}
              onDeleteStop={handleDeleteStop}
            />
          )}

          {section === 'alerts' && (
            <AlertsScreen
              role={store.role}
              products={store.products}
              alerts={store.alerts}
              onRegisterLot={(p = null) => {
                setLotPrefillProduct(p);
                setLotModalOpen(true);
              }}
              onResolveAlert={handleResolveAlert}
              onNotifyStockout={handleNotifyStockout}
              onCreateOrder={(p) => {
                setOrderPrefillProduct(p);
                setOrderModalOpen(true);
              }}
            />
          )}

          {section === 'orders' && (
            <OrdersAndSuppliersScreen
              role={store.role}
              orders={store.orders}
              suppliers={store.suppliers}
              onNewOrder={() => {
                setOrderPrefillProduct(null);
                setOrderModalOpen(true);
              }}
              onAdvanceOrder={handleAdvanceOrder}
              onNewSupplier={() => setSupplierModalOpen(true)}
              onDeleteSupplier={handleDeleteSupplier}
            />
          )}

          {section === 'ai' && <AiAssistantScreen products={store.products} />}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navegación móvil"
          className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[var(--border)] bg-[var(--surface)] px-1 py-1.5 lg:hidden"
        >
          {visibleSections.map((sec) => {
            const Icon = sectionIcon(sec.key);
            const isActive = section === sec.key;
            const mobileLabel =
              sec.key === 'alerts' && activeAlertsCount > 0
                ? `Alertas(${activeAlertsCount})`
                : sec.key === 'ai'
                  ? 'IA'
                  : sec.label.split(' ')[0];
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setSection(sec.key)}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[10px] font-semibold ${
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-full">{mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={productsFileRef}
        type="file"
        accept=".xlsx,.xls,.csv,.txt"
        hidden
        onChange={handleImportProductsFile}
      />
      <input
        ref={routesFileRef}
        type="file"
        accept=".xlsx,.xls,.csv,.txt"
        hidden
        onChange={handleImportRoutesFile}
      />
      <input
        ref={photoFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handlePhotoFileChange}
      />

      {/* Modals */}
      <ProductModal
        open={productModalOpen}
        product={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
      />
      <RegisterLotModal
        open={lotModalOpen}
        products={store.products}
        prefillProduct={lotPrefillProduct}
        onClose={() => setLotModalOpen(false)}
        onSaveLot={handleSaveLot}
      />
      <NewStopModal
        open={newStopOpen}
        nextSequence={nextSeq}
        onClose={() => setNewStopOpen(false)}
        onSave={handleAddStop}
      />
      <DeliveryStatusModal
        stop={statusModalStop}
        onClose={() => setStatusModalStop(null)}
        onUpdate={handleUpdateStopStatus}
      />
      <OrderModal
        open={orderModalOpen}
        prefillProduct={orderPrefillProduct}
        onClose={() => setOrderModalOpen(false)}
        onSave={handleCreateOrder}
      />
      <SupplierModal
        open={supplierModalOpen}
        onClose={() => setSupplierModalOpen(false)}
        onSave={handleSaveSupplier}
      />
      <PhotoPreviewModal photoBase64={previewPhoto} onClose={() => setPreviewPhoto(null)} />
      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title || ''}
        message={confirmDelete?.message || ''}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete?.onConfirm()}
      />
    </div>
  );
}

export default App;
