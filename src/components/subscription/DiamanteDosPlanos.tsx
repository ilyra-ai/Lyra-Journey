import { useId } from 'react';

import { cn } from '@/lib/utils';

/**
 * Diamante dourado dos Planos (tarefa 319), desenhado em SVG no lugar de
 * uma imagem: lapidação em facetas com três tons de ouro, brilho por trás,
 * anel fino com pontos e estrelinhas, fundo transparente nos dois temas.
 */
export function DiamanteDosPlanos({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const claro = `${id}-claro`;
  const medio = `${id}-medio`;
  const escuro = `${id}-escuro`;
  const brilho = `${id}-brilho`;
  // Topo A B C, cintura D E F G e ponta H.
  const A = '40 44';
  const B = '60 44';
  const C = '80 44';
  const D = '26 58';
  const E = '48 58';
  const F = '72 58';
  const G = '94 58';
  const H = '60 94';
  const facetas: [string, string][] = [
    [`${A} ${D} ${E}`, medio],
    [`${A} ${E} ${B}`, claro],
    [`${B} ${E} ${F}`, medio],
    [`${B} ${F} ${C}`, claro],
    [`${C} ${F} ${G}`, escuro],
    [`${D} ${E} ${H}`, claro],
    [`${E} ${F} ${H}`, medio],
    [`${F} ${G} ${H}`, escuro],
  ];
  const estrela = (x: number, y: number, r: number) =>
    `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={claro} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6d2" />
          <stop offset="1" stopColor="#ecc463" />
        </linearGradient>
        <linearGradient id={medio} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d27a" />
          <stop offset="1" stopColor="#c28c2c" />
        </linearGradient>
        <linearGradient id={escuro} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d7a243" />
          <stop offset="1" stopColor="#8a5c16" />
        </linearGradient>
        <radialGradient id={brilho}>
          <stop offset="0" stopColor="#f6d98a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6d98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="44" fill={`url(#${brilho})`} />
      <circle
        cx="60"
        cy="60"
        r="54"
        fill="none"
        stroke="#c9a14a"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />
      {[
        [6, 60],
        [114, 60],
        [22, 98],
      ].map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="2.6"
          fill="none"
          stroke="#c9a14a"
          strokeWidth="1.2"
        />
      ))}
      <g fill="#d9b45a">
        <path d={estrela(92, 16, 8)} />
        <path d={estrela(48, 24, 4)} />
        <path d={estrela(66, 20, 3.4)} />
        <path d={estrela(32, 86, 3.2)} />
        <path d={estrela(88, 86, 3.2)} />
      </g>
      <g
        stroke="#fff3cf"
        strokeOpacity="0.85"
        strokeWidth="0.8"
        strokeLinejoin="round"
      >
        {facetas.map(([pontos, gradiente]) => (
          <polygon key={pontos} points={pontos} fill={`url(#${gradiente})`} />
        ))}
      </g>
      <path
        d={`M${A} L${C} L${G} L${H} L${D} Z`}
        fill="none"
        stroke="#9a6a1e"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
