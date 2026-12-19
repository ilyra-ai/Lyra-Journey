import {
  Body,
  e_tilt,
  Ecliptic,
  GeoMoonState,
  GeoVector,
  MakeTime,
  Rotation_EQJ_ECT,
  RotateState,
  SiderealTime,
} from 'astronomy-engine';

/**
 * Base astronômica do zodíaco sideral (Jyotish): ayanamsha Lahiri, longitudes
 * sidéreas dos grahas, nodo lunar verdadeiro e ascendente (Lagna). Calculado com o
 * astronomy-engine (VSOP87/ELP). Precisão comprovada nos testes: posições
 * tropicais a menos de 0,02° do JPL Horizons e Lahiri a menos de 0,01° do
 * Swiss Ephemeris (ver `tropical.test.ts` e `sideral.test.ts`).
 */

export const SIGNOS = [
  'Áries',
  'Touro',
  'Gêmeos',
  'Câncer',
  'Leão',
  'Virgem',
  'Libra',
  'Escorpião',
  'Sagitário',
  'Capricórnio',
  'Aquário',
  'Peixes',
] as const;

/** Nomes sânscritos dos signos (rashis), na mesma ordem. */
export const RASHIS = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrishchika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
] as const;

export const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

export type Graha =
  | 'sol'
  | 'lua'
  | 'marte'
  | 'mercurio'
  | 'jupiter'
  | 'venus'
  | 'saturno'
  | 'rahu'
  | 'ketu';

