import { cn } from '@/lib/utils';

import styles from './MolduraCelestial.module.css';

/** Pedaço de roda astrológica em traço fino, para o fundo do cartão. */
function Roda({ className }: { className: string }) {
  const raios = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <circle cx="100" cy="100" r="96" />
      <circle cx="100" cy="100" r="80" />
      <circle cx="100" cy="100" r="58" strokeDasharray="2 4" />
      <circle cx="100" cy="100" r="34" />
      {raios.map((angulo) => (
        <line
          key={angulo}
          x1={100 + 34 * Math.cos(angulo)}
          y1={100 + 34 * Math.sin(angulo)}
          x2={100 + 96 * Math.cos(angulo)}
          y2={100 + 96 * Math.sin(angulo)}
        />
      ))}
    </svg>
  );
}

const CANTOS = ['noroeste', 'nordeste', 'sudoeste', 'sudeste'] as const;

/**
 * Níveis da moldura (tarefa 332, escolha do usuário em 23/12/2026):
 * - `completa`: filete com cantos em arco, estrelas e a roda apagada no
 *   fundo; só nos 2 ou 3 cartões de destaque de cada tela.
 * - `filete`: filete com cantos e estrelas, sem a roda; cartões
 *   importantes (Meu mapa, Seus vínculos, Linha temporal).
 * - `simples`: só uma borda dourada fina; listas, formulários e ajustes.
 */
export type NivelDaMoldura = 'completa' | 'filete' | 'simples';

/** Classe para o cartão que recebe a moldura: posição, camada e sem borda. */
export const hospedeiroDaMoldura = styles.hospedeiro;

/**
 * Moldura dourada dos cartões premium (tarefa 318), em três níveis (tarefa
 * 332). Só decoração; fica atrás do conteúdo. O cartão precisa da classe
 * `hospedeiroDaMoldura`.
 */
export function MolduraCelestial({
  nivel = 'completa',
}: {
  nivel?: NivelDaMoldura;
}) {
  return (
    <div className={cn(styles.moldura, styles[nivel])} aria-hidden="true">
      {nivel === 'completa' ? (
        <>
          <Roda className={cn(styles.roda, styles.rodaAlta)} />
          <Roda className={cn(styles.roda, styles.rodaBaixa)} />
        </>
      ) : null}
      {nivel !== 'simples'
        ? CANTOS.map((canto) => (
            <svg
              key={canto}
              viewBox="0 0 44 44"
              className={cn(styles.canto, styles[canto])}
            >
              <path className={styles.arco} d="M44 12A32 32 0 0 1 12 44" />
              <path
                className={styles.estrela}
                d="M10 2Q11.2 8.8 18 10Q11.2 11.2 10 18Q8.8 11.2 2 10Q8.8 8.8 10 2Z"
              />
            </svg>
          ))
        : null}
    </div>
  );
}
