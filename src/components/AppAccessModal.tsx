import React, { useState } from 'react';
import {
  X,
  Download,
  Lock,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  FastForward,
} from 'lucide-react';
import type { AppCatalogItem, TrialDurationDays } from '../data/catalog';
import { AppIcon } from './AppIcon';
import {
  formatRemainingTime,
  validateLicenseKey,
  type LicenseStatus,
} from '../utils/licenseStore';

interface AppAccessModalProps {
  open: boolean;
  onClose: () => void;
  app: AppCatalogItem;
  trialDays: TrialDurationDays;
  licenseStatus: LicenseStatus;
  remainingMs: number;
  licenseKey: string | null;
  onActivateTrial: () => void;
  onExpireNow: () => void;
  onSubmitLicenseKey: (key: string) => void;
}

export const AppAccessModal: React.FC<AppAccessModalProps> = ({
  open,
  onClose,
  app,
  trialDays,
  licenseStatus,
  remainingMs,
  licenseKey,
  onActivateTrial,
  onExpireNow,
  onSubmitLicenseKey,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const formatted = formatRemainingTime(remainingMs);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLicenseKey(keyInput, app.defaultKeyPrefix)) {
      setError(`Clave inválida. Puedes probar con ${app.defaultKeyPrefix}-DEMO-OPEN o generar una en Licencias.`);
      return;
    }
    setError('');
    onSubmitLicenseKey(keyInput.trim().toUpperCase());
    setKeyInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-app-title"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-[#121216] border border-white/15 shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-7">
          <div className="flex items-center gap-4 mb-6">
            <div className={licenseStatus === 'expired' ? 'grayscale opacity-75' : ''}>
              <AppIcon app={app} size={64} />
            </div>
            <div className="min-w-0 pr-8">
              <p className="text-xs text-zinc-400">
                {app.category} <span aria-hidden="true">·</span> v{app.version}
              </p>
              <h3 id="modal-app-title" className="text-xl font-bold text-white truncate">
                {app.name}
              </h3>
            </div>
          </div>

          {licenseStatus === 'unstarted' && (
            <div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {app.description}
              </p>
              <div className="mt-5 p-4 rounded-xl bg-[#09090B] border border-white/10">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-zinc-400">Duración de la prueba</span>
                  <span className="font-semibold text-[#E5A93C]">{trialDays} días gratis</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Después de vencer</span>
                  <span className="text-zinc-200">{app.priceLabel}</span>
                </div>
              </div>
              <p className="mt-3 text-xs text-zinc-500">
                Al continuar se registra el inicio de tu prueba de {trialDays} días en este navegador y podrás acceder al enlace de instalación.
              </p>
              <button
                type="button"
                onClick={onActivateTrial}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Activar prueba de {trialDays} días</span>
              </button>
            </div>
          )}

          {licenseStatus === 'trial' && (
            <div>
              <div className="p-4 rounded-xl bg-[#09090B] border border-[#E5A93C]/30 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm text-[#E5A93C] font-medium">
                  <Clock className="w-4 h-4" />
                  <span>Prueba activa</span>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-white">
                  {formatted.compact}
                </span>
              </div>

              <p className="mt-4 text-sm text-zinc-300 leading-relaxed">
                Tu periodo de prueba está activo. Usa el botón de descarga para abrir el instalador configurado de {app.name}.
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <a
                  href={app.installUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-sm font-semibold transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Ir a instalar {app.name}</span>
                </a>
                <button
                  type="button"
                  onClick={onExpireNow}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5 text-red-400" />
                  <span>Vista previa de pantalla bloqueada</span>
                </button>
              </div>
            </div>
          )}

          {licenseStatus === 'expired' && (
            <div>
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/35 flex items-start gap-3">
                <Lock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Periodo de prueba finalizado
                  </p>
                  <p className="mt-1 text-xs text-red-200/85 leading-relaxed">
                    Para seguir usando {app.name}, adquiere tu licencia ({app.priceLabel}) y activa tu clave de acceso.
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs text-zinc-400">
                Contacto de pago: <span className="text-zinc-200 font-medium">{app.paymentContact}</span>
              </p>

              <form onSubmit={handleUnlock} className="mt-4">
                <label htmlFor="modal-license-input" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Ingresar clave de licencia
                </label>
                <div className="flex gap-2">
                  <input
                    id="modal-license-input"
                    type="text"
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      setError('');
                    }}
                    placeholder={`${app.defaultKeyPrefix}-XXXX-XXXX`}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-[#09090B] border border-white/15 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-[#E5A93C]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Activar</span>
                  </button>
                </div>
                {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
              </form>
            </div>
          )}

          {licenseStatus === 'licensed' && (
            <div>
              <div className="p-4 rounded-xl bg-emerald-950/35 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Licencia verificada</p>
                  <p className="mt-1 font-mono text-xs text-emerald-200/80">{licenseKey}</p>
                </div>
              </div>
              <a
                href={app.installUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-semibold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Abrir {app.name}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
