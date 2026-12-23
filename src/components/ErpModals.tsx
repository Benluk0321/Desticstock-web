import { useEffect, useState } from 'react';
import {
  ROUTE_STATUSES,
  type OrderTypeKey,
  type Product,
  type RouteStatusKey,
  type RouteStop,
  type Supplier,
} from '../types/erp';
import { evaluateExpiry, isSafeImageSrc, sanitizeInt, sanitizeNum } from '../utils/erpUtils';
import {
  btnDanger,
  btnOutline,
  btnPrimary,
  inputClass,
  Modal,
} from './ErpPrimitives';

export function ProductModal({
  open,
  product,
  onClose,
  onSave,
}: {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onSave: (data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Restauradora');
  const [unit, setUnit] = useState('Unidad');
  const [stock, setStock] = useState('10');
  const [minStock, setMinStock] = useState('5');
  const [cost, setCost] = useState('0');
  const [price, setPrice] = useState('0');
  const [lot, setLot] = useState('');
  const [expiry, setExpiry] = useState('2027-12-31');
  const [location, setLocation] = useState('Bodega Principal');
  const [supplier, setSupplier] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(product?.name || '');
    setDescription(product?.description || '');
    setCategory(product?.category || 'Restauradora');
    setUnit(product?.unit || 'Unidad');
    setStock(String(product?.stock ?? 10));
    setMinStock(String(product?.minStock ?? 5));
    setCost(String(product?.cost ?? 0));
    setPrice(String(product?.price ?? 0));
    setLot(product?.lot || '');
    setExpiry(product?.expiry || '2027-12-31');
    setLocation(product?.location || 'Bodega Principal');
    setSupplier(product?.supplier || '');
    setError('');
  }, [open, product]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }
    onSave(
      {
        name: name.trim(),
        description: description.trim(),
        category: category.trim() || 'General',
        unit: unit.trim() || 'Unidad',
        stock: sanitizeInt(stock, 0, 10000000, 0),
        minStock: sanitizeInt(minStock, 0, 10000000, 5),
        cost: sanitizeNum(cost, 0, 1000000000, 0),
        price: sanitizeNum(price, 0, 1000000000, 0),
        lot: lot.trim(),
        expiry: expiry.trim(),
        location: location.trim() || 'Bodega Principal',
        supplier: supplier.trim(),
      },
      product?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      title={product ? 'Editar Producto' : 'Ingresar Producto Nuevo'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Nombre *</span>
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Descripción clínica y comercial
          </span>
          <textarea
            className={inputClass}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Categoría</span>
          <input
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Unidad</span>
          <input
            className={inputClass}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Stock actual</span>
          <input
            type="number"
            min={0}
            className={`${inputClass} font-mono tabular-nums`}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Stock mínimo</span>
          <input
            type="number"
            min={0}
            className={`${inputClass} font-mono tabular-nums`}
            value={minStock}
            onChange={(e) => setMinStock(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Costo (CLP)</span>
          <input
            type="number"
            min={0}
            className={`${inputClass} font-mono tabular-nums`}
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Precio venta (CLP)
          </span>
          <input
            type="number"
            min={0}
            className={`${inputClass} font-mono tabular-nums`}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Lote / LOT</span>
          <input
            className={`${inputClass} font-mono`}
            value={lot}
            onChange={(e) => setLot(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Vencimiento (AAAA-MM-DD)
          </span>
          <input
            type="date"
            className={`${inputClass} font-mono tabular-nums`}
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Ubicación</span>
          <input
            className={inputClass}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Proveedor</span>
          <input
            className={inputClass}
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
          />
        </label>
        {error && (
          <p className="sm:col-span-2 rounded-xl bg-[var(--rose-bg)] px-3 py-2 text-xs font-medium text-[var(--rose)]">
            {error}
          </p>
        )}
        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary}>
            Guardar Producto
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function RegisterLotModal({
  open,
  products,
  prefillProduct,
  onClose,
  onSaveLot,
}: {
  open: boolean;
  products: Product[];
  prefillProduct: Product | null;
  onClose: () => void;
  onSaveLot: (payload: {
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
  }) => void;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [mode, setMode] = useState<'NEW_BATCH' | 'UPDATE_STOCK'>('NEW_BATCH');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Restauradora');
  const [unit, setUnit] = useState('Unidad');
  const [lot, setLot] = useState('');
  const [expiry, setExpiry] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [minStock, setMinStock] = useState('5');
  const [location, setLocation] = useState('Bodega Principal');
  const [supplier, setSupplier] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedId(prefillProduct?.id || '');
    setMode('NEW_BATCH');
    setName(prefillProduct?.name || '');
    setCategory(prefillProduct?.category || 'Restauradora');
    setUnit(prefillProduct?.unit || 'Unidad');
    setLot('');
    setExpiry('');
    setQuantity('10');
    setMinStock(String(prefillProduct?.minStock ?? 5));
    setLocation(prefillProduct?.location || 'Bodega Principal');
    setSupplier(prefillProduct?.supplier || '');
    setError('');
  }, [open, prefillProduct]);

  const selectedProduct = products.find((p) => p.id === selectedId) || null;
  const expiryPreview = expiry ? evaluateExpiry(expiry) : null;

  const handleSelectBase = (id: string) => {
    setSelectedId(id);
    const base = products.find((p) => p.id === id);
    if (base) {
      setCategory(base.category || 'General');
      setUnit(base.unit || 'Unidad');
      setMinStock(String(base.minStock ?? 5));
      setLocation(base.location || 'Bodega Principal');
      setSupplier(base.supplier || '');
    } else {
      setMode('NEW_BATCH');
      setLocation('Bodega Principal');
      setSupplier('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const resolvedName = (selectedProduct ? selectedProduct.name : name).trim();
    const qty = Math.trunc(Number(quantity));
    if (!resolvedName) {
      setError('Ingresa o selecciona un producto dental.');
      return;
    }
    if (!lot.trim()) {
      setError('El número de lote es obligatorio.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      setError('Selecciona una fecha de caducidad válida.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('La cantidad del lote debe ser mayor a 0.');
      return;
    }
    onSaveLot({
      mode: selectedProduct ? mode : 'NEW_BATCH',
      baseProductId: selectedId,
      name: resolvedName,
      category: category.trim() || 'General',
      unit: unit.trim() || 'Unidad',
      lot: lot.trim(),
      expiry,
      quantity: qty,
      minStock: sanitizeInt(minStock, 0, 10000000, 5),
      location: location.trim() || 'Bodega Principal',
      supplier: supplier.trim(),
    });
    onClose();
  };

  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return (
    <Modal open={open} title="Registrar Nuevo Lote" onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Producto base
          </span>
          <select
            className={inputClass}
            value={selectedId}
            onChange={(e) => handleSelectBase(e.target.value)}
          >
            <option value="">+ Crear nuevo producto dental</option>
            {sorted.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Stock: {p.stock})
              </option>
            ))}
          </select>
        </label>

        {selectedProduct && (
          <div className="sm:col-span-2 inline-flex w-fit items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => setMode('NEW_BATCH')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'NEW_BATCH'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Nuevo lote separado
            </button>
            <button
              type="button"
              onClick={() => setMode('UPDATE_STOCK')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'UPDATE_STOCK'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Sumar a producto existente
            </button>
          </div>
        )}

        {!selectedProduct && (
          <>
            <label className="sm:col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Nombre del producto *
              </span>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Categoría
              </span>
              <input
                className={inputClass}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Unidad</span>
              <input
                className={inputClass}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </label>
          </>
        )}

        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Número de Lote / LOT *
          </span>
          <input
            className={`${inputClass} font-mono`}
            placeholder="Ej: LOT-2026-A04"
            value={lot}
            onChange={(e) => setLot(e.target.value)}
            required
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Fecha de caducidad *
          </span>
          <input
            type="date"
            className={`${inputClass} font-mono tabular-nums`}
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            required
          />
          {expiryPreview && (
            <span
              className={`mt-1 block text-xs font-medium ${
                expiryPreview.key === 'VENCIDO'
                  ? 'text-[var(--rose)]'
                  : expiryPreview.key === 'PROXIMO_30'
                    ? 'text-[var(--amber)]'
                    : 'text-[var(--emerald)]'
              }`}
            >
              {expiryPreview.label} · {expiry}
            </span>
          )}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            {selectedProduct && mode === 'UPDATE_STOCK'
              ? 'Cantidad a sumar *'
              : 'Unidades del lote *'}
          </span>
          <input
            type="number"
            min={1}
            className={`${inputClass} font-mono tabular-nums`}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </label>
        {!(selectedProduct && mode === 'UPDATE_STOCK') && (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Stock mínimo
            </span>
            <input
              type="number"
              min={0}
              className={`${inputClass} font-mono tabular-nums`}
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Ubicación</span>
          <input
            className={inputClass}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Proveedor</span>
          <input
            className={inputClass}
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
          />
        </label>
        {error && (
          <p className="sm:col-span-2 rounded-xl bg-[var(--rose-bg)] px-3 py-2 text-xs font-medium text-[var(--rose)]">
            {error}
          </p>
        )}
        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary}>
            Registrar Lote
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function NewStopModal({
  open,
  nextSequence,
  onClose,
  onSave,
}: {
  open: boolean;
  nextSequence: number;
  onClose: () => void;
  onSave: (stop: Omit<RouteStop, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => void;
}) {
  const [clientName, setClientName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [sequence, setSequence] = useState(String(nextSequence));
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [driverName, setDriverName] = useState('Conductor 1');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setClientName('');
    setAddress('');
    setCity('');
    setSequence(String(nextSequence));
    setContactName('');
    setContactPhone('');
    setItemsSummary('');
    setDriverName('Conductor 1');
    setNotes('');
  }, [open, nextSequence]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !address.trim()) return;
    onSave({
      sequence: sanitizeInt(sequence, 1, 10000, nextSequence),
      clientName: clientName.trim(),
      address: address.trim(),
      city: city.trim(),
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      itemsSummary: itemsSummary.trim() || 'Pedido dental',
      driverName: driverName.trim() || 'Ruta Asignada',
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal open={open} title="Nueva Parada en Hoja de Ruta" onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Clínica / Cliente *
          </span>
          <input
            className={inputClass}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            required
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Dirección para Google Maps *
          </span>
          <input
            className={inputClass}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Comuna / Ciudad
          </span>
          <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Orden</span>
          <input
            type="number"
            min={1}
            className={`${inputClass} font-mono tabular-nums`}
            value={sequence}
            onChange={(e) => setSequence(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Contacto</span>
          <input
            className={inputClass}
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Teléfono</span>
          <input
            className={inputClass}
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Productos / Paquete
          </span>
          <input
            className={inputClass}
            value={itemsSummary}
            onChange={(e) => setItemsSummary(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Conductor asignado
          </span>
          <input
            className={inputClass}
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Notas</span>
          <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary}>
            Agregar a Ruta
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DeliveryStatusModal({
  stop,
  onClose,
  onUpdate,
}: {
  stop: RouteStop | null;
  onClose: () => void;
  onUpdate: (stop: RouteStop, status: RouteStatusKey, notes: string) => void;
}) {
  const [status, setStatus] = useState<RouteStatusKey>('PENDIENTE');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!stop) return;
    setStatus(stop.status);
    setNotes(stop.notes || '');
  }, [stop]);

  if (!stop) return null;

  return (
    <Modal open={Boolean(stop)} title="Estado del Paquete / Envío" onClose={onClose} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="text-sm font-bold text-[var(--text)]">{stop.clientName}</div>
        <div className="flex flex-wrap gap-1.5">
          {ROUTE_STATUSES.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatus(st.key)}
              className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                status === st.key
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-text)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Notas / Nombre de quien recibe
          </span>
          <textarea
            className={inputClass}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdate(stop, status, notes.trim());
              onClose();
            }}
            className={btnPrimary}
          >
            Actualizar Estado
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function OrderModal({
  open,
  prefillProduct,
  onClose,
  onSave,
}: {
  open: boolean;
  prefillProduct: Product | null;
  onClose: () => void;
  onSave: (data: {
    orderType: OrderTypeKey;
    productName: string;
    lot: string;
    quantity: number;
    targetDestination: string;
    notes: string;
  }) => void;
}) {
  const [orderType, setOrderType] = useState<OrderTypeKey>('REPOSICION');
  const [productName, setProductName] = useState('');
  const [lot, setLot] = useState('');
  const [quantity, setQuantity] = useState('20');
  const [targetDestination, setTargetDestination] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setOrderType('REPOSICION');
    setProductName(prefillProduct?.name || '');
    setLot(prefillProduct?.lot || '');
    const suggested = prefillProduct
      ? Math.max(10, prefillProduct.minStock * 2 - prefillProduct.stock)
      : 20;
    setQuantity(String(suggested));
    setTargetDestination(prefillProduct?.supplier || '');
    setNotes('');
  }, [open, prefillProduct]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;
    onSave({
      orderType,
      productName: productName.trim(),
      lot: lot.trim(),
      quantity: sanitizeInt(quantity, 1, 10000000, 1),
      targetDestination: targetDestination.trim(),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal open={open} title="Generar Orden de Bodega" onClose={onClose} maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Tipo de orden
          </span>
          <select
            className={inputClass}
            value={orderType}
            onChange={(e) => setOrderType(e.target.value as OrderTypeKey)}
          >
            <option value="REPOSICION">Reposición</option>
            <option value="DESPACHO">Despacho</option>
            <option value="AJUSTE_LOTE">Ajuste de Lote</option>
          </select>
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Producto *</span>
          <input
            className={inputClass}
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Lote</span>
          <input
            className={`${inputClass} font-mono`}
            value={lot}
            onChange={(e) => setLot(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Cantidad *</span>
          <input
            type="number"
            min={1}
            className={`${inputClass} font-mono tabular-nums`}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Proveedor o destino
          </span>
          <input
            className={inputClass}
            value={targetDestination}
            onChange={(e) => setTargetDestination(e.target.value)}
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Observaciones
          </span>
          <textarea
            className={inputClass}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary}>
            Crear Orden
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function SupplierModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>) => void;
}) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
    setContact('');
    setPhone('');
    setEmail('');
    setCategory('');
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      email: email.trim(),
      category: category.trim(),
    });
    onClose();
  };

  return (
    <Modal open={open} title="Nuevo Proveedor Dental" onClose={onClose} maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
            Razón social *
          </span>
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Contacto</span>
          <input
            className={inputClass}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Teléfono</span>
          <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Email</span>
          <input
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Especialidad</span>
          <input
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </label>
        <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary}>
            Guardar Proveedor
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmDeleteModal({
  open,
  title,
  message,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-sm">
      <p className="text-sm text-[var(--text-secondary)]">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onCancel();
          }}
          className={btnDanger}
        >
          Eliminar
        </button>
      </div>
    </Modal>
  );
}

export function PhotoPreviewModal({
  photoBase64,
  onClose,
}: {
  photoBase64: string | null;
  onClose: () => void;
}) {
  const src = photoBase64 ? `data:image/jpeg;base64,${photoBase64}` : '';
  return (
    <Modal
      open={Boolean(photoBase64 && isSafeImageSrc(src))}
      title="Comprobante Fotográfico"
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      {src && (
        <img
          src={src}
          alt="Comprobante fotográfico de entrega"
          referrerPolicy="no-referrer"
          className="max-h-[70vh] w-full rounded-xl object-contain"
        />
      )}
    </Modal>
  );
}
