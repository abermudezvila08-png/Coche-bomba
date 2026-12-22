import React, { useState } from 'react';
import {
  Clock,
  FastForward,
  KeyRound,
  Lock,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Percent,
} from 'lucide-react';
import type { AppCatalogItem, RoleMeta, TrialDurationDays } from '../data/catalog';
import { AppIcon } from './AppIcon';
import {
  evaluateLicense,
  formatRemainingTime,
  generateLicenseKey,
  validateLicenseKey,
  type AppLicenseRecord,
} from '../utils/licenseStore';

interface TrialLicensePanelProps {
  apps: AppCatalogItem[];
  selectedAppId: string;
  onSelectApp: (id: string) => void;
  records: Record<string, AppLicenseRecord>;
  nowMs: number;
  activeRole: RoleMeta;
  onStartTrial: (appId: string, days: TrialDurationDays) => void;
  onExpireNow: (appId: string) => void;
  onResetLicense: (appId: string) => void;
  onApplyLicenseKey: (appId: string, key: string) => void;
  onUpdateAppMeta: (appId: string, patch: Partial<AppCatalogItem>) => void;
}

export const TrialLicensePanel: React.FC<TrialLicensePanelProps> = ({
  apps,
  selectedAppId,
  onSelectApp,
  records,
  nowMs,
  activeRole,
  onStartTrial,
  onExpireNow,
  onResetLicense,
  onApplyLicenseKey,
  onUpdateAppMeta,
}) => {
  const [generatedKey, setGeneratedKey] = useState('');
  const [testKeyInput, setTestKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);

  const selectedApp = apps.find((a) => a.id === selectedAppId) || apps[0];
  const record = records[selectedApp.id] || {
    appId: selectedApp.id,
    trialDays: 7 as TrialDurationDays,
    activatedAt: null,
    simulatedOffsetMs: 0,
    licensed: false,
    licenseKey: null,
    licensedAt: null,
  };
  const statusInfo = evaluateLicense(record, nowMs);
  const formatted = formatRemainingTime(statusInfo.remainingMs);

  const handleGenerate = () => {
    const key = generateLicenseKey(selectedApp.defaultKeyPrefix);
    setGeneratedKey(key);
    setTestKeyInput(key);
    setKeyError('');
  };

  const handleCopyKey = async () => {
    if (!generatedKey) return;
    try {
      await navigator.clipboard.writeText(generatedKey);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 1800);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  const handleActivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLicenseKey(testKeyInput, selectedApp.defaultKeyPrefix)) {
      setKeyError(
        `Clave no válida. Genera una clave para ${selectedApp.name} o usa ${selectedApp.defaultKeyPrefix}-DEMO-OPEN.`,
      );
      return;
    }
    setKeyError('');
    onApplyLicenseKey(selectedApp.id, testKeyInput.trim().toUpperCase());
  };

  const marginPct = selectedApp.wholesaleMarginPct ?? 30;

  return (
    <section id="licencias" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-[#E5A93C] mb-2">
            02. Control de licencias <span aria-hidden="true">·</span> Rol: {activeRole.label}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Temporizador de prueba y bloqueo automático
          </h2>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
            Gestiona el periodo de prueba (3, 7 o 30 días) de la aplicación seleccionada. Adelanta el reloj para comprobar cómo se bloquea y cómo se activa la licencia según los permisos de tu rol.
          </p>
        </div>
      </div>

      {/* Quick switcher (shows selected + first 5 to stay crisp with 50 apps) */}
      <div className="flex flex-wrap gap-2 mb-8">
        {apps.slice(0, 6).map((a) => {
          const rec = records[a.id];
          const evalInfo = rec ? evaluateLicense(rec, nowMs) : null;
          const active = a.id === selectedApp.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                onSelectApp(a.id);
                setGeneratedKey('');
                setKeyError('');
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-sm transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-zinc-900 border-[#E5A93C]/70 text-white'
                  : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
              }`}
            >
              <AppIcon app={a} size={22} />
              <span className="font-medium max-w-[130px] truncate">{a.name}</span>
              <span className="text-xs text-zinc-500">
                {evalInfo?.status === 'licensed'
                  ? 'Licencia'
                  : evalInfo?.status === 'expired'
                  ? 'Vencida'
                  : evalInfo?.status === 'trial'
                  ? 'Prueba'
                  : 'Lista'}
              </span>
            </button>
          );
        })}
        {apps.length > 6 && (
          <a
            href="#catalogo"
            className="inline-flex items-center px-3.5 py-2 rounded-lg border border-white/10 text-xs text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
          >
            Ver las {apps.length} apps en catálogo
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Live countdown & preview simulator */}
        <div className="lg:col-span-7 rounded-xl bg-[#121216] border border-white/10 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/8">
              <div className="flex items-center gap-4">
                <AppIcon app={selectedApp} size={56} />
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedApp.name}</h3>
                  <p className="text-xs text-zinc-400">
                    {selectedApp.category} <span aria-hidden="true">·</span> {selectedApp.priceLabel}
                  </p>
                  {(activeRole.id === 'distribuidor' || activeRole.id === 'admin') && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#E5A93C]">
                      <Percent className="w-3 h-3" />
                      <span>Margen distribuidor: {marginPct}%</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Estado actual</p>
                <p
                  className={`mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold ${
                    statusInfo.status === 'licensed'
                      ? 'text-emerald-400'
                      : statusInfo.status === 'expired'
                      ? 'text-red-400'
                      : statusInfo.status === 'trial'
                      ? 'text-[#E5A93C]'
                      : 'text-zinc-200'
                  }`}
                >
                  {statusInfo.status === 'licensed' && <ShieldCheck className="w-4 h-4" />}
                  {statusInfo.status === 'expired' && <Lock className="w-4 h-4" />}
                  {statusInfo.status === 'trial' && <Clock className="w-4 h-4" />}
                  <span>
                    {statusInfo.status === 'licensed'
                      ? 'Licencia activa permanente'
                      : statusInfo.status === 'expired'
                      ? 'Bloqueada por vencimiento'
                      : statusInfo.status === 'trial'
                      ? 'En periodo de prueba'
                      : 'Sin iniciar'}
                  </span>
                </p>
              </div>
            </div>

            {statusInfo.status !== 'licensed' && (
              <div className="py-7">
                <div className="grid grid-cols-4 gap-3 text-center">
                  {[
                    { val: formatted.days, label: 'Días' },
                    { val: formatted.hours, label: 'Horas' },
                    { val: formatted.minutes, label: 'Min' },
                    { val: formatted.seconds, label: 'Seg' },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-lg bg-[#09090B] py-4 px-2 border border-white/8"
                    >
                      <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-white">
                        {unit.val}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">{unit.label}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 h-2 rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      statusInfo.status === 'expired' ? 'bg-red-600' : 'bg-[#E5A93C]'
                    }`}
                    style={{ width: `${Math.round(statusInfo.progressFraction * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {statusInfo.status === 'licensed' && (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="text-base font-semibold text-white">
                  Aplicación desbloqueada sin límite de tiempo
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-400">
                  Clave registrada: {record.licenseKey}
                </p>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-white/8 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onStartTrial(selectedApp.id, record.trialDays)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>Iniciar {record.trialDays} días</span>
            </button>
            <button
              type="button"
              onClick={() => onExpireNow(selectedApp.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-xs font-medium text-red-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Simular vencimiento</span>
            </button>
            <button
              type="button"
              onClick={() => onResetLicense(selectedApp.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-transparent hover:bg-zinc-900 border border-white/10 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar demo</span>
            </button>
          </div>
        </div>

        {/* Right: Role-aware License generator & pricing editor */}
        <div className="lg:col-span-5 rounded-xl bg-[#121216] border border-white/10 p-6 flex flex-col gap-6">
          {activeRole.canGenerateKeys ? (
            <div>
              <h3 className="text-base font-semibold text-white">Generar clave de desbloqueo</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Disponible para {activeRole.label}. Crea una clave válida tras confirmar el pago.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Generar clave</span>
                </button>
                {generatedKey && (
                  <button
                    type="button"
                    onClick={handleCopyKey}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 font-mono text-xs text-zinc-100 hover:border-white/30 transition-colors cursor-pointer"
                  >
                    <span>{generatedKey}</span>
                    {copiedKey ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
              <p className="text-xs font-semibold text-zinc-200 mb-1">
                Generador reservado a Administrador o Distribuidor
              </p>
              <p className="text-xs text-zinc-500">
                Con el rol {activeRole.label} puedes probar el desbloqueo ingresando una clave existente.
              </p>
            </div>
          )}

          <form onSubmit={handleActivateSubmit} className="pt-5 border-t border-white/8">
            <label htmlFor="license-test-input" className="block text-xs font-medium text-zinc-300 mb-2">
              Probar activación de licencia
            </label>
            <div className="flex gap-2">
              <input
                id="license-test-input"
                type="text"
                value={testKeyInput}
                onChange={(e) => {
                  setTestKeyInput(e.target.value);
                  setKeyError('');
                }}
                placeholder={`${selectedApp.defaultKeyPrefix}-XXXX-XXXX`}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-[#E5A93C]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Activar
              </button>
            </div>
            {keyError && <p className="mt-2 text-xs text-red-400">{keyError}</p>}
          </form>

          {activeRole.canEditPricing && (
            <div className="pt-5 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="app-price-input" className="block text-xs text-zinc-400 mb-1">
                  Precio mostrado
                </label>
                <input
                  id="app-price-input"
                  type="text"
                  value={selectedApp.priceLabel}
                  onChange={(e) => onUpdateAppMeta(selectedApp.id, { priceLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="app-contact-input" className="block text-xs text-zinc-400 mb-1">
                  Contacto de pago
                </label>
                <input
                  id="app-contact-input"
                  type="text"
                  value={selectedApp.paymentContact}
                  onChange={(e) =>
                    onUpdateAppMeta(selectedApp.id, { paymentContact: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="app-margin-input" className="block text-xs text-zinc-400 mb-1">
                  Margen distribuidor (%)
                </label>
                <input
                  id="app-margin-input"
                  type="number"
                  min={0}
                  max={80}
                  value={marginPct}
                  onChange={(e) =>
                    onUpdateAppMeta(selectedApp.id, {
                      wholesaleMarginPct: Math.min(80, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 font-mono text-xs text-white"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
