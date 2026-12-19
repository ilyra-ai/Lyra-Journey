import type { Graha } from './sideral';

/**
 * Divisão dos períodos do Vimshottari sem dependências de efemérides: pode
 * rodar no navegador para abrir os níveis mais finos sob demanda. Ano do
 * dasha = 365,25 dias; ciclo total de 120 anos.
 */

export const SEQUENCIA_VIMSHOTTARI: ReadonlyArray<{
  graha: Graha;
  anos: number;
}> = [
  { graha: 'ketu', anos: 7 },
  { graha: 'venus', anos: 20 },
  { graha: 'sol', anos: 6 },
  { graha: 'lua', anos: 10 },
  { graha: 'marte', anos: 7 },
  { graha: 'rahu', anos: 18 },
  { graha: 'jupiter', anos: 16 },
  { graha: 'saturno', anos: 19 },
  { graha: 'mercurio', anos: 17 },
];

/**
 * Nomes dos níveis: cada período se divide nos nove grahas, começando pelo
 * próprio senhor, na proporção dos anos de cada um.
 */
export const NIVEIS_DO_DASHA = [
  'Mahadasha',
  'Antardasha',
  'Pratyantardasha',
  'Sookshmadasha',
  'Pranadasha',
] as const;

export interface IntervaloDoDasha {
  graha: Graha;
  inicio: Date;
  fim: Date;
}

/** Os nove subperíodos de um período, do próprio senhor em diante. */
export function subperiodos(periodo: IntervaloDoDasha): IntervaloDoDasha[] {
  const primeiro = SEQUENCIA_VIMSHOTTARI.findIndex(
    (p) => p.graha === periodo.graha
  );
  const duracao = periodo.fim.getTime() - periodo.inicio.getTime();
  const resultado: IntervaloDoDasha[] = [];
  let inicio = periodo.inicio.getTime();
  for (let j = 0; j < 9; j++) {
    const sub = SEQUENCIA_VIMSHOTTARI[(primeiro + j) % 9];
    // O último fecha exatamente no fim do período (sem resto de arredondamento).
    const fim =
      j === 8 ? periodo.fim.getTime() : inicio + (duracao * sub.anos) / 120;
    resultado.push({
      graha: sub.graha,
      inicio: new Date(inicio),
      fim: new Date(fim),
    });
    inicio = fim;
  }
  return resultado;
}
