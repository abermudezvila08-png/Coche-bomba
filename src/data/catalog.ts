export type TrialDurationDays = 3 | 7 | 30;

export type AppIconVariant =
  | 'linea-vts'
  | 'linea-v2'
  | 'biblebook'
  | 'linea-de-o'
  | 'monogram'
  | 'custom';

export type RevealVariantKey = 'auto' | 'avion' | 'flores' | 'animal' | 'capsula';

export type UserRoleId = 'admin' | 'distribuidor' | 'creador' | 'cliente';

export const MAX_APPS = 50;

export interface AppCatalogItem {
  id: string;
  name: string;
  shortLabel: string;
  category: string;
  description: string;
  version: string;
  installUrl: string;
  priceLabel: string;
  wholesaleMarginPct?: number;
  paymentContact: string;
  accentHex: string;
  iconVariant: AppIconVariant;
  customIconDataUrl?: string;
  defaultKeyPrefix: string;
  preferredThemeId?: string;
}

export interface ThemeScene {
  id: string;
  variant: RevealVariantKey;
  name: string;
  finish: string;
  actionLabel: string;
  imageUrl: string;
  mountX: number;
  mountY: number;
  accentGlow: string;
}

export interface RevealVariantMeta {
  key: RevealVariantKey;
  label: string;
  entranceLabel: string;
  description: string;
}

export interface RoleMeta {
  id: UserRoleId;
  label: string;
  summary: string;
  canManageCatalog: boolean;
  canGenerateKeys: boolean;
  canEditWatermark: boolean;
  canEditPricing: boolean;
  canShareCampaign: boolean;
}

export const USER_ROLES: RoleMeta[] = [
  {
    id: 'admin',
    label: 'Administrador',
    summary: 'Control total de hasta 50 apps, precios, claves, variantes y protección visual.',
    canManageCatalog: true,
    canGenerateKeys: true,
    canEditWatermark: true,
    canEditPricing: true,
    canShareCampaign: true,
  },
  {
    id: 'distribuidor',
    label: 'Distribuidor',
    summary: 'Configura enlaces comerciales, genera claves para ventas y visualiza margen mayorista.',
    canManageCatalog: false,
    canGenerateKeys: true,
    canEditWatermark: false,
    canEditPricing: false,
    canShareCampaign: true,
  },
  {
    id: 'creador',
    label: 'Creador',
    summary: 'Prepara escenas, variantes visuales, entradas limpias y textos para redes sociales.',
    canManageCatalog: true,
    canGenerateKeys: false,
    canEditWatermark: false,
    canEditPricing: false,
    canShareCampaign: true,
  },
  {
    id: 'cliente',
    label: 'Cliente',
    summary: 'Recibe la entrada cinematográfica limpia, activa su prueba o ingresa su licencia.',
    canManageCatalog: false,
    canGenerateKeys: false,
    canEditWatermark: false,
    canEditPricing: false,
    canShareCampaign: false,
  },
];

export const REVEAL_VARIANTS: RevealVariantMeta[] = [
  {
    key: 'auto',
    label: 'Auto',
    entranceLabel: 'Llega rodando y estaciona',
    description: 'Tres acabados de estudio: Carmesí, Perla y Muscle Bronce.',
  },
  {
    key: 'avion',
    label: 'Avión',
    entranceLabel: 'Aterriza y se detiene en hangar',
    description: 'Jet ejecutivo oscuro con acentos rojos y reflejos dorados.',
  },
  {
    key: 'flores',
    label: 'Flores',
    entranceLabel: 'Emerge suavemente en sombra',
    description: 'Rosas carmesí y pétalos de cristal ahumado con rocío dorado.',
  },
  {
    key: 'animal',
    label: 'Animal',
    entranceLabel: 'Se acerca al foco central',
    description: 'Escultura geométrica de pantera en obsidiana y bronce.',
  },
  {
    key: 'capsula',
    label: 'Cápsula',
    entranceLabel: 'Desciende y sella el pedestal',
    description: 'Bóveda mecánica futurista en negro mate y oro cepillado.',
  },
];

