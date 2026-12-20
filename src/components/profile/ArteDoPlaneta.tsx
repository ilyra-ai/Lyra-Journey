import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Ilustrações próprias dos grahas (tarefa 243), em SVG e com fundo
 * transparente: esferas com o brilho e as cores tradicionais de cada astro
 * no Jyotish (Sol dourado, Lua prateada, Marte vermelho, Mercúrio verde,
 * Júpiter amarelo, Vênus clara, Saturno azul-escuro) e os nodos lunares como
 * a cabeça (Rahu) e a cauda (Ketu) do dragão celeste. Decorativas: o nome do
 * planeta sempre aparece em texto ao lado.
 */

interface Paleta {
  claro: string;
  medio: string;
  escuro: string;
}

/** Cores tradicionais de cada astro, também usadas na roda védica. */
export const PALETAS: Record<string, Paleta> = {
  sol: { claro: '#fff4c2', medio: '#f5b82e', escuro: '#c2620c' },
  lua: { claro: '#ffffff', medio: '#dfe3ea', escuro: '#9aa3b2' },
  marte: { claro: '#ffb199', medio: '#d9472b', escuro: '#7c1d12' },
  mercurio: { claro: '#d9f7c8', medio: '#5fb85a', escuro: '#22643a' },
  jupiter: { claro: '#fff1c9', medio: '#e8b04f', escuro: '#9a5a1c' },
  venus: { claro: '#ffffff', medio: '#f6dfe8', escuro: '#c58aa3' },
  saturno: { claro: '#c9d4f2', medio: '#4c5f9e', escuro: '#1f2650' },
  rahu: { claro: '#d6c9f0', medio: '#6c56a8', escuro: '#2b1f4d' },
  ketu: { claro: '#f3dccb', medio: '#a5714f', escuro: '#4f2f1d' },
  urano: { claro: '#d4f5f6', medio: '#62c3c9', escuro: '#1f6c74' },
  netuno: { claro: '#cddcff', medio: '#4a6fd6', escuro: '#1b2f78' },
  plutao: { claro: '#e8d9cf', medio: '#8a6b5c', escuro: '#3d2a22' },
};

const PADRAO: Paleta = {
  claro: '#f4efe4',
  medio: '#c9b48a',
  escuro: '#6e5a37',
};

export function ArteDoPlaneta({
  graha,
  className,
}: {
  graha: string;
  className?: string;
}) {
  const id = React.useId().replace(/:/g, '');
  const cor = PALETAS[graha] ?? PADRAO;
  const esfera = `esfera-${id}`;
  const halo = `halo-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cn('h-12 w-12 shrink-0', className)}
    >
      <defs>
        <radialGradient id={esfera} cx="36%" cy="32%" r="70%">
          <stop offset="0%" stopColor={cor.claro} />
          <stop offset="55%" stopColor={cor.medio} />
          <stop offset="100%" stopColor={cor.escuro} />
        </radialGradient>
        <radialGradient id={halo} cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor={cor.medio} stopOpacity="0.35" />
          <stop offset="100%" stopColor={cor.medio} stopOpacity="0" />
        </radialGradient>
      </defs>
      {graha === 'sol' ? (
        <g>
          <circle cx="32" cy="32" r="31" fill={`url(#${halo})`} />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="32"
              y1="5"
              x2="32"
              y2="12"
              stroke={cor.medio}
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${i * 30} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="16" fill={`url(#${esfera})`} />
        </g>
      ) : graha === 'lua' ? (
        <g>
          <circle cx="32" cy="32" r="30" fill={`url(#${halo})`} />
          <circle cx="32" cy="32" r="20" fill={`url(#${esfera})`} />
          <circle cx="25" cy="27" r="3.2" fill={cor.escuro} opacity="0.25" />
          <circle cx="38" cy="37" r="4.2" fill={cor.escuro} opacity="0.2" />
          <circle cx="36" cy="24" r="2" fill={cor.escuro} opacity="0.25" />
        </g>
      ) : graha === 'saturno' ? (
        <g>
          <circle cx="32" cy="32" r="30" fill={`url(#${halo})`} />
          <ellipse
            cx="32"
            cy="33"
            rx="27"
            ry="8"
            fill="none"
            stroke="#c9b48a"
            strokeWidth="2.6"
            transform="rotate(-18 32 33)"
          />
          <circle cx="32" cy="32" r="15" fill={`url(#${esfera})`} />
          <path
            d="M7.5 39.5 C 20 47, 46 39, 56.5 26.5"
            fill="none"
            stroke="#e6d3a6"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      ) : graha === 'jupiter' ? (
        <g>
          <circle cx="32" cy="32" r="30" fill={`url(#${halo})`} />
          <circle cx="32" cy="32" r="20" fill={`url(#${esfera})`} />
          <path
            d="M13 27 H51 M12.5 35 H51.5 M15 42 H49"
            stroke={cor.escuro}
            strokeWidth="2"
            opacity="0.3"
          />
          <ellipse
            cx="39"
            cy="38.5"
            rx="4"
            ry="2.4"
            fill={cor.escuro}
            opacity="0.45"
          />
        </g>
      ) : graha === 'rahu' || graha === 'ketu' ? (
        <g>
          <circle cx="32" cy="32" r="30" fill={`url(#${halo})`} />
          <path
            d={
              graha === 'rahu'
                ? 'M14 44 C 14 24, 30 14, 44 18 C 52 21, 52 31, 44 33 C 38 35, 34 30, 38 27'
                : 'M50 20 C 50 40, 34 50, 20 46 C 12 43, 12 33, 20 31 C 26 29, 30 34, 26 37'
            }
            fill="none"
            stroke={`url(#${esfera})`}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle
            cx={graha === 'rahu' ? 44 : 20}
            cy={graha === 'rahu' ? 18 : 46}
            r="6.5"
            fill={cor.medio}
          />
          <circle
            cx={graha === 'rahu' ? 46 : 18}
            cy={graha === 'rahu' ? 16.5 : 47.5}
            r="1.4"
            fill={cor.claro}
          />
        </g>
      ) : (
        <g>
          <circle cx="32" cy="32" r="30" fill={`url(#${halo})`} />
          <circle cx="32" cy="32" r="19" fill={`url(#${esfera})`} />
          {graha === 'marte' ? (
            <>
              <circle cx="26" cy="36" r="3" fill={cor.escuro} opacity="0.3" />
              <circle cx="38" cy="27" r="2" fill={cor.escuro} opacity="0.3" />
            </>
          ) : null}
        </g>
      )}
    </svg>
  );
}
