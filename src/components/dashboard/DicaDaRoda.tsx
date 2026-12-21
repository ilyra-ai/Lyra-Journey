'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

import styles from './DicaDaRoda.module.css';

interface Balao {
  titulo: string;
  texto: string;
  x: number;
  y: number;
  embaixo: boolean;
}

const MARGEM = 96;

/**
 * Balão das rodas (tarefa 310). Envolve o desenho e mostra o nome e a frase
 * do elemento sob o ponteiro, lidos de `data-dica` e `data-dica-texto`. No
 * toque, o balão fica até o próximo toque fora de um elemento com dica.
 */
export function DicaDaRoda({
  className,
  children,
  ...resto
}: React.HTMLAttributes<HTMLDivElement>) {
  const [balao, setBalao] = React.useState<Balao | null>(null);

  const mostrar = (evento: React.PointerEvent<HTMLDivElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const alvo = (evento.target as Element).closest('[data-dica]');
    if (!alvo || !evento.currentTarget.contains(alvo)) {
      setBalao(null);
      return;
    }
    const y = evento.clientY - caixa.top;
    const proximo: Balao = {
      titulo: alvo.getAttribute('data-dica') ?? '',
      texto: alvo.getAttribute('data-dica-texto') ?? '',
      x: Math.min(
        Math.max(
          evento.clientX - caixa.left,
          Math.min(MARGEM, caixa.width / 2)
        ),
        Math.max(caixa.width - MARGEM, caixa.width / 2)
      ),
      y,
      embaixo: y < caixa.height * 0.3,
    };
    setBalao((atual) =>
      atual &&
      atual.titulo === proximo.titulo &&
      Math.abs(atual.x - proximo.x) < 2 &&
      Math.abs(atual.y - proximo.y) < 2
        ? atual
        : proximo
    );
  };

  return (
    <div
      {...resto}
      className={cn(styles.area, className)}
      onPointerMove={mostrar}
      onPointerDown={mostrar}
      onPointerLeave={(evento) => {
        if (evento.pointerType !== 'touch') setBalao(null);
      }}
    >
      {children}
      {balao ? (
        <span
          className={styles.balao}
          data-embaixo={balao.embaixo || undefined}
          style={{ left: balao.x, top: balao.y }}
          aria-hidden="true"
        >
          <strong>{balao.titulo}</strong>
          {balao.texto ? <span>{balao.texto}</span> : null}
        </span>
      ) : null}
    </div>
  );
}
