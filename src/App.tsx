import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Play, Shield, Users } from 'lucide-react';
import {
  INITIAL_APPS,
  MAX_APPS,
  REVEAL_VARIANTS,
  THEME_SCENES,
  TRIAL_OPTIONS,
  USER_ROLES,
  type AppCatalogItem,
  type RevealVariantKey,
  type TrialDurationDays,
  type UserRoleId,
} from './data/catalog';
import { AppIcon } from './components/AppIcon';
import { CarExplosionStage } from './components/CarExplosionStage';
import { AppCatalogSection } from './components/AppCatalogSection';
import { TrialLicensePanel } from './components/TrialLicensePanel';
import { ShareSection } from './components/ShareSection';
import { WorkspaceHubSection } from './components/WorkspaceHubSection';
import { AiDesignStudioSection } from './components/AiDesignStudioSection';
import { UserGuideSection } from './components/UserGuideSection';
import { AppAccessModal } from './components/AppAccessModal';
import { revealAudio } from './utils/audioSfx';
import {
  evaluateLicense,
  formatRemainingTime,
  getOrCreateRecord,
  loadAllLicenseRecords,
  saveAllLicenseRecords,
  type AppLicenseRecord,
} from './utils/licenseStore';

const APP_MODE = (typeof window !== 'undefined'
  ? (window as unknown as { __FO_MODE__?: 'katedral' | 'personal' }).__FO_MODE__
  : undefined) || 'katedral';
const SHOW_GOOGLE_HUB = APP_MODE !== 'personal';

const CUSTOM_APPS_STORAGE_KEY = 'autoreveal_apps_v2';

function loadSavedApps(): AppCatalogItem[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_APPS_STORAGE_KEY);
    if (!raw) return INITIAL_APPS;
    const parsed = JSON.parse(raw) as AppCatalogItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed.slice(0, MAX_APPS) : INITIAL_APPS;
  } catch {
    return INITIAL_APPS;
  }
}

