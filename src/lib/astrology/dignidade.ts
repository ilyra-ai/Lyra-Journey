import { type Graha, REGENTE_DO_SIGNO } from './sideral';

/**
 * Dignidade dos grahas no signo e relação composta (Panchadha Maitri) com o
 * regente do signo, pelas tabelas de Parāśara (BPHS cap. 3). Rahu e Ketu não
 * entram: as fontes clássicas divergem sobre a exaltação dos nodos, e o
 * motor não escolhe uma por conta própria.
 */

export type GrahaClassico = Exclude<Graha, 'rahu' | 'ketu'>;

export const GRAHAS_CLASSICOS: readonly GrahaClassico[] = [
  'sol',
  'lua',
  'marte',
  'mercurio',
  'jupiter',
  'venus',
  'saturno',
];

export function grahaClassico(graha: Graha): graha is GrahaClassico {
  return graha !== 'rahu' && graha !== 'ketu';
}

/** Signo de exaltação (0 = Áries); a queda é o signo oposto. */
const EXALTACAO: Record<GrahaClassico, number> = {
  sol: 0,
  lua: 1,
  marte: 9,
  mercurio: 5,
  jupiter: 3,
  venus: 11,
  saturno: 6,
};

/** Moolatrikona: signo e faixa de graus [início, fim). */
const MOOLATRIKONA: Record<GrahaClassico, readonly [number, number, number]> = {
  sol: [4, 0, 20],
  lua: [1, 3, 30],
  marte: [0, 0, 12],
  mercurio: [5, 15, 20],
  jupiter: [8, 0, 10],
  venus: [6, 0, 15],
  saturno: [10, 0, 20],
};

type Natural = 'amigo' | 'neutro' | 'inimigo';

/** Relação natural (Naisargika): amigos e inimigos; o resto é neutro. */
const NATURAL: Record<
  GrahaClassico,
  { amigos: GrahaClassico[]; inimigos: GrahaClassico[] }
> = {
  sol: { amigos: ['lua', 'marte', 'jupiter'], inimigos: ['venus', 'saturno'] },
  lua: { amigos: ['sol', 'mercurio'], inimigos: [] },
  marte: { amigos: ['sol', 'lua', 'jupiter'], inimigos: ['mercurio'] },
  mercurio: { amigos: ['sol', 'venus'], inimigos: ['lua'] },
  jupiter: { amigos: ['sol', 'lua', 'marte'], inimigos: ['mercurio', 'venus'] },
  venus: { amigos: ['mercurio', 'saturno'], inimigos: ['sol', 'lua'] },
  saturno: {
    amigos: ['mercurio', 'venus'],
    inimigos: ['sol', 'lua', 'marte'],
  },
};

export function relacaoNatural(de: GrahaClassico, com: GrahaClassico): Natural {
  if (NATURAL[de].amigos.includes(com)) return 'amigo';
  if (NATURAL[de].inimigos.includes(com)) return 'inimigo';
  return 'neutro';
}

/**
 * Relação temporária (Tatkalika): quem está na 2ª, 3ª, 4ª, 10ª, 11ª ou 12ª
 * casa contada do graha é amigo temporário; nas demais, inimigo.
 */
export function relacaoTemporaria(
  signoDe: number,
  signoCom: number
): 'amigo' | 'inimigo' {
  const casa = ((signoCom - signoDe + 12) % 12) + 1;
  return [2, 3, 4, 10, 11, 12].includes(casa) ? 'amigo' : 'inimigo';
}

export type RelacaoComposta =
  'grande-amigo' | 'amigo' | 'neutro' | 'inimigo' | 'grande-inimigo';

export const NOME_DA_RELACAO: Record<RelacaoComposta, string> = {
  'grande-amigo': 'Grande amigo',
  amigo: 'Amigo',
  neutro: 'Neutro',
  inimigo: 'Inimigo',
  'grande-inimigo': 'Grande inimigo',
};

/**
 * Coluna "no signo" dos softwares de Jyotish: OWN no próprio signo e, nos
 * demais, a relação composta com o regente (GFR, FRN, NTL, ENM, GEN).
 */
export const SIGLA_NO_SIGNO: Record<RelacaoComposta | 'proprio', string> = {
  proprio: 'OWN',
  'grande-amigo': 'GFR',
  amigo: 'FRN',
  neutro: 'NTL',
  inimigo: 'ENM',
  'grande-inimigo': 'GEN',
};

/** Natural + temporária (Panchadha Maitri). */
export function relacaoComposta(
  natural: Natural,
  temporaria: 'amigo' | 'inimigo'
): RelacaoComposta {
  if (natural === 'amigo') {
    return temporaria === 'amigo' ? 'grande-amigo' : 'neutro';
  }
  if (natural === 'inimigo') {
    return temporaria === 'amigo' ? 'neutro' : 'grande-inimigo';
  }
  return temporaria === 'amigo' ? 'amigo' : 'inimigo';
}

export type Dignidade =
  'exaltado' | 'debilitado' | 'moolatrikona' | 'proprio' | RelacaoComposta;

export const NOME_DA_DIGNIDADE: Record<Dignidade, string> = {
  exaltado: 'Exaltado',
  debilitado: 'Debilitado',
  moolatrikona: 'Moolatrikona',
  proprio: 'Signo próprio',
  ...NOME_DA_RELACAO,
};

export interface DignidadeDoGraha {
  dignidade: Dignidade;
  /** Relação composta com o regente do signo; null no próprio signo. */
  relacaoComRegente: RelacaoComposta | null;
  regente: GrahaClassico;
}

/**
 * Dignidade pela precedência clássica: exaltação, queda, moolatrikona,
 * signo próprio e, nos demais casos, a relação composta com o regente.
 * `signos` traz o signo natal de cada graha clássico (para a relação
 * temporária).
 */
export function dignidadeDoGraha(
  graha: GrahaClassico,
  signo: number,
  grauNoSigno: number,
  signos: Readonly<Record<GrahaClassico, number>>
): DignidadeDoGraha {
  const regente = REGENTE_DO_SIGNO[signo] as GrahaClassico;
  const relacaoComRegente =
    regente === graha
      ? null
      : relacaoComposta(
          relacaoNatural(graha, regente),
          relacaoTemporaria(signos[graha], signos[regente])
        );
  const [signoMt, inicio, fim] = MOOLATRIKONA[graha];
  let dignidade: Dignidade;
  // Lua (Touro) e Mercúrio (Virgem) têm exaltação e moolatrikona no mesmo
  // signo: a exaltação vale só antes da faixa de moolatrikona (BPHS cap. 3:
  // Mercúrio exaltado até 15° de Virgem, moolatrikona de 15° a 20° e signo
  // próprio no resto; Lua exaltada até 3° de Touro).
  if (EXALTACAO[graha] === signo && (signoMt !== signo || grauNoSigno < inicio))
    dignidade = 'exaltado';
  else if ((EXALTACAO[graha] + 6) % 12 === signo) dignidade = 'debilitado';
  else if (signoMt === signo && grauNoSigno >= inicio && grauNoSigno < fim)
    dignidade = 'moolatrikona';
  else if (regente === graha) dignidade = 'proprio';
  else dignidade = relacaoComRegente ?? 'neutro';
  return { dignidade, relacaoComRegente, regente };
}
