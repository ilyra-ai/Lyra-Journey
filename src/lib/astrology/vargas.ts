import { normalizarGraus, SIGNOS } from './sideral';

/**
 * Shodashavarga: os 16 mapas divisionais de Parāśara (Brihat Parāśara Horā
 * Śāstra, cap. 6), derivados só das longitudes siderais natais. O D9 e o D10
 * seguem as mesmas regras de `inovacoes/numerica.ts` (conferido em teste).
 */

export const DIVISOES = [
  1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60,
] as const;

export type Divisao = (typeof DIVISOES)[number];

export interface DefinicaoDoVarga {
  divisao: Divisao;
  /** Código curto: "D9". */
  codigo: string;
  nome: string;
  /** Nome em sânscrito transliterado. */
  sanscrito: string;
  /** Tema de vida que o varga mostra, em uma frase. */
  tema: string;
}

export const VARGAS: Record<Divisao, DefinicaoDoVarga> = {
  1: {
    divisao: 1,
    codigo: 'D1',
    nome: 'Rashi',
    sanscrito: 'Rāśi',
    tema: 'o mapa de base: corpo, temperamento e a vida como um todo',
  },
  2: {
    divisao: 2,
    codigo: 'D2',
    nome: 'Hora',
    sanscrito: 'Horā',
    tema: 'recursos, riqueza e o modo de sustentar a vida',
  },
  3: {
    divisao: 3,
    codigo: 'D3',
    nome: 'Drekkana',
    sanscrito: 'Drekkāṇa',
    tema: 'irmãos, coragem e iniciativa',
  },
  4: {
    divisao: 4,
    codigo: 'D4',
    nome: 'Chaturthamsa',
    sanscrito: 'Chaturthāṁśa',
    tema: 'lar, bens, conforto e boa sorte',
  },
  7: {
    divisao: 7,
    codigo: 'D7',
    nome: 'Saptamsa',
    sanscrito: 'Saptāṁśa',
    tema: 'filhos, descendência e criatividade',
  },
  9: {
    divisao: 9,
    codigo: 'D9',
    nome: 'Navamsa',
    sanscrito: 'Navāṁśa',
    tema: 'parcerias, dharma e a força interior dos planetas',
  },
  10: {
    divisao: 10,
    codigo: 'D10',
    nome: 'Dashamsa',
    sanscrito: 'Daśāṁśa',
    tema: 'carreira, realizações e lugar no mundo',
  },
  12: {
    divisao: 12,
    codigo: 'D12',
    nome: 'Dwadashamsa',
    sanscrito: 'Dvādaśāṁśa',
    tema: 'pais e herança familiar',
  },
  16: {
    divisao: 16,
    codigo: 'D16',
    nome: 'Shodashamsa',
    sanscrito: 'Ṣoḍaśāṁśa',
    tema: 'veículos, confortos e felicidade',
  },
  20: {
    divisao: 20,
    codigo: 'D20',
    nome: 'Vimshamsa',
    sanscrito: 'Viṁśāṁśa',
    tema: 'vida espiritual e devoção',
  },
  24: {
    divisao: 24,
    codigo: 'D24',
    nome: 'Chaturvimshamsa',
    sanscrito: 'Chaturviṁśāṁśa',
    tema: 'estudo, aprendizagem e conhecimento',
  },
  27: {
    divisao: 27,
    codigo: 'D27',
    nome: 'Saptavimshamsa',
    sanscrito: 'Saptaviṁśāṁśa',
    tema: 'forças e fragilidades',
  },
  30: {
    divisao: 30,
    codigo: 'D30',
    nome: 'Trimshamsa',
    sanscrito: 'Triṁśāṁśa',
    tema: 'desafios e aprendizados difíceis',
  },
  40: {
    divisao: 40,
    codigo: 'D40',
    nome: 'Khavedamsa',
    sanscrito: 'Khavedāṁśa',
    tema: 'herança da linha materna e hábitos',
  },
  45: {
    divisao: 45,
    codigo: 'D45',
    nome: 'Akshavedamsa',
    sanscrito: 'Akṣavedāṁśa',
    tema: 'caráter e herança da linha paterna',
  },
  60: {
    divisao: 60,
    codigo: 'D60',
    nome: 'Shashtiamsa',
    sanscrito: 'Ṣaṣṭyāṁśa',
    tema: 'karma de fundo, o tom geral da vida',
  },
};