export const THEME_SCENES: ThemeScene[] = [
  {
    id: 'crimson',
    variant: 'auto',
    name: 'Coupé Carmesí',
    finish: 'Negro mate y rojo metálico',
    actionLabel: 'Tocar el auto',
    imageUrl: '/src/assets/images/car_sports_crimson_1797928628170.jpg',
    mountX: 0.52,
    mountY: 0.34,
    accentGlow: '#DC2626',
  },
  {
    id: 'pearl',
    variant: 'auto',
    name: 'Gran Turismo Perla',
    finish: 'Plata perla en estudio oscuro',
    actionLabel: 'Tocar el auto',
    imageUrl: '/src/assets/images/car_luxury_pearl_1797928628355.jpg',
    mountX: 0.51,
    mountY: 0.36,
    accentGlow: '#E5A93C',
  },
  {
    id: 'muscle',
    variant: 'auto',
    name: 'Muscle Bronce',
    finish: 'Grafito oscuro y rines bronce',
    actionLabel: 'Tocar el auto',
    imageUrl: '/src/assets/images/car_muscle_gold_1797928628159.jpg',
    mountX: 0.53,
    mountY: 0.34,
    accentGlow: '#D97706',
  },
  {
    id: 'jet-stealth',
    variant: 'avion',
    name: 'Jet Ejecutivo',
    finish: 'Obsidiana y franja carmesí',
    actionLabel: 'Tocar el avión',
    imageUrl: '/src/assets/images/theme_jet_stealth_1797929657239.jpg',
    mountX: 0.44,
    mountY: 0.42,
    accentGlow: '#DC2626',
  },
  {
    id: 'floral-crystal',
    variant: 'flores',
    name: 'Rosas de Cristal',
    finish: 'Terciopelo rojo y cuarzo ahumado',
    actionLabel: 'Tocar las flores',
    imageUrl: '/src/assets/images/theme_floral_crystal_1797929657212.jpg',
    mountX: 0.5,
    mountY: 0.38,
    accentGlow: '#E11D48',
  },
  {
    id: 'panther-obsidian',
    variant: 'animal',
    name: 'Pantera Obsidiana',
    finish: 'Carbono cepillado y bronce',
    actionLabel: 'Tocar la pantera',
    imageUrl: '/src/assets/images/theme_panther_obsidian_1797929659390.jpg',
    mountX: 0.52,
    mountY: 0.33,
    accentGlow: '#D97706',
  },
  {
    id: 'vault-chrono',
    variant: 'capsula',
    name: 'Cápsula Dorada',
    finish: 'Hexágono negro y oro cepillado',
    actionLabel: 'Tocar la cápsula',
    imageUrl: '/src/assets/images/theme_vault_chrono_1797929659932.jpg',
    mountX: 0.5,
    mountY: 0.4,
    accentGlow: '#E5A93C',
  },
];

export const INITIAL_APPS: AppCatalogItem[] = [
  {
    id: 'linea-vts',
    name: 'Línea VTS',
    shortLabel: 'LV',
    category: 'Utilidad',
    description: 'Herramienta principal de seguimiento y gestión rápida desde tu teléfono.',
    version: '2.4',
    installUrl: 'https://ejemplo.com/instalar/linea-vts',
    priceLabel: '$12 USD pago único',
    wholesaleMarginPct: 30,
    paymentContact: 'WhatsApp: +53 5000 0000',
    accentHex: '#E5A93C',
    iconVariant: 'linea-vts',
    defaultKeyPrefix: 'LVTS',
    preferredThemeId: 'crimson',
  },
  {
    id: 'linea-v2-or',
    name: 'linea-v2-or...',
    shortLabel: 'A',
    category: 'Aplicación web',
    description: 'Acceso directo optimizado como aplicación web instalable desde el navegador.',
    version: '2.0',
    installUrl: 'https://ejemplo.com/instalar/linea-v2-or',
    priceLabel: '$8 USD licencia',
    wholesaleMarginPct: 25,
    paymentContact: 'WhatsApp: +53 5000 0000',
    accentHex: '#A1A1AA',
    iconVariant: 'linea-v2',
    defaultKeyPrefix: 'LV2O',
    preferredThemeId: 'pearl',
  },
  {
    id: 'biblebook',
    name: 'biblebook',
    shortLabel: 'BB',
    category: 'Estudio bíblico',
    description: 'Biblioteca y notas de estudio bíblico diseñadas para lectura clara y sin distracciones.',
    version: '3.1',
    installUrl: 'https://ejemplo.com/instalar/biblebook',
    priceLabel: '$15 USD pago único',
    wholesaleMarginPct: 35,
    paymentContact: 'WhatsApp: +53 5000 0000',
    accentHex: '#F97316',
    iconVariant: 'biblebook',
    defaultKeyPrefix: 'BBLB',
    preferredThemeId: 'floral-crystal',
  },
  {
    id: 'linea-de-o',
    name: 'Línea de O...',
    shortLabel: 'L',
    category: 'Organización',
    description: 'Panel personal de orden y preparación con acceso rápido desde la pantalla de inicio.',
    version: '1.8',
    installUrl: 'https://ejemplo.com/instalar/linea-de-o',
    priceLabel: '$10 USD licencia',
    wholesaleMarginPct: 30,
    paymentContact: 'WhatsApp: +53 5000 0000',
    accentHex: '#D4AF37',
    iconVariant: 'linea-de-o',
    defaultKeyPrefix: 'LDEO',
    preferredThemeId: 'panther-obsidian',
  },
];

