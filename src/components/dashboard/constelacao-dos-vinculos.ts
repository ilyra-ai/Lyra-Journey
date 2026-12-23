import type {
  IdDoVinculo,
  LeituraDoVinculo,
} from '@/lib/lyra/vinculos-familiares';

/**
 * Constelação do cartão "Seus vínculos" (tarefa 240): "Você" no centro e
 * os parentes numa elipse ao redor, em duas famílias. A geometria segue o
 * mockup aprovado (área de 500 x 236, elipse de raios 175 x 86).
 */
export type Familia = 'origem' | 'sua';

/** Na ordem em que aparecem ao redor, a partir do topo, no sentido horário. */
export const FAMILIAS: Record<Familia, readonly IdDoVinculo[]> = {
  origem: [
    'mae',
    'pai',
    'irmaos-mais-velhos',
    'avos-paternos',
    'avos-maternos',
    'tios-maternos',
    'irmaos-mais-novos',
  ],
  sua: ['conjuge', 'filhos', 'netos', 'sogro', 'sogra'],
};

export const ROTULOS_DAS_FAMILIAS: Record<Familia, string> = {
  origem: 'Família de origem',
  sua: 'Sua família',
};

/** Nomes curtos para caber na constelação; o detalhe mostra o completo. */
export const NOME_NA_CONSTELACAO: Partial<Record<IdDoVinculo, string>> = {
  conjuge: 'Cônjuge',
  filhos: 'Filhos',
};

const LARGURA = 500;
const ALTURA = 236;
export const CENTRO = { x: 250, y: 112 } as const;
const RAIO = { x: 175, y: 86 } as const;

export interface PontoDaConstelacao {
  x: number;
  y: number;
  /** Posição em % da área, para os botões sobre o desenho. */
  esquerda: number;
  topo: number;
  /** Nó de cima: o nome fica ao lado, para não cobrir a linha até "Você". */
  rotuloAoLado: boolean;
}

export function pontosDaConstelacao(total: number): PontoDaConstelacao[] {
  return Array.from({ length: total }, (_, indice) => {
    const angulo = -Math.PI / 2 + (indice * 2 * Math.PI) / total;
    const x = CENTRO.x + RAIO.x * Math.cos(angulo);
    const y = CENTRO.y + RAIO.y * Math.sin(angulo);
    return {
      x,
      y,
      esquerda: (x / LARGURA) * 100,
      topo: (y / ALTURA) * 100,
      rotuloAoLado: Math.sin(angulo) < -0.9,
    };
  });
}

export const AREA = { largura: LARGURA, altura: ALTURA } as const;

/** Parentes da família na ordem da constelação (os que o mapa trouxe). */
export function vinculosDaFamilia(
  vinculos: readonly LeituraDoVinculo[],
  familia: Familia
): LeituraDoVinculo[] {
  return FAMILIAS[familia].flatMap((id) => {
    const vinculo = vinculos.find((item) => item.id === id);
    return vinculo ? [vinculo] : [];
  });
}

/** Começa pelo vínculo que pede atenção; sem nenhum, pelo primeiro. */
export function vinculoInicial(
  vinculos: readonly LeituraDoVinculo[]
): LeituraDoVinculo | null {
  return (
    vinculos.find((item) => item.pesa === 'sim') ??
    vinculos.find((item) => item.tom === 'atrito') ??
    vinculos[0] ??
    null
  );
}

/**
 * Cartões do painel (tarefa 278): primeiro a pessoa em foco e, em seguida,
 * todas as outras que pedem atenção, das duas famílias, começando pela que
 * está na tela. Antes só a primeira aparecia.
 */
export function vinculosEmDestaque(
  vinculos: readonly LeituraDoVinculo[],
  familia: Familia,
  escolhido: IdDoVinculo | null,
  /**
   * Só a própria família (tarefa 382): no computador cada constelação tem a
   * sua coluna de "Pede atenção" logo abaixo, lado a lado.
   */
  soDaFamilia = false
): LeituraDoVinculo[] {
  const daFamilia = vinculosDaFamilia(vinculos, familia);
  const foco =
    daFamilia.find((item) => item.id === escolhido) ??
    vinculoInicial(daFamilia);
  const outraFamilia = familia === 'origem' ? 'sua' : 'origem';
  const outros = [
    ...daFamilia,
    ...(soDaFamilia ? [] : vinculosDaFamilia(vinculos, outraFamilia)),
  ]
    .filter((item) => item.tom === 'atrito' && item.id !== foco?.id)
    .sort((a, b) => Number(b.pesa === 'sim') - Number(a.pesa === 'sim'));
  return foco ? [foco, ...outros] : outros;
}
