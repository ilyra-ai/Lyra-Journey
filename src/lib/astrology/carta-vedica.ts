import { SIGLA_DO_GRAHA } from './astrolabio';
import type { PontoNoVarga } from './vargas';

/**
 * Ocupação das cartas védicas (tarefa 243): o que vai em cada signo e em
 * cada casa, nos dois estilos tradicionais.
 *
 * - Sul da Índia: os signos ficam fixos na grade e o ascendente é marcado.
 * - Norte da Índia: as casas ficam fixas (a casa 1 é o losango de cima) e
 *   os signos giram conforme o ascendente; cada casa mostra o número do
 *   signo (1 = Áries … 12 = Peixes).
 *
 * As posições vêm do motor (`vargas.ts`): aqui só se organiza a exibição,
 * com os astros empilhados na ordem tradicional e o grau no D1.
 */

/** Só o que o desenho precisa de cada ponto. */
type PontoDaCarta = Pick<PontoNoVarga, 'ponto' | 'indiceDoSigno'>;

export interface OcupanteDaCarta {
  /** 'lagna' ou o graha. */
  ponto: string;
  sigla: string;
  /** Grau inteiro dentro do signo (só no D1). */
  grau: number | null;
}

/** Ordem tradicional de listagem dos astros (Sol a Ketu). */
const ORDEM = [
  'lagna',
  'sol',
  'lua',
  'marte',
  'mercurio',
  'jupiter',
  'venus',
  'saturno',
  'rahu',
  'ketu',
];

/**
 * Astros de cada signo (0 = Áries), empilhados na ordem tradicional. Os
 * graus, quando informados (D1), vão junto de cada sigla.
 */
export function ocupantesPorSigno(
  varga: { lagna: PontoDaCarta | null; planetas: readonly PontoDaCarta[] },
  grausNoSigno?: ReadonlyMap<string, number>
): Map<number, OcupanteDaCarta[]> {
  const porSigno = new Map<number, OcupanteDaCarta[]>();
  const pontos = [...(varga.lagna ? [varga.lagna] : []), ...varga.planetas];
  for (const p of pontos) {
    const grau = grausNoSigno?.get(p.ponto);
    const lista = porSigno.get(p.indiceDoSigno) ?? [];
    lista.push({
      ponto: p.ponto,
      sigla: p.ponto === 'lagna' ? 'Asc' : (SIGLA_DO_GRAHA[p.ponto] ?? p.ponto),
      grau: grau === undefined ? null : Math.floor(grau),
    });
    porSigno.set(p.indiceDoSigno, lista);
  }
  for (const lista of porSigno.values()) {
    lista.sort((a, b) => ORDEM.indexOf(a.ponto) - ORDEM.indexOf(b.ponto));
  }
  return porSigno;
}

/** Signo (0 = Áries) que cai na casa 1–12 a partir do signo do ascendente. */
export function signoDaCasa(casa: number, signoDoAscendente: number) {
  return (signoDoAscendente + casa - 1) % 12;
}

/**
 * Desenho da carta do norte da Índia num quadrado de 0 a 400: cada casa é
 * um losango (1, 4, 7 e 10) ou um triângulo, com o centro onde os astros são
 * empilhados e o canto onde vai o número do signo. A casa 1 fica em cima e
 * as seguintes correm no sentido anti-horário, como na tradição.
 */
export const CASAS_DO_NORTE: ReadonlyArray<{
  casa: number;
  pontos: string;
  centro: [number, number];
  numero: [number, number];
  /** Linhas que cabem sem sair da casa. */
  linhas: number;
}> = [
  {
    casa: 1,
    pontos: '200,0 300,100 200,200 100,100',
    centro: [200, 92],
    numero: [200, 180],
    linhas: 5,
  },
  {
    casa: 2,
    pontos: '0,0 200,0 100,100',
    centro: [100, 30],
    numero: [100, 84],
    linhas: 2,
  },
  {
    casa: 3,
    pontos: '0,0 100,100 0,200',
    centro: [34, 100],
    numero: [84, 100],
    linhas: 3,
  },
  {
    casa: 4,
    pontos: '0,200 100,100 200,200 100,300',
    centro: [92, 200],
    numero: [180, 200],
    linhas: 5,
  },
  {
    casa: 5,
    pontos: '0,200 100,300 0,400',
    centro: [34, 300],
    numero: [84, 300],
    linhas: 3,
  },
  {
    casa: 6,
    pontos: '0,400 100,300 200,400',
    centro: [100, 368],
    numero: [100, 316],
    linhas: 2,
  },
  {
    casa: 7,
    pontos: '200,400 100,300 200,200 300,300',
    centro: [200, 308],
    numero: [200, 220],
    linhas: 5,
  },
  {
    casa: 8,
    pontos: '200,400 300,300 400,400',
    centro: [300, 368],
    numero: [300, 316],
    linhas: 2,
  },
  {
    casa: 9,
    pontos: '400,400 300,300 400,200',
    centro: [366, 300],
    numero: [316, 300],
    linhas: 3,
  },
  {
    casa: 10,
    pontos: '400,200 300,300 200,200 300,100',
    centro: [308, 200],
    numero: [220, 200],
    linhas: 5,
  },
  {
    casa: 11,
    pontos: '400,200 300,100 400,0',
    centro: [366, 100],
    numero: [316, 100],
    linhas: 3,
  },
  {
    casa: 12,
    pontos: '400,0 300,100 200,0',
    centro: [300, 30],
    numero: [300, 84],
    linhas: 2,
  },
];

/**
 * Agrupa as siglas em linhas para caber na casa: até `linhas` linhas, com
 * mais de uma sigla por linha quando há muitos astros no mesmo signo.
 */
export function linhasDaCasa(
  ocupantes: readonly OcupanteDaCarta[],
  linhas: number
): string[] {
  const textos = ocupantes.map((o) =>
    o.grau === null ? o.sigla : `${o.sigla} ${o.grau}°`
  );
  if (textos.length <= linhas) return textos;
  const porLinha = Math.ceil(textos.length / linhas);
  const agrupadas: string[] = [];
  for (let i = 0; i < textos.length; i += porLinha) {
    agrupadas.push(textos.slice(i, i + porLinha).join(' '));
  }
  return agrupadas;
}
