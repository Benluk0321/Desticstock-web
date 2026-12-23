import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  Navigation,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ErpRoleKey, RouteStop } from '../types/erp';
import { isSafeImageSrc, mapsUrlForStop } from '../utils/erpUtils';
import {
  btnOutline,
  btnPrimary,
  btnSecondary,
  EmptyState,
  RouteStatusText,
} from './ErpPrimitives';

export function RoutesScreen({
  role,
  routeStops,
  onImportRoutes,
  onAddStop,
  onDownloadTemplate,
  onOpenStatusModal,
  onUploadPhoto,
  onPreviewPhoto,
  onDeleteStop,
}: {
  role: ErpRoleKey;
  routeStops: RouteStop[];
  onImportRoutes: () => void;
  onAddStop: () => void;
  onDownloadTemplate: () => void;
  onOpenStatusModal: (stop: RouteStop) => void;
  onUploadPhoto: (stop: RouteStop) => void;
  onPreviewPhoto: (base64: string) => void;
  onDeleteStop: (stop: RouteStop) => void;
}) {
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const canManage = role === 'ADMIN' || role === 'CONDUCTOR';
  const done = routeStops.filter((s) => s.status === 'ENTREGADO').length;

  useEffect(() => {
    if (!routeStops.length) {
      setSelectedStopId(null);
      return;
    }
    if (!selectedStopId || !routeStops.some((s) => s.id === selectedStopId)) {
      setSelectedStopId(routeStops[0].id);
    }
  }, [routeStops, selectedStopId]);

  const activeStop = routeStops.find((s) => s.id === selectedStopId) || routeStops[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-lg font-bold text-[var(--text)]">
            Hoja de Ruta y Entregas en Tiempo Real
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)] tabular-nums">
            {done} de {routeStops.length} entregas completadas · Google Maps integrado
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onImportRoutes} className={btnPrimary}>
              <Upload className="h-4 w-4" />
              Subir Hoja de Ruta
            </button>
            <button type="button" onClick={onAddStop} className={btnSecondary}>
              <Plus className="h-4 w-4" />
              Nueva Parada
            </button>
            <button type="button" onClick={onDownloadTemplate} className={btnOutline}>
              <Download className="h-4 w-4" />
              Plantilla CSV
            </button>
          </div>
        )}
      </div>

      {!routeStops.length ? (
        <EmptyState
          title="No hay paradas en la hoja de ruta"
          subtitle="Sube un archivo Excel (.xlsx o .csv) con columnas Cliente, Dirección, Comuna, Contacto y Productos."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* List */}
          <div className="space-y-2.5 lg:col-span-5">
            {routeStops.map((s) => {
              const isSelected = activeStop?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStopId(s.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-sm font-bold text-[var(--text)]">
                      #{s.sequence} · {s.clientName}
                    </span>
                    <RouteStatusText status={s.status} />
                  </div>
                  <div className="mt-1 truncate text-xs text-[var(--muted)]">
                    {s.address}
                    {s.city ? `, ${s.city}` : ''}
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs font-medium text-[var(--primary)]">
                    {s.itemsSummary}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail */}
          {activeStop && (
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text)]">
                    Parada #{activeStop.sequence} · {activeStop.clientName}
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--muted)]">
                    {activeStop.address}
                    {activeStop.city ? `, ${activeStop.city}` : ''}
                  </p>
                </div>
                <RouteStatusText status={activeStop.status} />
              </div>

              <div className="space-y-1.5 rounded-xl bg-[var(--surface-subtle)] p-4 text-sm">
                <div className="text-xs font-bold text-[var(--primary)]">
                  Detalle de Carga / Paquete
                </div>
                <div className="text-[var(--text)]">{activeStop.itemsSummary || 'Sin detalle'}</div>
                {(activeStop.contactName || activeStop.contactPhone) && (
                  <div className="text-xs text-[var(--muted)]">
                    Contacto: {[activeStop.contactName, activeStop.contactPhone].filter(Boolean).join(' · ')}
                  </div>
                )}
                <div className="text-xs text-[var(--muted)]">
                  Conductor: {activeStop.driverName || 'Ruta Asignada'}
                </div>
                {activeStop.notes && (
                  <div className="text-xs text-[var(--muted)]">Notas: {activeStop.notes}</div>
                )}
              </div>

              {activeStop.photoBase64 &&
                isSafeImageSrc(`data:image/jpeg;base64,${activeStop.photoBase64}`) && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[var(--emerald)]">
                      Comprobante Fotográfico (pulsa para ampliar)
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewPhoto(activeStop.photoBase64!)}
                      className="block w-full overflow-hidden rounded-xl border border-[var(--border)]"
                    >
                      <img
                        src={`data:image/jpeg;base64,${activeStop.photoBase64}`}
                        alt="Comprobante de entrega"
                        referrerPolicy="no-referrer"
                        className="h-52 w-full object-cover"
                      />
                    </button>
                  </div>
                )}

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                <a
                  href={mapsUrlForStop(activeStop)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={btnPrimary}
                >
                  <Navigation className="h-4 w-4" />
                  Abrir Google Maps
                </a>
                {canManage && (
                  <>
                    <button
                      type="button"
                      disabled={activeStop.status === 'ENTREGADO'}
                      onClick={() => onOpenStatusModal(activeStop)}
                      className={btnSecondary}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {activeStop.status === 'ENTREGADO' ? 'Entregado' : 'Estado Envío'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUploadPhoto(activeStop)}
                      className={btnOutline}
                    >
                      <Camera className="h-4 w-4" />
                      Subir Foto
                    </button>
                  </>
                )}
                {role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => onDeleteStop(activeStop)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[var(--rose)]/30 bg-[var(--rose-bg)] px-3 py-2 text-xs font-semibold text-[var(--rose)] hover:opacity-90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
