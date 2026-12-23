import { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Stethoscope, Truck } from 'lucide-react';
import type { WorkspaceUser } from '../types/erp';
import { isAllowedEmail } from '../utils/erpUtils';
import { btnPrimary, inputClass } from './ErpPrimitives';

export function AuthView({
  onEnterWorkspace,
}: {
  onEnterWorkspace: (user: WorkspaceUser) => void;
}) {
  const [displayName, setDisplayName] = useState('Equipo Mayordent');
  const [email, setEmail] = useState('operaciones@mayordent.cl');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isAllowedEmail(cleanEmail)) {
      setError(
        'Acceso restringido: usa un correo @mayordent.cl, @mayordent.com o @gmail.com.'
      );
      return;
    }
    onEnterWorkspace({
      displayName: displayName.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
    });
  };

  return (
    <div className="hero-gradient flex min-h-screen items-center justify-center p-6">
      <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <section className="space-y-5 text-white lg:col-span-7">
          <div className="inline-flex items-center gap-2.5 text-sm font-bold tracking-tight">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span>DenticStock ERP</span>
          </div>
          <h1 className="max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.6rem]">
            Control dental integral para escritorio y móvil
          </h1>
          <p className="max-w-xl text-base text-white/90">
            Administra catálogo, lotes, fechas de vencimiento, hojas de ruta, proveedores y
            auditorías clínicas desde una sola aplicación web.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-white/95">
            <li className="flex items-start gap-2.5">
              <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" />
              <span>Carga y exportación Excel (.xlsx y .csv) de productos y hojas de ruta.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" />
              <span>Rutas con Google Maps integrado, estados de entrega y foto comprobante.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" />
              <span>4 perfiles operativos: Administrador, Vendedor, Conductor y Bodeguero.</span>
            </li>
          </ul>
        </section>

        <section className="rounded-3xl bg-[var(--surface)] p-7 text-[var(--text)] shadow-2xl lg:col-span-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary-soft)] text-lg font-extrabold text-[var(--primary)]">
            D
          </div>
          <h2 className="mt-4 text-center text-xl font-bold">Acceso Autorizado Mayordent</h2>
          <p className="mt-1 text-center text-xs text-[var(--muted)]">
            @mayordent.cl · @mayordent.com · @gmail.com
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Nombre del operador
              </span>
              <input
                className={inputClass}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Correo corporativo
              </span>
              <input
                type="email"
                className={inputClass}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                required
              />
            </label>
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[var(--rose-bg)] px-3 py-2 text-xs font-medium text-[var(--rose)]"
              >
                {error}
              </div>
            )}
            <button type="submit" className={`${btnPrimary} w-full py-2.5`}>
              Ingresar al ERP Web
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