const ciclo = (indice: number) => ((indice % 12) + 12) % 12;

/** Faixas do Trimshamsa: [limite em graus, signo]. */
const TRIMSHAMSA_IMPAR: ReadonlyArray<readonly [number, number]> = [
  [5, 0], // Marte → Áries
  [10, 10], // Saturno → Aquário
  [18, 8], // Júpiter → Sagitário
  [25, 2], // Mercúrio → Gêmeos
  [30, 6], // Vênus → Libra
];
const TRIMSHAMSA_PAR: ReadonlyArray<readonly [number, number]> = [
  [5, 1], // Vênus → Touro
  [12, 5], // Mercúrio → Virgem
  [20, 11], // Júpiter → Peixes
  [25, 9], // Saturno → Capricórnio
  [30, 7], // Marte → Escorpião
];

/**
 * Índice do signo (0 = Áries) da longitude sideral no varga pedido.
 * Signo "ímpar" = Áries, Gêmeos, Leão... (índice par a partir de 0);
 * modalidade pelo resto de 3 (0 móvel, 1 fixo, 2 duplo); elemento pelo resto
 * de 4 (0 fogo, 1 terra, 2 ar, 3 água).
 */
export function signoNoVarga(longitude: number, divisao: Divisao): number {
  const lon = normalizarGraus(longitude);
  const signo = Math.floor(lon / 30);
  const grau = lon - signo * 30;
  const parte = Math.min(divisao - 1, Math.floor(grau / (30 / divisao)));
  const impar = signo % 2 === 0;
  const modalidade = signo % 3;
  switch (divisao) {
    case 1:
      return signo;
    case 2:
      return impar ? (grau < 15 ? 4 : 3) : grau < 15 ? 3 : 4;
    case 3:
      return ciclo(signo + 4 * parte);
    case 4:
      return ciclo(signo + 3 * parte);
    case 7:
      return ciclo(impar ? signo + parte : signo + 6 + parte);
    case 9:
      return ciclo(signo + [0, 8, 4][modalidade] + parte);
    case 10:
      return ciclo(impar ? signo + parte : signo + 8 + parte);
    case 12:
      return ciclo(signo + parte);
    case 16:
      return ciclo([0, 4, 8][modalidade] + parte);
    case 20:
      return ciclo([0, 8, 4][modalidade] + parte);
    case 24:
      return ciclo((impar ? 4 : 3) + parte);
    case 27:
      return ciclo([0, 3, 6, 9][signo % 4] + parte);
    case 30: {
      const faixas = impar ? TRIMSHAMSA_IMPAR : TRIMSHAMSA_PAR;
      return (faixas.find(([limite]) => grau < limite) ?? faixas[4])[1];
    }
    case 40:
      return ciclo((impar ? 0 : 6) + parte);
    case 45:
      return ciclo([0, 4, 8][modalidade] + parte);
    case 60:
      return ciclo(signo + parte);
  }
}

export interface PontoNoVarga {
  /** 'lagna' ou o graha. */
  ponto: string;
  indiceDoSigno: number;
  nomeDoSigno: string;
  /** Casa contada do Lagna do próprio varga; null sem Lagna. */
  casa: number | null;
  /** Mesmo signo no D1 e no varga (vargottama). */
  vargottama: boolean;
}

export interface MapaDoVarga extends DefinicaoDoVarga {
  lagna: PontoNoVarga | null;
  planetas: PontoNoVarga[];
}

/** Monta os 16 vargas a partir das longitudes siderais natais. */
export function calcularVargas(
  lagna: number | null,
  planetas: ReadonlyArray<{ graha: string; longitude: number }>
): MapaDoVarga[] {
  return DIVISOES.map((divisao) => {
    const signoDoLagna = lagna === null ? null : signoNoVarga(lagna, divisao);
    const ponto = (nome: string, longitude: number): PontoNoVarga => {
      const indice = signoNoVarga(longitude, divisao);
      return {
        ponto: nome,
        indiceDoSigno: indice,
        nomeDoSigno: SIGNOS[indice],
        casa: signoDoLagna === null ? null : ciclo(indice - signoDoLagna) + 1,
        vargottama: indice === Math.floor(normalizarGraus(longitude) / 30),
      };
    };
    return {
      ...VARGAS[divisao],
      lagna: lagna === null ? null : ponto('lagna', lagna),
      planetas: planetas.map((p) => ponto(p.graha, p.longitude)),
    };
  });
}
