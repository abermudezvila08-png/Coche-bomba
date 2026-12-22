import React, { useState } from 'react';
import {
  Sparkles,
  Wand2,
  Palette,
  MessageSquare,
  Check,
  Loader2,
  Send,
  AlertCircle,
  Copy,
} from 'lucide-react';
import type {
  AppCatalogItem,
  RevealVariantKey,
  TrialDurationDays,
} from '../data/catalog';
import { AppIcon } from './AppIcon';

interface ProductImprovement {
  area: string;
  title: string;
  detail: string;
  impact: string;
}

interface ProductAnalysisResult {
  headline: string;
  improvedDescription: string;
  recommendedPrice: string;
  recommendedTrialDays: number;
  recommendedMarginPct: number;
  recommendedVariant: string;
  recommendedAccentHex: string;
  paletteRationale: string;
  whatsappCopy: string;
  improvements: ProductImprovement[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

type AiTab = 'improve' | 'icon' | 'consult';

interface AiDesignStudioSectionProps {
  selectedApp: AppCatalogItem;
  trialDays: TrialDurationDays;
  currentVariant: RevealVariantKey;
  onApplyProductChanges: (patch: {
    description?: string;
    priceLabel?: string;
    wholesaleMarginPct?: number;
    accentHex?: string;
    iconVariant?: AppCatalogItem['iconVariant'];
    customIconDataUrl?: string;
    trialDays?: TrialDurationDays;
    variant?: RevealVariantKey;
  }) => void;
}

const VALID_VARIANTS: RevealVariantKey[] = ['auto', 'avion', 'flores', 'animal', 'capsula'];

export const AiDesignStudioSection: React.FC<AiDesignStudioSectionProps> = ({
  selectedApp,
  trialDays,
  currentVariant,
  onApplyProductChanges,
}) => {
  const [activeTab, setActiveTab] = useState<AiTab>('improve');

  // Tab 1: Product analyzer
  const [goal, setGoal] = useState('Aumentar instalaciones y conversiones de prueba a licencia paga.');
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ProductAnalysisResult | null>(null);
  const [appliedFlags, setAppliedFlags] = useState<{ desc?: boolean; offer?: boolean; style?: boolean }>({});
  const [copiedCopy, setCopiedCopy] = useState(false);

  // Tab 2: SVG icon designer
  const [iconPrompt, setIconPrompt] = useState(
    'Emblema geométrico minimalista dorado con líneas finas y aspecto moderno de lujo.',
  );
  const [iconLoading, setIconLoading] = useState(false);
  const [iconError, setIconError] = useState<string | null>(null);
  const [generatedIconUrl, setGeneratedIconUrl] = useState<string | null>(null);
  const [iconApplied, setIconApplied] = useState(false);

  // Tab 3: Consultant chat
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalysisLoading(true);
    setAnalysisError(null);
    setAppliedFlags({});
    try {
      const res = await fetch('/api/ai/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: selectedApp.name,
          category: selectedApp.category,
          description: selectedApp.description,
          priceLabel: selectedApp.priceLabel,
          trialDays,
          currentVariant,
          goal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'No se pudo generar el análisis.');
      }
      setAnalysis(data as ProductAnalysisResult);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Error de conexión con la IA.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleGenerateIcon = async (e: React.FormEvent) => {
    e.preventDefault();
    setIconLoading(true);
    setIconError(null);
    setIconApplied(false);
    try {
      const res = await fetch('/api/ai/design-icon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: selectedApp.name,
          category: selectedApp.category,
          accentHex: selectedApp.accentHex,
          stylePrompt: iconPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'No se pudo diseñar el icono.');
      }
      setGeneratedIconUrl(String(data.dataUrl));
    } catch (err) {
      setIconError(err instanceof Error ? err.message : 'Error de conexión con la IA.');
    } finally {
      setIconLoading(false);
    }
  };

  const handleSendConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    const nextHistory: ChatMessage[] = [...chatMessages, { role: 'user', text }];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await fetch('/api/ai/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appContext: {
            name: selectedApp.name,
            category: selectedApp.category,
            description: selectedApp.description,
            priceLabel: selectedApp.priceLabel,
            trialDays,
          },
          messages: nextHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'No se pudo obtener respuesta.');
      }
      setChatMessages([...nextHistory, { role: 'assistant', text: String(data.reply) }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Error de conexión con la IA.');
    } finally {
      setChatLoading(false);
    }
  };

  const normalizedVariant = (val: string): RevealVariantKey => {
    const clean = val.trim().toLowerCase() as RevealVariantKey;
    return VALID_VARIANTS.includes(clean) ? clean : currentVariant;
  };

  const normalizedDays = (val: number): TrialDurationDays => {
    if (val === 3 || val === 30) return val;
    return 7;
  };

  const previewApp: AppCatalogItem = generatedIconUrl
    ? {
        ...selectedApp,
        iconVariant: 'custom',
        customIconDataUrl: generatedIconUrl,
      }
    : selectedApp;

  const tabs: Array<{ id: AiTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'improve', label: 'Mejorar producto', icon: Wand2 },
    { id: 'icon', label: 'Diseñar icono', icon: Palette },
    { id: 'consult', label: 'Consultor IA', icon: MessageSquare },
  ];

  return (
    <section id="ia" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#E5A93C] mb-2">
            05. Inteligencia artificial <span aria-hidden="true">·</span> Diseño y producto
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Mejora diseños, iconos y oferta con IA
          </h2>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
            Analiza la aplicación seleccionada ({selectedApp.name}), diseña un nuevo icono vectorial al instante y aplica las sugerencias directamente en tu catálogo y escenario.
          </p>
        </div>
        <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#121216] border border-white/10 shrink-0">
          <AppIcon app={selectedApp} size={36} />
          <div className="pr-2">
            <p className="text-xs font-semibold text-white">{selectedApp.name}</p>
            <p className="text-[11px] text-zinc-400">{selectedApp.category}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#121216] border border-white/10 overflow-hidden">
        <div className="px-4 sm:px-6 pt-4 border-b border-white/10 flex flex-wrap items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#E5A93C] text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* TAB 1: PRODUCT IMPROVEMENT */}
          {activeTab === 'improve' && (
            <div className="space-y-6">
              <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Ej. Atraer más usuarios jóvenes, mejorar el precio, destacar en WhatsApp..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:border-[#E5A93C]"
                />
                <button
                  type="submit"
                  disabled={analysisLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] disabled:opacity-60 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {analysisLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{analysisLoading ? 'Analizando...' : 'Generar propuesta'}</span>
                </button>
              </form>

              {analysisError && (
                <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{analysisError}</span>
                </div>
              )}

              {!analysis && !analysisLoading && !analysisError && (
                <div className="py-10 text-center text-sm text-zinc-500 border border-dashed border-white/10 rounded-xl">
                  Pulsa <strong className="text-zinc-300">Generar propuesta</strong> para recibir un rediseño completo, mejoras de UX, precio sugerido y copy para {selectedApp.name}.
                </div>
              )}

              {analysis && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left: Ready-to-apply suggestions */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
                      <p className="text-xs text-[#E5A93C] font-medium mb-1">Propuesta principal</p>
                      <h3 className="text-base font-bold text-white">{analysis.headline}</h3>
                      <p className="mt-2 text-xs text-zinc-300 leading-relaxed">
                        {analysis.improvedDescription}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProductChanges({ description: analysis.improvedDescription });
                          setAppliedFlags((f) => ({ ...f, desc: true }));
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-[11px] font-medium text-white cursor-pointer"
                      >
                        {appliedFlags.desc && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        <span>{appliedFlags.desc ? 'Descripción aplicada' : 'Aplicar descripción'}</span>
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
                      <p className="text-xs text-zinc-400 mb-2">Oferta y licencia sugeridas</p>
                      <div className="grid grid-cols-3 gap-2 text-center mb-3">
                        <div className="p-2 rounded-lg bg-[#121216]">
                          <p className="text-xs font-semibold text-white truncate">{analysis.recommendedPrice}</p>
                          <p className="text-[10px] text-zinc-500">Precio</p>
                        </div>
                        <div className="p-2 rounded-lg bg-[#121216]">
                          <p className="text-xs font-semibold text-white font-mono">
                            {normalizedDays(analysis.recommendedTrialDays)}d
                          </p>
                          <p className="text-[10px] text-zinc-500">Prueba</p>
                        </div>
                        <div className="p-2 rounded-lg bg-[#121216]">
                          <p className="text-xs font-semibold text-white font-mono">
                            {Math.min(50, Math.max(15, analysis.recommendedMarginPct))}%
                          </p>
                          <p className="text-[10px] text-zinc-500">Margen</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProductChanges({
                            priceLabel: analysis.recommendedPrice,
                            trialDays: normalizedDays(analysis.recommendedTrialDays),
                            wholesaleMarginPct: Math.min(50, Math.max(15, analysis.recommendedMarginPct)),
                          });
                          setAppliedFlags((f) => ({ ...f, offer: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-[11px] font-medium text-white cursor-pointer"
                      >
                        {appliedFlags.offer && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        <span>{appliedFlags.offer ? 'Oferta aplicada' : 'Aplicar precio y prueba'}</span>
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
                      <p className="text-xs text-zinc-400 mb-2">Dirección visual sugerida</p>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className="w-6 h-6 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: analysis.recommendedAccentHex }}
                        />
                        <div className="text-xs text-white font-medium">
                          Variante: <span className="capitalize">{normalizedVariant(analysis.recommendedVariant)}</span>{' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono text-zinc-300">{analysis.recommendedAccentHex}</span>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed mb-3">{analysis.paletteRationale}</p>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProductChanges({
                            variant: normalizedVariant(analysis.recommendedVariant),
                            accentHex: analysis.recommendedAccentHex,
                          });
                          setAppliedFlags((f) => ({ ...f, style: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-[11px] font-semibold cursor-pointer"
                      >
                        {appliedFlags.style && <Check className="w-3.5 h-3.5" />}
                        <span>{appliedFlags.style ? 'Estilo aplicado' : 'Aplicar variante y color'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Concrete prioritized improvements + WhatsApp copy */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
                      <p className="text-xs font-semibold text-white mb-3">Plan de mejoras priorizadas</p>
                      <div className="divide-y divide-white/8">
                        {analysis.improvements.map((item, idx) => (
                          <div key={idx} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 mb-1">
                              <span className="text-[#E5A93C] font-medium">{item.area}</span>
                              <span>Impacto {item.impact}</span>
                            </div>
                            <p className="text-sm font-semibold text-white">{item.title}</p>
                            <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed">{item.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#09090B] border border-white/10">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-xs font-semibold text-white">Copy listo para WhatsApp</p>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(analysis.whatsappCopy);
                              setCopiedCopy(true);
                              window.setTimeout(() => setCopiedCopy(false), 1800);
                            } catch {
                              // Ignore clipboard failure
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#E5A93C] hover:text-[#f0b94f] cursor-pointer"
                        >
                          {copiedCopy ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCopy ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                        {analysis.whatsappCopy}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VECTOR ICON DESIGNER */}
          {activeTab === 'icon' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <form onSubmit={handleGenerateIcon} className="lg:col-span-7 space-y-4">
                <div>
                  <label htmlFor="ai-icon-prompt" className="block text-xs font-medium text-zinc-300 mb-2">
                    Describe el nuevo icono para {selectedApp.name}
                  </label>
                  <textarea
                    id="ai-icon-prompt"
                    rows={3}
                    value={iconPrompt}
                    onChange={(e) => setIconPrompt(e.target.value)}
                    placeholder="Ej. Un escudo dorado con un libro abierto luminoso sobre fondo obsidiana..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white leading-relaxed resize-none focus:border-[#E5A93C]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Escudo dorado geométrico minimalista',
                    'Libro abierto estilizado con destello ámbar',
                    'Monograma angular futurista en plata y carmesí',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setIconPrompt(preset)}
                      className="px-3 py-1.5 rounded-md bg-[#09090B] hover:bg-zinc-900 border border-white/10 text-[11px] text-zinc-300 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={iconLoading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] disabled:opacity-60 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {iconLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Palette className="w-4 h-4" />
                    )}
                    <span>{iconLoading ? 'Diseñando icono...' : 'Diseñar con IA'}</span>
                  </button>

                  {generatedIconUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyProductChanges({
                          iconVariant: 'custom',
                          customIconDataUrl: generatedIconUrl,
                        });
                        setIconApplied(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {iconApplied && <Check className="w-3.5 h-3.5" />}
                      <span>{iconApplied ? 'Aplicado al escenario' : 'Usar en la aplicación'}</span>
                    </button>
                  )}
                </div>

                {iconError && (
                  <p className="text-xs text-red-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{iconError}</span>
                  </p>
                )}
              </form>

              <div className="lg:col-span-5 flex flex-col items-center justify-center p-8 rounded-xl bg-[#09090B] border border-white/10 text-center">
                <p className="text-xs text-zinc-400 mb-5">
                  {generatedIconUrl ? 'Vista previa del nuevo diseño' : 'Icono actual'}
                </p>
                <AppIcon app={previewApp} size={120} />
                <p className="mt-4 text-sm font-semibold text-white">{selectedApp.name}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Se monta automáticamente sobre el auto y el resto de variantes
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: AI DESIGN & UX CONSULTANT CHAT */}
          {activeTab === 'consult' && (
            <div className="flex flex-col gap-4">
              <div className="min-h-[220px] max-h-[380px] overflow-y-auto rounded-xl bg-[#09090B] border border-white/10 p-4 space-y-3">
                {chatMessages.length === 0 && (
                  <div className="py-10 text-center text-xs text-zinc-500 space-y-3">
                    <p>Pregunta sobre diseño, mejoras de funciones, precios o campañas para {selectedApp.name}.</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {[
                        '¿Qué 3 funciones harían más valiosa esta app?',
                        '¿Conviene prueba de 3, 7 o 30 días para este producto?',
                        'Sugiere un slogan corto para Facebook y WhatsApp',
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setChatInput(q)}
                          className="px-3 py-1.5 rounded-md bg-[#121216] hover:bg-zinc-900 border border-white/10 text-zinc-300 cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`max-w-2xl rounded-xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'ml-auto bg-[#E5A93C] text-zinc-950 font-medium'
                        : 'mr-auto bg-[#121216] border border-white/10 text-zinc-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}

                {chatLoading && (
                  <div className="inline-flex items-center gap-2 text-xs text-zinc-400 px-3 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5A93C]" />
                    <span>Pensando recomendaciones...</span>
                  </div>
                )}
              </div>

              {chatError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{chatError}</span>
                </p>
              )}

              <form onSubmit={handleSendConsult} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Pregunta cómo mejorar el diseño o el producto..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:border-[#E5A93C]"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] disabled:opacity-50 text-zinc-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