export default function App() {
  const [apps, setApps] = useState<AppCatalogItem[]>(() =>
    typeof window !== 'undefined' ? loadSavedApps() : INITIAL_APPS,
  );
  const [selectedAppId, setSelectedAppId] = useState<string>('linea-vts');
  const [selectedVariant, setSelectedVariant] = useState<RevealVariantKey>('auto');
  const [selectedSceneId, setSelectedSceneId] = useState<string>('crimson');
  const [trialDays, setTrialDays] = useState<TrialDurationDays>(7);
  const [activeRoleId, setActiveRoleId] = useState<UserRoleId>('admin');
  const [protectVisual, setProtectVisual] = useState<boolean>(true);
  const [watermarkText, setWatermarkText] = useState<string>('AutoReveal · Protegido');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [slowMoUltra, setSlowMoUltra] = useState(false);
  const [isPublicView, setIsPublicView] = useState(false);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [triggerKey, setTriggerKey] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [records, setRecords] = useState<Record<string, AppLicenseRecord>>(() =>
    typeof window !== 'undefined' ? loadAllLicenseRecords() : {},
  );

  // Hydrate URL query parameters so shared links open the exact app, scene & trial
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramApp = params.get('app');
    const paramScene = params.get('escena') || params.get('auto');
    const paramDias = Number(params.get('dias'));
    const paramVista = params.get('vista');
    const paramWm = params.get('wm');
    const paramRol = params.get('rol') as UserRoleId | null;

    if (paramApp && apps.some((a) => a.id === paramApp)) {
      setSelectedAppId(paramApp);
    }
    if (paramScene) {
      const found = THEME_SCENES.find((s) => s.id === paramScene);
      if (found) {
        setSelectedSceneId(found.id);
        setSelectedVariant(found.variant);
      }
    }
    if (paramDias === 3 || paramDias === 7 || paramDias === 30) {
      setTrialDays(paramDias);
    }
    if (paramWm === '0') {
      setProtectVisual(false);
    }
    if (paramRol && USER_ROLES.some((r) => r.id === paramRol)) {
      setActiveRoleId(paramRol);
    }
    if (paramVista === 'publica') {
      setIsPublicView(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveAllLicenseRecords(records);
  }, [records]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_APPS_STORAGE_KEY, JSON.stringify(apps));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [apps]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    revealAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const activeRole = useMemo(
    () => USER_ROLES.find((r) => r.id === activeRoleId) || USER_ROLES[0],
    [activeRoleId],
  );

  const selectedApp = useMemo(
    () => apps.find((a) => a.id === selectedAppId) || apps[0],
    [apps, selectedAppId],
  );

  const scenesForVariant = useMemo(
    () => THEME_SCENES.filter((s) => s.variant === selectedVariant),
    [selectedVariant],
  );

  const selectedScene = useMemo(
    () => THEME_SCENES.find((s) => s.id === selectedSceneId) || scenesForVariant[0] || THEME_SCENES[0],
    [scenesForVariant, selectedSceneId],
  );

  const currentRecord = useMemo(
    () => getOrCreateRecord(records, selectedApp.id, trialDays),
    [records, selectedApp.id, trialDays],
  );

  const currentEval = useMemo(
    () => evaluateLicense(currentRecord, nowMs),
    [currentRecord, nowMs],
  );

  const remainingFormatted = useMemo(
    () => formatRemainingTime(currentEval.remainingMs),
    [currentEval.remainingMs],
  );

  const handleSelectVariant = (variant: RevealVariantKey) => {
    setSelectedVariant(variant);
    const first = THEME_SCENES.find((s) => s.variant === variant);
    if (first) setSelectedSceneId(first.id);
  };

  const handleSelectApp = (id: string) => {
    setSelectedAppId(id);
    const appObj = apps.find((a) => a.id === id);
    if (appObj?.preferredThemeId) {
      const pref = THEME_SCENES.find((s) => s.id === appObj.preferredThemeId);
      if (pref) {
        setSelectedVariant(pref.variant);
        setSelectedSceneId(pref.id);
      }
    }
  };

  const handleSelectRole = (roleId: UserRoleId) => {
    setActiveRoleId(roleId);
    if (roleId === 'cliente') {
      setIsPublicView(true);
    }
  };

  const handleSetTrialDays = (days: TrialDurationDays) => {
    setTrialDays(days);
    setRecords((prev) => {
      const existing = getOrCreateRecord(prev, selectedApp.id, days);
      return {
        ...prev,
        [selectedApp.id]: { ...existing, trialDays: days },
      };
    });
  };

  const handleStartTrial = (appId: string, days: TrialDurationDays) => {
    setRecords((prev) => {
      const existing = getOrCreateRecord(prev, appId, days);
      return {
        ...prev,
        [appId]: {
          ...existing,
          trialDays: days,
          activatedAt: Date.now(),
          simulatedOffsetMs: 0,
          licensed: false,
          licenseKey: null,
          licensedAt: null,
        },
      };
    });
  };

  const handleExpireNow = (appId: string) => {
    setRecords((prev) => {
      const existing = getOrCreateRecord(prev, appId, trialDays);
      const baseTime = existing.activatedAt ?? Date.now();
      return {
        ...prev,
        [appId]: {
          ...existing,
          activatedAt: baseTime,
          simulatedOffsetMs: existing.trialDays * 24 * 60 * 60 * 1000 + 5000,
          licensed: false,
        },
      };
    });
  };

  const handleResetLicense = (appId: string) => {
    setRecords((prev) => ({
      ...prev,
      [appId]: {
        appId,
        trialDays,
        activatedAt: null,
        simulatedOffsetMs: 0,
        licensed: false,
        licenseKey: null,
        licensedAt: null,
      },
    }));
  };

  const handleApplyLicenseKey = (appId: string, key: string) => {
    setRecords((prev) => {
      const existing = getOrCreateRecord(prev, appId, trialDays);
      return {
        ...prev,
        [appId]: {
          ...existing,
          licensed: true,
          licenseKey: key,
          licensedAt: Date.now(),
        },
      };
    });
  };

  const handleUpdateAppMeta = (appId: string, patch: Partial<AppCatalogItem>) => {
    setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, ...patch } : a)));
  };

  const handleAddApp = (item: AppCatalogItem) => {
    setApps((prev) => {
      if (prev.length >= MAX_APPS) return prev;
      return [...prev, item];
    });
    setSelectedAppId(item.id);
    if (item.preferredThemeId) {
      const pref = THEME_SCENES.find((s) => s.id === item.preferredThemeId);
      if (pref) {
        setSelectedVariant(pref.variant);
        setSelectedSceneId(pref.id);
      }
    }
  };

  const handleAddBatchApps = (items: AppCatalogItem[]) => {
    setApps((prev) => [...prev, ...items].slice(0, MAX_APPS));
  };

  const handleDuplicateApp = (id: string) => {
    setApps((prev) => {
      if (prev.length >= MAX_APPS) return prev;
      const src = prev.find((a) => a.id === id);
      if (!src) return prev;
      const clone: AppCatalogItem = {
        ...src,
        id: `${src.id}-copy-${Date.now()}`,
        name: `${src.name} copia`.slice(0, 24),
      };
      return [...prev, clone];
    });
  };

  const handleDeleteApp = (id: string) => {
    setApps((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((a) => a.id !== id);
      if (selectedAppId === id && next[0]) {
        setSelectedAppId(next[0].id);
      }
      return next;
    });
  };

  const handleTriggerFromHeader = () => {
    const stageEl = document.getElementById('escenario');
    if (stageEl) {
      stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTriggerKey((k) => k + 1);
  };

  // Dedicated recipient-only fullscreen pure marketing experience
  if (isPublicView) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col justify-center px-4 py-8 sm:px-8">
        <div className="max-w-6xl w-full mx-auto">
          <div className="mb-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setIsPublicView(false);
                if (activeRoleId === 'cliente') setActiveRoleId('admin');
              }}
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al estudio</span>
            </button>
            <span className="text-xs text-zinc-500 truncate">
              {selectedApp.name} <span aria-hidden="true">·</span> {selectedScene.name}
            </span>
          </div>

          <CarExplosionStage
            app={selectedApp}
            scene={selectedScene}
            trialDays={trialDays}
            licenseStatus={currentEval.status}
            remainingCompact={remainingFormatted.compact}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            slowMoUltra={slowMoUltra}
            onToggleSlowMo={() => setSlowMoUltra((s) => !s)}
            protectVisual={protectVisual}
            watermarkText={watermarkText}
            onTriggerRevealComplete={() => {
              // Transparent — trial activation remains user-initiated
            }}
            onOpenInstallModal={() => setAccessModalOpen(true)}
            onOpenLicenseModal={() => setAccessModalOpen(true)}
            isPublicFullscreen
            onToggleFullscreen={() => {
              setIsPublicView(false);
              if (activeRoleId === 'cliente') setActiveRoleId('admin');
            }}
            externalTriggerKey={triggerKey}
          />
        </div>

        <AppAccessModal
          open={accessModalOpen}
          onClose={() => setAccessModalOpen(false)}
          app={selectedApp}
          trialDays={trialDays}
          licenseStatus={currentEval.status}
          remainingMs={currentEval.remainingMs}
          licenseKey={currentRecord.licenseKey}
          onActivateTrial={() => handleStartTrial(selectedApp.id, trialDays)}
          onExpireNow={() => handleExpireNow(selectedApp.id)}
          onSubmitLicenseKey={(key) => handleApplyLicenseKey(selectedApp.id, key)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            AutoReveal
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a href="#escenario" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Escenario
            </a>
            <a href="#catalogo" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Catálogo
            </a>
            {SHOW_GOOGLE_HUB && (
              <a href="#workspace" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Workspace
              </a>
            )}
            <a href="#ia" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              IA
            </a>
            <a href="#guia" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Guía
            </a>
          </nav>

          <button
            type="button"
            onClick={handleTriggerFromHeader}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Probar efecto</span>
          </button>
        </div>
      </header>

      <main id="inicio" className="max-w-7xl mx-auto px-5 sm:px-8 pb-24">
        {/* Hero + Role Toolbar + Studio Stage */}
        <section id="escenario" className="pt-10 sm:pt-12 pb-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#E5A93C] mb-3">
                5 variantes visuales <span aria-hidden="true">·</span> Hasta 50 aplicaciones <span aria-hidden="true">·</span> Roles diferenciados
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
                Entrada limpia, impacto en cámara lenta y control de licencias
              </h1>
              <p className="mt-4 text-base text-zinc-400 leading-relaxed">
                El vehículo o figura llega sin letras ni botones — puro marketing visual. Al estacionar aparece el botón, el estallido cuartea la pantalla y tu aplicación queda lista para activar su prueba de 3, 7 o 30 días.
              </p>
            </div>

            {/* Workspace Role Selector (outside Top Bar!) */}
            <div className="shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-2">
                <Users className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>Rol activo</span>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#121216] border border-white/10">
                {USER_ROLES.map((role) => {
                  const active = role.id === activeRoleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => handleSelectRole(role.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#E5A93C] text-zinc-950 font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 max-w-sm">
                {activeRole.summary}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Primary visual anchor */}
            <div className="xl:col-span-8">
              <CarExplosionStage
                app={selectedApp}
                scene={selectedScene}
                trialDays={trialDays}
                licenseStatus={currentEval.status}
                remainingCompact={remainingFormatted.compact}
                soundEnabled={soundEnabled}
                onToggleSound={() => setSoundEnabled((s) => !s)}
                slowMoUltra={slowMoUltra}
                onToggleSlowMo={() => setSlowMoUltra((s) => !s)}
                protectVisual={protectVisual}
                watermarkText={watermarkText}
                onTriggerRevealComplete={() => {
                  // Keep activation user-initiated
                }}
                onOpenInstallModal={() => setAccessModalOpen(true)}
                onOpenLicenseModal={() => setAccessModalOpen(true)}
                isPublicFullscreen={false}
                onToggleFullscreen={() => setIsPublicView(true)}
                externalTriggerKey={triggerKey}
              />
            </div>

            {/* Right configurator rail */}
            <aside className="xl:col-span-4 rounded-xl bg-[#121216] border border-white/10 p-6 flex flex-col gap-5">
              {/* Variant selector (5 creative variants) */}
              <div>
                <h2 className="text-sm font-semibold text-white mb-2.5">1. Variante visual (5 opciones)</h2>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#09090B] border border-white/10">
                  {REVEAL_VARIANTS.map((v) => {
                    const active = selectedVariant === v.key;
                    return (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => handleSelectVariant(v.key)}
                        className={`py-2 px-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-zinc-100 text-zinc-950 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-zinc-500">
                  {REVEAL_VARIANTS.find((v) => v.key === selectedVariant)?.entranceLabel}
                </p>

                {/* Scene thumbnails inside selected variant */}
                <div
                  className={`mt-3 grid gap-2 ${
                    scenesForVariant.length === 1 ? 'grid-cols-1' : 'grid-cols-3'
                  }`}
                >
                  {scenesForVariant.map((preset) => {
                    const active = preset.id === selectedScene.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedSceneId(preset.id)}
                        className={`group rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#E5A93C] ring-1 ring-[#E5A93C]/40'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className={`${scenesForVariant.length === 1 ? 'h-24' : 'aspect-video'} overflow-hidden bg-zinc-950`}>
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="p-1.5 bg-[#09090B]">
                          <p className="text-[11px] font-medium text-zinc-200 truncate">
                            {preset.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active App selector */}
              <div className="pt-4 border-t border-white/8">
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-sm font-semibold text-white">2. Aplicación montada</h2>
                  <a href="#catalogo" className="text-xs font-medium text-[#E5A93C] hover:text-[#f0b94f]">
                    Ver {apps.length}/{MAX_APPS}
                  </a>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#09090B] border border-white/10 mb-2.5">
                  <AppIcon app={selectedApp} size={40} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{selectedApp.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {selectedApp.category} <span aria-hidden="true">·</span> {selectedApp.priceLabel}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {apps.slice(0, 4).map((appItem) => (
                    <button
                      key={appItem.id}
                      type="button"
                      onClick={() => handleSelectApp(appItem.id)}
                      className={`flex items-center gap-2 p-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                        appItem.id === selectedApp.id
                          ? 'bg-zinc-900 border-[#E5A93C] text-white'
                          : 'bg-[#09090B] border-white/8 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <AppIcon app={appItem} size={24} className="shrink-0" />
                      <span className="text-[11px] font-medium truncate">{appItem.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Trial duration */}
              <div className="pt-4 border-t border-white/8">
                <h2 className="text-sm font-semibold text-white mb-2.5">3. Duración de la prueba</h2>
                <div className="grid grid-cols-3 gap-2">
                  {TRIAL_OPTIONS.map((opt) => {
                    const active = trialDays === opt.days;
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() => handleSetTrialDays(opt.days)}
                        className={`py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E5A93C] text-zinc-950 border-[#E5A93C] font-semibold'
                            : 'bg-[#09090B] text-zinc-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs leading-tight">{opt.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            active ? 'text-zinc-900/80' : 'text-zinc-500'
                          }`}
                        >
                          {opt.sublabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Canvas Anti-Copy Protection */}
              <div className="pt-4 border-t border-white/8">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="protect-visual-toggle"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#E5A93C]" />
                    <span>Protección contra copia</span>
                  </label>
                  <button
                    id="protect-visual-toggle"
                    type="button"
                    disabled={!activeRole.canEditWatermark}
                    onClick={() => setProtectVisual((v) => !v)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      protectVisual
                        ? 'bg-[#E5A93C] text-zinc-950'
                        : 'bg-zinc-900 text-zinc-400 border border-white/10'
                    }`}
                  >
                    {protectVisual ? 'Activa' : 'Inactiva'}
                  </button>
                </div>
                <input
                  type="text"
                  disabled={!activeRole.canEditWatermark || !protectVisual}
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="Marca de agua en el lienzo"
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 text-xs text-zinc-200 disabled:opacity-45"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Integrada en los píxeles del lienzo con clic derecho y arrastre deshabilitados.
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* Expandable Catalog up to 50 applications */}
        <AppCatalogSection
          apps={apps}
          selectedAppId={selectedApp.id}
          canManageCatalog={activeRole.canManageCatalog}
          onSelectApp={handleSelectApp}
          onAddApp={handleAddApp}
          onAddBatchApps={handleAddBatchApps}
          onDuplicateApp={handleDuplicateApp}
          onDeleteApp={handleDeleteApp}
        />

        {/* Trial & License Manager */}
        <TrialLicensePanel
          apps={apps}
          selectedAppId={selectedApp.id}
          onSelectApp={handleSelectApp}
          records={records}
          nowMs={nowMs}
          activeRole={activeRole}
          onStartTrial={handleStartTrial}
          onExpireNow={handleExpireNow}
          onResetLicense={handleResetLicense}
          onApplyLicenseKey={handleApplyLicenseKey}
          onUpdateAppMeta={handleUpdateAppMeta}
        />

        {/* WhatsApp / Facebook Share Preview */}
        {activeRole.canShareCampaign && (
          <ShareSection
            app={selectedApp}
            scene={selectedScene}
            trialDays={trialDays}
            activeRole={activeRole}
            protectVisual={protectVisual}
            onOpenPublicView={() => setIsPublicView(true)}
          />
        )}

        {/* Google Workspace Hub (Gmail, Calendar, Contacts, Drive) · en espera de API */}
        {SHOW_GOOGLE_HUB && (
          <WorkspaceHubSection
            apps={apps}
            selectedApp={selectedApp}
            selectedScene={selectedScene}
            trialDays={trialDays}
          />
        )}

        {/* AI Product Design & Improvement Studio */}
        <AiDesignStudioSection
          selectedApp={selectedApp}
          trialDays={trialDays}
          currentVariant={selectedVariant}
          onApplyProductChanges={(patch) => {
            if (patch.variant) {
              handleSelectVariant(patch.variant);
            }
            if (patch.trialDays) {
              handleSetTrialDays(patch.trialDays);
            }
            const appPatch: Partial<AppCatalogItem> = {};
            if (patch.description !== undefined) appPatch.description = patch.description;
            if (patch.priceLabel !== undefined) appPatch.priceLabel = patch.priceLabel;
            if (patch.wholesaleMarginPct !== undefined) {
              appPatch.wholesaleMarginPct = patch.wholesaleMarginPct;
            }
            if (patch.accentHex !== undefined) appPatch.accentHex = patch.accentHex;
            if (patch.iconVariant !== undefined) appPatch.iconVariant = patch.iconVariant;
            if (patch.customIconDataUrl !== undefined) {
              appPatch.customIconDataUrl = patch.customIconDataUrl;
            }
            if (Object.keys(appPatch).length > 0) {
              handleUpdateAppMeta(selectedApp.id, appPatch);
            }
          }}
        />

        {/* Complete Step-by-step User Guide */}
        <UserGuideSection />
      </main>

      <footer className="border-t border-white/10 py-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>AutoReveal Studio</span>
          <span>
            5 variantes visuales <span aria-hidden="true">·</span> Hasta {MAX_APPS} aplicaciones <span aria-hidden="true">·</span> Lienzo protegido
          </span>
        </div>
      </footer>

      <AppAccessModal
        open={accessModalOpen}
        onClose={() => setAccessModalOpen(false)}
        app={selectedApp}
        trialDays={trialDays}
        licenseStatus={currentEval.status}
        remainingMs={currentEval.remainingMs}
        licenseKey={currentRecord.licenseKey}
        onActivateTrial={() => handleStartTrial(selectedApp.id, trialDays)}
        onExpireNow={() => handleExpireNow(selectedApp.id)}
        onSubmitLicenseKey={(key) => handleApplyLicenseKey(selectedApp.id, key)}
      />
    </div>
  );
}