export const APP_CATEGORIES = [
  'Utilidad',
  'Aplicación web',
  'Estudio bíblico',
  'Organización',
  'Educación',
  'Ventas',
  'Productividad',
  'Multimedia',
];

export const ACCENT_SWATCHES = [
  '#E5A93C',
  '#DC2626',
  '#F97316',
  '#10B981',
  '#3B82F6',
  '#A855F7',
  '#EC4899',
  '#E4E4E7',
];

export const SAMPLE_EXPANSION_BLUEPRINTS: Array<{
  name: string;
  shortLabel: string;
  category: string;
  priceLabel: string;
  accentHex: string;
  preferredThemeId: string;
  defaultKeyPrefix: string;
}> = [
  { name: 'Agenda Sermones', shortLabel: 'AS', category: 'Estudio bíblico', priceLabel: '$9 USD licencia', accentHex: '#E5A93C', preferredThemeId: 'vault-chrono', defaultKeyPrefix: 'AGSM' },
  { name: 'Catálogo Móvil Pro', shortLabel: 'CM', category: 'Ventas', priceLabel: '$18 USD pago único', accentHex: '#DC2626', preferredThemeId: 'crimson', defaultKeyPrefix: 'CMPR' },
  { name: 'Control Caja Express', shortLabel: 'CC', category: 'Productividad', priceLabel: '$14 USD licencia', accentHex: '#10B981', preferredThemeId: 'muscle', defaultKeyPrefix: 'CCEX' },
  { name: 'Notas Predicación', shortLabel: 'NP', category: 'Estudio bíblico', priceLabel: '$11 USD pago único', accentHex: '#F97316', preferredThemeId: 'floral-crystal', defaultKeyPrefix: 'NPRD' },
  { name: 'Ruta Entregas', shortLabel: 'RE', category: 'Utilidad', priceLabel: '$16 USD licencia', accentHex: '#3B82F6', preferredThemeId: 'jet-stealth', defaultKeyPrefix: 'RTEN' },
  { name: 'Biblioteca Audio', shortLabel: 'BA', category: 'Multimedia', priceLabel: '$12 USD pago único', accentHex: '#A855F7', preferredThemeId: 'panther-obsidian', defaultKeyPrefix: 'BAUD' },
  { name: 'Tarjetas Estudio', shortLabel: 'TE', category: 'Educación', priceLabel: '$7 USD licencia', accentHex: '#EC4899', preferredThemeId: 'floral-crystal', defaultKeyPrefix: 'TEST' },
  { name: 'Inventario Taller', shortLabel: 'IT', category: 'Organización', priceLabel: '$19 USD pago único', accentHex: '#E5A93C', preferredThemeId: 'muscle', defaultKeyPrefix: 'ITLL' },
  { name: 'Clientes CRM Lite', shortLabel: 'CL', category: 'Ventas', priceLabel: '$20 USD licencia', accentHex: '#3B82F6', preferredThemeId: 'pearl', defaultKeyPrefix: 'CRML' },
  { name: 'Lector Rápido PDF', shortLabel: 'LR', category: 'Aplicación web', priceLabel: '$8 USD pago único', accentHex: '#E4E4E7', preferredThemeId: 'vault-chrono', defaultKeyPrefix: 'LRPD' },
];

export const TRIAL_OPTIONS: Array<{
  days: TrialDurationDays;
  label: string;
  sublabel: string;
}> = [
  { days: 3, label: '3 días', sublabel: 'Prueba rápida' },
  { days: 7, label: '7 días', sublabel: 'Una semana' },
  { days: 30, label: '30 días', sublabel: 'Un mes completo' },
];
