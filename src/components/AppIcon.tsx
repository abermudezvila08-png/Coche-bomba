import React from 'react';
import type { AppCatalogItem } from '../data/catalog';

interface AppIconProps {
  app: AppCatalogItem;
  size?: number;
  className?: string;
}

/**
 * Crisp scalable vector recreations of the user's crimson-beveled app icons
 * plus monogram support for scaling up to 50 distinct applications.
 */
export const AppIcon: React.FC<AppIconProps> = ({ app, size = 72, className = '' }) => {
  if (app.iconVariant === 'custom' && app.customIconDataUrl) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-[22%] overflow-hidden bg-zinc-950 shadow-2xl ${className}`}
        style={{
          width: size,
          height: size,
          border: `${Math.max(2, Math.round(size * 0.045))}px solid #B91C1C`,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 12px 30px rgba(0,0,0,0.65)',
        }}
      >
        <img
          src={app.customIconDataUrl}
          alt={app.name}
          draggable={false}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const gradId = `frame-${app.id}`;
  const innerGradId = `inner-${app.id}`;
  const triGradA = `triA-${app.id}`;
  const triGradB = `triB-${app.id}`;
  const triGradC = `triC-${app.id}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Icono de ${app.name}`}
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#991B1B" />
          <stop offset="35%" stopColor="#DC2626" />
          <stop offset="68%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
        <linearGradient id={innerGradId} x1="12" y1="12" x2="88" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#050507" />
        </linearGradient>
        <linearGradient id={triGradA} x1="25" y1="22" x2="75" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={triGradB} x1="78" y1="68" x2="26" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6B21A8" />
        </linearGradient>
        <linearGradient id={triGradC} x1="24" y1="74" x2="52" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
      </defs>

      {/* Outer crimson beveled frame matching screenshot */}
      <rect x="2" y="2" width="96" height="96" rx="22" fill={`url(#${gradId})`} />
      <rect x="5" y="5" width="90" height="90" rx="19" stroke="#FCA5A5" strokeOpacity="0.28" strokeWidth="1.2" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="#09090B" />

      {app.iconVariant === 'linea-vts' && (
        <>
          <rect x="13" y="13" width="74" height="74" rx="12" fill={`url(#${innerGradId})`} />
          <rect x="17" y="17" width="66" height="66" rx="9" stroke="#B91C1C" strokeOpacity="0.7" strokeWidth="1.8" />
          <text
            x="50"
            y="63"
            textAnchor="middle"
            fill="#FACC15"
            fontSize="38"
            fontWeight="800"
            fontFamily="Archivo, system-ui, sans-serif"
            letterSpacing="-1.5"
          >
            LV
          </text>
        </>
      )}

      {app.iconVariant === 'linea-v2' && (
        <>
          <rect x="14" y="14" width="72" height="72" rx="13" fill="#6E7075" />
          <rect x="14" y="14" width="72" height="36" rx="13" fill="#FFFFFF" fillOpacity="0.08" />
          <text
            x="50"
            y="63"
            textAnchor="middle"
            fill="#F4F4F5"
            fontSize="40"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          >
            A
          </text>
          <g transform="translate(68, 68)">
            <circle cx="12" cy="12" r="14" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.4" />
            <path d="M12 2 A10 10 0 0 1 20.66 7 L12 7 Z" fill="#EA4335" />
            <path d="M20.66 7 A10 10 0 0 1 12 22 L16.33 14.5 Z" fill="#FBBC05" />
            <path d="M12 22 A10 10 0 0 1 3.34 7 L7.67 14.5 Z" fill="#34A853" />
            <path d="M3.34 7 A10 10 0 0 1 12 2 L12 7 L7.67 14.5 Z" fill="#EA4335" />
            <circle cx="12" cy="12" r="5" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="3.8" fill="#4285F4" />
          </g>
        </>
      )}

      {app.iconVariant === 'biblebook' && (
        <>
          <rect x="13" y="13" width="74" height="74" rx="12" fill="#0C0814" />
          <circle cx="50" cy="52" r="26" fill="#F97316" fillOpacity="0.14" />
          <g transform="translate(0, 2)">
            <polygon points="50,20 79,70 67,70 50,40 44,50 32,50" fill={`url(#${triGradA})`} />
            <polygon points="79,70 21,70 27,59 61,59 55,49 67,49" fill={`url(#${triGradB})`} />
            <polygon points="21,70 50,20 56,30 39,59 51,59 45,70" fill={`url(#${triGradC})`} />
            <polygon points="50,41 60,59 40,59" fill="#0C0814" />
            <polygon points="50,20 79,70 67,70 50,40" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1" fill="none" />
          </g>
        </>
      )}

      {app.iconVariant === 'linea-de-o' && (
        <>
          <rect x="13" y="13" width="74" height="74" rx="12" fill="#0B1326" />
          <path
            d="M50 20 L74 28 V48 C74 63 63 73 50 80 C37 73 26 63 26 48 V28 L50 20 Z"
            fill="#0F172A"
            stroke="#E5B94E"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M50 25 L69 31.5 V47.5 C69 59.5 60.5 68 50 74 C39.5 68 31 59.5 31 47.5 V31.5 L50 25 Z"
            stroke="#E5B94E"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />
          <path
            d="M42 36 V59 H58"
            stroke="#F5D06A"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="57" cy="49" r="3.4" fill="#F5D06A" />
        </>
      )}

      {app.iconVariant === 'monogram' && (
        <>
          <rect x="13" y="13" width="74" height="74" rx="12" fill={`url(#${innerGradId})`} />
          <rect
            x="17"
            y="17"
            width="66"
            height="66"
            rx="9"
            stroke={app.accentHex}
            strokeOpacity="0.72"
            strokeWidth="2"
          />
          <circle cx="50" cy="50" r="24" fill={app.accentHex} fillOpacity="0.12" />
          <text
            x="50"
            y="63"
            textAnchor="middle"
            fill={app.accentHex}
            fontSize="36"
            fontWeight="800"
            fontFamily="Archivo, system-ui, sans-serif"
            letterSpacing="-1"
          >
            {(app.shortLabel || app.name.slice(0, 2)).toUpperCase().slice(0, 3)}
          </text>
        </>
      )}
    </svg>
  );
};
