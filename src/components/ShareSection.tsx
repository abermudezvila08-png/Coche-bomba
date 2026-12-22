import React, { useMemo, useState } from 'react';
import { Copy, Check, ExternalLink, MessageCircle, Share2, Shield } from 'lucide-react';
import type { AppCatalogItem, RoleMeta, ThemeScene, TrialDurationDays } from '../data/catalog';
import { AppIcon } from './AppIcon';

interface ShareSectionProps {
  app: AppCatalogItem;
  scene: ThemeScene;
  trialDays: TrialDurationDays;
  activeRole: RoleMeta;
  protectVisual: boolean;
  onOpenPublicView: () => void;
}

export const ShareSection: React.FC<ShareSectionProps> = ({
  app,
  scene,
  trialDays,
  activeRole,
  protectVisual,
  onOpenPublicView,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [customHeadline, setCustomHeadline] = useState(
    `Mira lo que ocurre al tocar ${scene.name.toLowerCase()} para descubrir ${app.name}`,
  );

  const shareUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    const params = new URLSearchParams({
      vista: 'publica',
      app: app.id,
      escena: scene.id,
      dias: String(trialDays),
      rol: activeRole.id === 'distribuidor' ? 'distribuidor' : 'cliente',
      wm: protectVisual ? '1' : '0',
    });
    return `${base}?${params.toString()}`;
  }, [activeRole.id, app.id, protectVisual, scene.id, trialDays]);

  const whatsappMessage = `${customHeadline}\n\nIncluye ${trialDays} días de prueba de ${app.name}.\nÁbrelo aquí: ${shareUrl}`;

  const copyText = async (text: string, type: 'url' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'url') {
        setCopiedUrl(true);
        window.setTimeout(() => setCopiedUrl(false), 1800);
      } else {
        setCopiedMsg(true);
        window.setTimeout(() => setCopiedMsg(false), 1800);
      }
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  return (
    <section id="compartir" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="mb-10">
        <p className="text-xs font-medium text-[#E5A93C] mb-2">03. Difusión</p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Enlace directo para WhatsApp o Facebook
        </h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
          Quien reciba este enlace verá primero la entrada limpia sin letras ni botones y, al detenerse la escena, podrá tocar para iniciar la revelación en cámara lenta.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 rounded-xl bg-[#121216] border border-white/10 p-6">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-4">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#E5A93C]" />
              <span>Vista previa de tarjeta social</span>
            </div>
            {protectVisual && (
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                <Shield className="w-3 h-3 text-[#E5A93C]" />
                Marca de agua activa
              </span>
            )}
          </div>

          <div
            onContextMenu={(e) => e.preventDefault()}
            className="rounded-xl overflow-hidden bg-[#09090B] border border-white/10 max-w-lg select-none"
          >
            <div className="relative aspect-video overflow-hidden">
              <img
                src={scene.imageUrl}
                alt={`Vista previa de ${scene.name}`}
                draggable={false}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {protectVisual && (
                <div className="absolute inset-0 pointer-events-none opacity-25 flex items-center justify-center -rotate-12 text-white font-display font-bold tracking-widest text-lg">
                  AutoReveal · Protegido
                </div>
              )}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${scene.mountX * 100}%`, top: `${scene.mountY * 100}%` }}
              >
                <div className="p-1 rounded-[22%] bg-black/60 border border-white/15 shadow-xl">
                  <AppIcon app={app} size={42} />
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 text-xs font-medium text-white">
                {scene.actionLabel}
              </span>
            </div>
            <div className="p-4">
              <p className="text-xs text-zinc-500">
                AutoReveal Studio <span aria-hidden="true">·</span> {scene.name} <span aria-hidden="true">·</span> {trialDays} días
              </p>
              <h3 className="mt-1 text-base font-bold text-white">{app.name}</h3>
              <p className="mt-1 text-xs text-zinc-300 leading-relaxed">{customHeadline}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#121216] border border-white/10 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <label htmlFor="share-headline" className="block text-xs font-medium text-zinc-300 mb-2">
                Mensaje de invitación
              </label>
              <textarea
                id="share-headline"
                rows={3}
                value={customHeadline}
                onChange={(e) => setCustomHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/15 text-sm text-white leading-relaxed resize-none focus:border-[#E5A93C]"
              />
            </div>

            <div>
              <label htmlFor="share-link-box" className="block text-xs font-medium text-zinc-300 mb-2">
                Enlace directo de la experiencia
              </label>
              <div className="flex gap-2">
                <input
                  id="share-link-box"
                  readOnly
                  value={shareUrl}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 font-mono text-xs text-zinc-300 truncate"
                />
                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'url')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-white/8">
            <button
              type="button"
              onClick={() => copyText(whatsappMessage, 'msg')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedMsg ? 'Mensaje copiado para WhatsApp' : 'Copiar mensaje completo'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPublicView}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-sm font-medium text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir como destinatario</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