export const NOME_DO_GRAHA: Record<Graha, string> = {
  sol: 'Sol (Surya)',
  lua: 'Lua (Chandra)',
  marte: 'Marte (Mangala)',
  mercurio: 'Mercúrio (Budha)',
  jupiter: 'Júpiter (Guru)',
  venus: 'Vênus (Shukra)',
  saturno: 'Saturno (Shani)',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

/** Regente (senhor) de cada signo, de Áries a Peixes. */
export const REGENTE_DO_SIGNO: readonly Graha[] = [
  'marte',
  'venus',
  'mercurio',
  'lua',
  'sol',
  'mercurio',
  'venus',
  'marte',
  'jupiter',
  'saturno',
  'saturno',
  'jupiter',
];

const CORPO: Partial<Record<Graha, Body>> = {
  sol: Body.Sun,
  lua: Body.Moon,
  marte: Body.Mars,
  mercurio: Body.Mercury,
  jupiter: Body.Jupiter,
  venus: Body.Venus,
  saturno: Body.Saturn,
};

const EXTENSAO_DO_NAKSHATRA = 360 / 27;

/**
 * Círculo Polar (≈ 66,56°). Além dele, parte da eclíptica nunca nasce nem se
 * põe em certas horas e a fórmula do ascendente deixa de valer: o motor
 * declara o ascendente e as casas indisponíveis, nos dois zodíacos.
 */
export const LATITUDE_POLAR = 66.56;

export function latitudePolar(latitude: number) {
  return Math.abs(latitude) >= LATITUDE_POLAR;
}

export function normalizarGraus(valor: number) {
  return ((valor % 360) + 360) % 360;
}

/** Séculos julianos desde J2000 (tempo terrestre aproximado pelo UTC). */
function seculosDesdeJ2000(instante: Date) {
  return (instante.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86_400_000);
}

/**
 * Ayanamsha Lahiri (Chitrapaksha) média: 23°51'25,53" em J2000, o valor do
 * Lahiri do Swiss Ephemeris, com a precessão geral de 50,2879"/ano e o termo
 * quadrático de Lieske. Confere com o Swiss em décimos de segundo de arco
 * (ver `sideral.test.ts`).
 */
export function ayanamshaLahiri(instante: Date) {
  const t = seculosDesdeJ2000(instante);
  return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600;
}

/**
 * Ayanamsha aplicada às posições aparentes. As longitudes tropicais da
 * astronomy-engine são verdadeiras de data (com a nutação em longitude Δψ);
 * o zodíaco sideral do Swiss Ephemeris parte do equinócio médio. Somar Δψ à
 * ayanamsha média tira a nutação e deixa planetas, nodos e Lagna iguais aos
 * dos softwares de Jyotish em ~1" (tarefa 243, mapa conferido pelo titular).
 */
export function ayanamshaVerdadeira(instante: Date) {
  return ayanamshaLahiri(instante) + e_tilt(MakeTime(instante)).dpsi / 3600;
}

/** Longitude eclíptica tropical verdadeira (de data), geocêntrica. */
export function longitudeTropical(graha: Graha, instante: Date) {
  const corpo = CORPO[graha];
  if (!corpo) throw new Error(`Sem corpo astronômico para ${graha}.`);
  return Ecliptic(GeoVector(corpo, MakeTime(instante), true)).elon;
}

/**
 * Nodo ascendente verdadeiro (osculante) da Lua: Rahu verdadeiro, padrão do
 * app (pedido do usuário, tarefa 243). É a interseção do plano da órbita
 * instantânea da Lua (r × v) com a eclíptica verdadeira de data, o mesmo
 * conceito do "true node" do Swiss Ephemeris (diferença medida abaixo de
 * 0,01° em `sideral.test.ts`). O nodo médio difere dele em até ~1,7°.
 */
export function longitudeDoNodoVerdadeiro(instante: Date) {
  const tempo = MakeTime(instante);
  const estado = RotateState(Rotation_EQJ_ECT(tempo), GeoMoonState(tempo));
  const hx = estado.y * estado.vz - estado.z * estado.vy;
  const hy = estado.z * estado.vx - estado.x * estado.vz;
  return normalizarGraus((Math.atan2(hx, -hy) * 180) / Math.PI);
}

/** Longitude sideral (Lahiri) de um graha. Rahu e Ketu: nodo verdadeiro. */
export function longitudeSideral(graha: Graha, instante: Date) {
  const ayanamsha = ayanamshaVerdadeira(instante);
  if (graha === 'rahu') {
    return normalizarGraus(longitudeDoNodoVerdadeiro(instante) - ayanamsha);
  }
  if (graha === 'ketu') {
    return normalizarGraus(
      longitudeDoNodoVerdadeiro(instante) + 180 - ayanamsha
    );
  }
  return normalizarGraus(longitudeTropical(graha, instante) - ayanamsha);
}

/**
 * Velocidade sideral em graus por dia (diferença central de ±12 h).
 * Negativa = movimento retrógrado.
 */
export function velocidadeSideral(graha: Graha, instante: Date) {
  const antes = longitudeSideral(
    graha,
    new Date(instante.getTime() - 43_200_000)
  );
  const depois = longitudeSideral(
    graha,
    new Date(instante.getTime() + 43_200_000)
  );
  return normalizarGraus(depois - antes + 180) - 180;
}

/**
 * Ascendente tropical: ponto da eclíptica (de data) que nasce no horizonte
 * leste do local. RAMC = tempo sideral aparente de Greenwich + longitude.
 * Fórmula única do motor: o Lagna sideral, o ascendente ocidental, as
 * revoluções e a astrocartografia partem dela.
 */
export function ascendenteTropical(
  instante: Date,
  latitude: number,
  longitude: number
) {
  const tempo = MakeTime(instante);
  const ramc = normalizarGraus(SiderealTime(tempo) * 15 + longitude);
  const obliquidade = (e_tilt(tempo).tobl * Math.PI) / 180;
  const r = (ramc * Math.PI) / 180;
  const fi = (latitude * Math.PI) / 180;
  return normalizarGraus(
    (Math.atan2(
      Math.cos(r),
      -(
        Math.sin(r) * Math.cos(obliquidade) +
        Math.tan(fi) * Math.sin(obliquidade)
      )
    ) *
      180) /
      Math.PI
  );
}

/** Ascendente (Lagna) sideral Lahiri. */
export function ascendenteSideral(
  instante: Date,
  latitude: number,
  longitude: number
) {
  return normalizarGraus(
    ascendenteTropical(instante, latitude, longitude) -
      ayanamshaVerdadeira(instante)
  );
}

export interface Posicao {
  longitude: number;
  /** Índice do signo (0 = Áries). */
  signo: number;
  nomeDoSigno: string;
  rashi: string;
  grauNoSigno: number;
  /** Índice do nakshatra (0 = Ashwini). */
  nakshatra: number;
  nomeDoNakshatra: string;
  /** Pada (quarto) do nakshatra, de 1 a 4. */
  pada: number;
}

export function posicao(longitude: number): Posicao {
  const normalizada = normalizarGraus(longitude);
  const signo = Math.floor(normalizada / 30);
  const nakshatra = Math.floor(normalizada / EXTENSAO_DO_NAKSHATRA);
  const dentroDoNakshatra = normalizada - nakshatra * EXTENSAO_DO_NAKSHATRA;
  return {
    longitude: normalizada,
    signo,
    nomeDoSigno: SIGNOS[signo],
    rashi: RASHIS[signo],
    grauNoSigno: normalizada - signo * 30,
    nakshatra,
    nomeDoNakshatra: NAKSHATRAS[nakshatra],
    pada: Math.floor(dentroDoNakshatra / (EXTENSAO_DO_NAKSHATRA / 4)) + 1,
  };
}

/** "12°34'" a partir de graus decimais. */
export function grausEMinutos(graus: number) {
  const inteiros = Math.floor(graus);
  let minutos = Math.round((graus - inteiros) * 60);
  let g = inteiros;
  if (minutos === 60) {
    g += 1;
    minutos = 0;
  }
  return `${g}°${String(minutos).padStart(2, '0')}'`;
}

/** "12°34'56\"" a partir de graus decimais (segundos arredondados). */
export function grausMinutosSegundos(graus: number) {
  const total = Math.round(graus * 3600);
  const g = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${g}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}
