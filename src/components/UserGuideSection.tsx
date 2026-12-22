import React from 'react';
import { ShieldAlert, Layers, Users, PlayCircle, KeyRound, Share2 } from 'lucide-react';

const GUIDE_STEPS = [
  {
    num: '01',
    icon: Layers,
    title: 'Monta tu aplicación (hasta 50)',
    body: 'Selecciona cualquiera de tus cuatro aplicaciones originales o crea nuevas en el catálogo. Define su icono, nombre, precio y enlace real de instalación o descarga.',
  },
  {
    num: '02',
    icon: PlayCircle,
    title: 'Elige la variante y la entrada limpia',
    body: 'Alterna entre Auto (3 modelos), Avión, Flores, Animal o Cápsula. Al abrir el enlace, la escena llega rodando o apareciendo sin letras ni botones; solo al estacionar se muestran las opciones.',
  },
  {
    num: '03',
    icon: Users,
    title: 'Asigna roles según quién opere',
    body: 'Administrador controla todo el catálogo y marcas de agua. Distribuidor genera claves y ve su margen mayorista. Creador diseña escenas y mensajes. Cliente solo ve la experiencia final.',
  },
  {
    num: '04',
    icon: Share2,
    title: 'Comparte por WhatsApp o Facebook',
    body: 'Copia el enlace con los parámetros preconfigurados (?vista=publica&app=...&escena=...&dias=...) para que quien lo reciba entre directo a la secuencia cinematográfica.',
  },
  {
    num: '05',
    icon: KeyRound,
    title: 'Prueba, vencimiento y desbloqueo',
    body: 'El usuario activa su periodo de 3, 7 o 30 días. Al agotarse el tiempo, la app muestra automáticamente la pantalla de bloqueo con tu precio y contacto de pago hasta ingresar una clave válida.',
  },
];

export const UserGuideSection: React.FC = () => {
  return (
    <section id="guia" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="mb-10">
        <p className="text-xs font-medium text-[#E5A93C] mb-2">06. Guía de usuario</p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Cómo lanzar una campaña paso a paso
        </h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
          Flujo operativo completo para preparar la presentación, proteger tus imágenes contra copia casual y gestionar licencias de prueba con tu equipo.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {GUIDE_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className="rounded-xl bg-[#121216] border border-white/10 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-semibold text-[#E5A93C]">{step.num}</span>
                  <Icon className="w-4 h-4 text-zinc-400" />
                </div>
                <h3 className="text-sm font-bold text-white leading-snug">{step.title}</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{step.body}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 p-5 rounded-xl bg-[#121216]/70 border border-white/10 flex flex-col sm:flex-row sm:items-start gap-4">
        <ShieldAlert className="w-5 h-5 text-[#E5A93C] shrink-0 mt-0.5" />
        <div className="text-xs text-zinc-400 leading-relaxed space-y-1.5">
          <p className="text-zinc-200 font-semibold">
            Notas técnicas sobre protección visual y licencias
          </p>
          <p>
            El escenario dibuja la imagen directamente dentro de un lienzo protegido con marca de agua diagonal y bloquea clic derecho y arrastre, lo que evita la descarga directa accidental. Como en cualquier web, ningún método en el navegador puede impedir capturas de pantalla físicas.
          </p>
          <p>
            En esta versión el reloj de prueba de 3, 7 o 30 días y la validación de claves funcionan localmente en el navegador del usuario; para cobros reales a escala conviene conectar la validación de licencias a un servidor propio.
          </p>
        </div>
      </div>
    </section>
  );
};
