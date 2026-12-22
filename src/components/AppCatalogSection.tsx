import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Copy,
  Upload,
  Sparkles,
  Check,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  APP_CATEGORIES,
  MAX_APPS,
  SAMPLE_EXPANSION_BLUEPRINTS,
  THEME_SCENES,
  type AppCatalogItem,
} from '../data/catalog';
import { AppIcon } from './AppIcon';

interface AppCatalogSectionProps {
  apps: AppCatalogItem[];
  selectedAppId: string;
  canManageCatalog: boolean;
  onSelectApp: (id: string) => void;
  onAddApp: (item: AppCatalogItem) => void;
  onAddBatchApps: (items: AppCatalogItem[]) => void;
  onDuplicateApp: (id: string) => void;
  onDeleteApp: (id: string) => void;
}

export const AppCatalogSection: React.FC<AppCatalogSectionProps> = ({
  apps,
  selectedAppId,
  canManageCatalog,
  onSelectApp,
  onAddApp,
  onAddBatchApps,
  onDuplicateApp,
  onDeleteApp,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(APP_CATEGORIES[0]);
  const [newPrice, setNewPrice] = useState('$12 USD pago único');
  const [newAccent, setNewAccent] = useState(ACCENT_SWATCHES[0]);
  const [newThemeId, setNewThemeId] = useState(THEME_SCENES[0].id);
  const [newCustomIcon, setNewCustomIcon] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState('');

  const remainingSlots = Math.max(0, MAX_APPS - apps.length);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(['Todas']);
    apps.forEach((a) => set.add(a.category));
    return Array.from(set);
  }, [apps]);

  const filteredApps = useMemo(() => {
    return apps.filter((a) => {
      const matchCat = categoryFilter === 'Todas' || a.category === categoryFilter;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.defaultKeyPrefix.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [apps, categoryFilter, query]);

  const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setNewCustomIcon(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (apps.length >= MAX_APPS) {
      setFormError(`Ya alcanzaste el límite máximo de ${MAX_APPS} aplicaciones.`);
      return;
    }
    const cleanName = newName.trim();
    if (!cleanName) {
      setFormError('Escribe un nombre para la aplicación.');
      return;
    }
    const prefix = cleanName
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4)
      .padEnd(4, 'X');
    const shortLabel = cleanName
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const newItem: AppCatalogItem = {
      id: `app-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      name: cleanName,
      shortLabel: shortLabel || cleanName.slice(0, 2).toUpperCase(),
      category: newCategory,
      description: `Aplicación de ${newCategory.toLowerCase()} configurada para presentación interactiva.`,
      version: '1.0',
      installUrl: 'https://ejemplo.com/instalar',
      priceLabel: newPrice.trim() || '$10 USD licencia',
      wholesaleMarginPct: 30,
      paymentContact: 'WhatsApp: +53 5000 0000',
      accentHex: newAccent,
      iconVariant: newCustomIcon ? 'custom' : 'monogram',
      customIconDataUrl: newCustomIcon,
      defaultKeyPrefix: prefix,
      preferredThemeId: newThemeId,
    };

    onAddApp(newItem);
    setNewName('');
    setNewCustomIcon(undefined);
    setFormError('');
    setShowCreateForm(false);
  };

  const handlePopulateTemplates = () => {
    if (remainingSlots <= 0) return;
    const batchCount = Math.min(10, remainingSlots);
    const ts = Date.now();
    const items: AppCatalogItem[] = [];
    for (let i = 0; i < batchCount; i++) {
      const bp = SAMPLE_EXPANSION_BLUEPRINTS[i % SAMPLE_EXPANSION_BLUEPRINTS.length];
      const suffix = apps.length + i + 1;
      items.push({
        id: `tpl-${ts}-${i}`,
        name: i < SAMPLE_EXPANSION_BLUEPRINTS.length && apps.length <= 4 ? bp.name : `${bp.name} ${suffix}`,
        shortLabel: bp.shortLabel,
        category: bp.category,
        description: `Plantilla lista para personalizar tu aplicación #${suffix}.`,
        version: '1.0',
        installUrl: 'https://ejemplo.com/instalar',
        priceLabel: bp.priceLabel,
        wholesaleMarginPct: 30,
        paymentContact: 'WhatsApp: +53 5000 0000',
        accentHex: bp.accentHex,
        iconVariant: 'monogram',
        defaultKeyPrefix: bp.defaultKeyPrefix,
        preferredThemeId: bp.preferredThemeId,
      });
    }
    onAddBatchApps(items);
  };

  return (
    <section id="catalogo" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#E5A93C] mb-2">
            01. Portafolio escalable <span aria-hidden="true">·</span>{' '}
            <span className="font-mono tabular-nums">
              {apps.length} / {MAX_APPS}
            </span>{' '}
            aplicaciones
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Gestiona hasta 50 aplicaciones diferentes
          </h2>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
            Tus cuatro iconos originales vienen listos. Puedes buscar, filtrar por categoría, añadir nuevas apps con su icono propio y asignarles su variante visual favorita.
          </p>
        </div>

        {canManageCatalog && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {remainingSlots > 0 && (
              <button
                type="button"
                onClick={handlePopulateTemplates}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>Cargar +{Math.min(10, remainingSlots)} plantillas</span>
              </button>
            )}
            <button
              type="button"
              disabled={remainingSlots === 0}
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] disabled:opacity-40 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva aplicación</span>
            </button>
          </div>
        )}
      </div>

      {/* Progress bar showing capacity out of 50 */}
      <div className="mb-6 flex items-center gap-4">
        <div className="flex-1 h-1.5 rounded-full bg-zinc-900 overflow-hidden">
          <div
            className="h-full bg-[#E5A93C] transition-all duration-300"
            style={{ width: `${Math.min(100, (apps.length / MAX_APPS) * 100)}%` }}
          />
        </div>
        <span className="text-xs font-mono tabular-nums text-zinc-400 whitespace-nowrap">
          {remainingSlots} espacios libres
        </span>
      </div>

      {/* Create App Form */}
      {showCreateForm && canManageCatalog && (
        <form
          onSubmit={handleCreate}
          className="mb-8 p-6 rounded-xl bg-[#121216] border border-[#E5A93C]/40 grid grid-cols-1 md:grid-cols-12 gap-5"
        >
          <div className="md:col-span-4">
            <label htmlFor="new-app-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Nombre de la aplicación
            </label>
            <input
              id="new-app-name"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setFormError('');
              }}
              placeholder="Ej. Mi Catálogo Pro"
              className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="new-app-cat" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Categoría
            </label>
            <select
              id="new-app-cat"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white"
            >
              {APP_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="new-app-price" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Precio licencia
            </label>
            <input
              id="new-app-price"
              type="text"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="new-app-scene" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Escena inicial
            </label>
            <select
              id="new-app-scene"
              value={newThemeId}
              onChange={(e) => setNewThemeId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white"
            >
              {THEME_SCENES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6 flex flex-wrap items-center gap-3">
            <span className="text-xs text-zinc-400">Color monograma:</span>
            <div className="flex items-center gap-1.5">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewAccent(hex)}
                  aria-label={`Elegir color ${hex}`}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    newAccent === hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-[#E5A93C] cursor-pointer hover:text-[#f0b94f]">
              <Upload className="w-3.5 h-3.5" />
              <span>{newCustomIcon ? 'Icono cargado' : 'Subir icono propio'}</span>
              <input type="file" accept="image/*" onChange={handleIconUpload} className="hidden" />
            </label>
          </div>

          <div className="md:col-span-6 flex items-center justify-end gap-2">
            {formError && <p className="text-xs text-red-400 mr-auto">{formError}</p>}
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-lg border border-white/10 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              Guardar en catálogo
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, categoría o prefijo..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#121216] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:border-[#E5A93C]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {availableCategories.slice(0, 7).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-[#121216] text-zinc-400 hover:text-white border border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive App Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {filteredApps.map((item) => {
          const active = item.id === selectedAppId;
          return (
            <div
              key={item.id}
              className={`group rounded-xl p-3.5 border transition-colors ${
                active
                  ? 'bg-[#18181F] border-[#E5A93C]'
                  : 'bg-[#121216] border-white/10 hover:border-white/25'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectApp(item.id);
                  document.getElementById('escenario')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full flex items-center gap-3 text-left cursor-pointer"
              >
                <AppIcon app={item} size={44} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                    {active && <Check className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {item.category} <span aria-hidden="true">·</span> {item.priceLabel}
                  </p>
                </div>
              </button>

              {canManageCatalog && (
                <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="font-mono">{item.defaultKeyPrefix}</span>
                  <div className="flex items-center gap-1">
                    {remainingSlots > 0 && (
                      <button
                        type="button"
                        onClick={() => onDuplicateApp(item.id)}
                        title="Duplicar aplicación"
                        className="p-1.5 rounded hover:bg-white/10 hover:text-zinc-200 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {apps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteApp(item.id)}
                        title="Eliminar del catálogo"
                        className="p-1.5 rounded hover:bg-red-950/60 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredApps.length === 0 && (
        <div className="py-10 text-center text-sm text-zinc-500">
          No se encontraron aplicaciones con ese filtro.
        </div>
      )}
    </section>
  );
};
