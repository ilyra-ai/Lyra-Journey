'use client';

import * as React from 'react';

import {
  CENTRO,
  fatia,
  LADO_DA_RODA,
  ponto,
  RAIOS,
} from '@/lib/astrology/roda-ocidental';
import {
  type Signo,
  SIGNOS_OCIDENTAIS,
} from '@/lib/lyra/conhecimento/signos-ocidentais';
import { cn } from '@/lib/utils';

import styles from './MapaOcidental.module.css';

/**
 * Peças da roda dos signos (tarefas 242 e 306), usadas na roda interativa do
 * mapa ocidental e nos mapas pequenos do cartão do Painel.
 */

export const SIGNOS = Object.keys(SIGNOS_OCIDENTAIS) as Signo[];
export const ELEMENTO = {
  fogo: { classe: styles.fogo, emoji: '🔥', nome: 'Fogo' },
  terra: { classe: styles.terra, emoji: '🌿', nome: 'Terra' },
  ar: { classe: styles.ar, emoji: '💨', nome: 'Ar' },
  água: { classe: styles.agua, emoji: '💧', nome: 'Água' },
} as const;

export const CLASSE_DO_ASPECTO: Record<string, string> = {
  conjunção: styles.conjuncao,
  sextil: styles.sextil,
  quadratura: styles.quadratura,
  trígono: styles.trigono,
  oposição: styles.oposicao,
};

/** Posição de um botão sobre o desenho, em porcentagem do quadrado. */
export function lugar(longitude: number, raio: number, ascendente: number) {
  const { x, y } = ponto(longitude, raio, ascendente);
  // Arredondado para o servidor e o navegador escreverem o mesmo valor.
  return {
    left: `${((x / LADO_DA_RODA) * 100).toFixed(3)}%`,
    top: `${((y / LADO_DA_RODA) * 100).toFixed(3)}%`,
  };
}

export function AnelDosSignos({
  ascendente,
  destacados,
}: {
  ascendente: number;
  destacados: readonly string[];
}) {
  return (
    <>
      {SIGNOS.map((signo, i) => (
        <path
          key={signo}
          d={fatia(i * 30, 30, RAIOS.fora, RAIOS.zodiaco, ascendente)}
          className={cn(
            styles.setor,
            ELEMENTO[SIGNOS_OCIDENTAIS[signo].elemento].classe
          )}
          data-ativo={destacados.includes(signo)}
        />
      ))}
      {Array.from({ length: 72 }, (_, i) => {
        const a = ponto(i * 5, RAIOS.zodiaco, ascendente);
        const b = ponto(
          i * 5,
          RAIOS.zodiaco - (i % 6 === 0 ? 0 : i % 2 === 0 ? 14 : 8),
          ascendente
        );
        return (
          <line
            key={i}
            x1={a.x.toFixed(2)}
            y1={a.y.toFixed(2)}
            x2={b.x.toFixed(2)}
            y2={b.y.toFixed(2)}
            className={styles.grau}
          />
        );
      })}
    </>
  );
}

export function FundoDoCeu() {
  const id = React.useId().replace(/:/g, '');
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" className={styles.luzDoCentro} />
          <stop offset="100%" className={styles.bordaDoCeu} />
        </radialGradient>
      </defs>
      <circle cx={CENTRO} cy={CENTRO} r={RAIOS.zodiaco} fill={`url(#${id})`} />
      {/* Estrelas decorativas em posições fixas: não representam dados. */}
      {Array.from({ length: 34 }, (_, i) => {
        const { x, y } = ponto(i * 137.5, 60 + ((i * 83) % 290));
        return (
          <circle
            key={i}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={i % 5 === 0 ? 3 : 1.7}
            className={styles.estrela}
          />
        );
      })}
    </>
  );
}
