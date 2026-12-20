import type {
  calcularMapaTropicalPorLocal,
  calcularSolPorData,
  PlanetaTropical,
} from '@/lib/astrology/tropical';
import { normalizarGraus, SIGNOS } from '@/lib/astrology/sideral';
import {
  ASPECTOS,
  CASAS,
  PLANETAS,
  SIGNIFICADOS,
} from './conhecimento/mapa-ocidental';

type MapaCompleto = ReturnType<typeof calcularMapaTropicalPorLocal>;
type MapaSolar = ReturnType<typeof calcularSolPorData>;

export interface LeituraTropical {
  versao: 1;
  tipo: 'ocidental';
  natureza: 'interpretacao-simbolica';
  resumo: string;
  planetas: Array<{
    planeta: PlanetaTropical;
    nome: string;
    casa: number | null;
    texto: string;
  }>;
  ascendente: string | null;
  aspectos: string[];
  limites: string[];
}

/** Nunca usa dashas, nakshatras, doshas ou correspondências dos outros mapas. */
export function lerMapaTropical(
  mapa: MapaCompleto | MapaSolar
): LeituraTropical {
  if ('sol' in mapa) {
    const signo = mapa.sol.signo;
    const indice = signo ? SIGNOS.indexOf(signo) : -1;
    return {
      versao: 1,
      tipo: 'ocidental',
      natureza: 'interpretacao-simbolica',
      resumo:
        signo && indice >= 0
          ? `Sol em ${signo}: nesta leitura simbólica ocidental, o tema é ${SIGNIFICADOS[indice]}.`
          : `Seu signo solar pode variar entre ${mapa.sol.signosPossiveis.join(' e ')}. A data sozinha não permite escolher um deles; informe hora e cidade para confirmar.`,
      planetas: [],
      ascendente: null,
      aspectos: [],
      limites: [
        ...mapa.indisponivel,
        'Leitura solar geral, sem previsão individual do dia.',
      ],
    };
  }
  const planetas = mapa.planetas.map(({ planeta, posicao }) => {
    const info = PLANETAS[planeta];
    const casa = mapa.ascendente
      ? Math.floor(
          normalizarGraus(posicao.longitude - mapa.ascendente.longitude) / 30
        ) + 1
      : null;
    return {
      planeta,
      nome: info.nome,
      casa,
      texto: `${info.nome} em ${posicao.signo}: ${info.tema} ganha o tom de ${SIGNIFICADOS[posicao.indice]}.${casa ? ` Na casa ${casa}, a reflexão se concentra em ${CASAS[casa - 1]}.` : ''}`,
    };
  });
  return {
    versao: 1,
    tipo: 'ocidental',
    natureza: 'interpretacao-simbolica',
    resumo: planetas.find((p) => p.planeta === 'sol')!.texto,
    planetas,
    ascendente: mapa.ascendente
      ? `Ascendente em ${mapa.ascendente.signo}: a maneira de se apresentar e iniciar experiências pode ser explorada pelo tema de ${SIGNIFICADOS[mapa.ascendente.indice]}.`
      : null,
    aspectos: mapa.aspectos.map(
      (a) =>
        `${PLANETAS[a.primeiro].nome} em ${a.aspecto} com ${PLANETAS[a.segundo].nome}, orbe ${a.orbe.toFixed(2)}°: ${ASPECTOS[a.aspecto]}.`
    ),
    limites: [
      ...mapa.indisponivel,
      'Leitura natal simbólica; não representa uma previsão individual do dia nem determina acontecimentos.',
    ],
  };
}
