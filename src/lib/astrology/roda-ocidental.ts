/**
 * Geometria da roda do mapa ocidental (tarefa 242), sem tela e sem cálculo
 * astronômico: transforma as longitudes do motor em pontos do desenho.
 *
 * A roda é um quadrado de 1000 × 1000 com o centro em (500, 500). O
 * Ascendente fica à esquerda e os signos seguem no sentido anti-horário, como
 * na tradição ocidental. Sem Ascendente, 0° de Áries fica à esquerda.
 */

export const LADO_DA_RODA = 1000;
export const CENTRO = LADO_DA_RODA / 2;

export const RAIOS = {
  fora: 480,
  signo: 427,
  zodiaco: 374,
  /** Duas faixas: a segunda recebe quem ficaria em cima do vizinho. */
  planetaDeFora: 326,
  planetaDeDentro: 244,
  casa: 178,
  aspecto: 146,
} as const;

/** Distância mínima entre vizinhos da mesma faixa, em graus. */
export const DISTANCIA_POR_FAIXA = { fora: 15.5, dentro: 20.5 } as const;
export type Faixa = keyof typeof DISTANCIA_POR_FAIXA;

/** Folga entre o centro da ilustração e a linha da casa, em graus. */
const FOLGA_DA_CASA = 4;

const normalizar = (graus: number) => ((graus % 360) + 360) % 360;

export function ponto(longitude: number, raio: number, ascendente = 0) {
  const angulo = ((180 + longitude - ascendente) * Math.PI) / 180;
  return {
    x: CENTRO + Math.cos(angulo) * raio,
    y: CENTRO - Math.sin(angulo) * raio,
  };
}

const n = (valor: number) => valor.toFixed(2);

/** Fatia de anel entre duas longitudes, para o atributo `d` de um path. */
export function fatia(
  inicio: number,
  extensao: number,
  raioDeFora: number,
  raioDeDentro: number,
  ascendente = 0
) {
  const a = ponto(inicio, raioDeFora, ascendente);
  const b = ponto(inicio + extensao, raioDeFora, ascendente);
  const c = ponto(inicio + extensao, raioDeDentro, ascendente);
  const d = ponto(inicio, raioDeDentro, ascendente);
  const longo = extensao > 180 ? 1 : 0;
  return [
    `M${n(a.x)} ${n(a.y)}`,
    `A${raioDeFora} ${raioDeFora} 0 ${longo} 0 ${n(b.x)} ${n(b.y)}`,
    `L${n(c.x)} ${n(c.y)}`,
    `A${raioDeDentro} ${raioDeDentro} 0 ${longo} 1 ${n(d.x)} ${n(d.y)}`,
    'Z',
  ].join(' ');
}

/** Afasta os vizinhos de uma faixa, sem tirar ninguém da própria casa. */
function acomodar(
  lugares: number[],
  distancia: number,
  limites: Array<[number, number]> | null
) {
  const total = lugares.length;
  for (let rodada = 0; rodada < 600; rodada++) {
    let mexeu = false;
    for (let i = 0; i < total && total > 1; i++) {
      const proximo = (i + 1) % total;
      const volta = proximo === 0 ? 360 : 0;
      const falta = distancia - (lugares[proximo] + volta - lugares[i]);
      if (falta > 0.001) {
        lugares[i] -= falta / 2;
        lugares[proximo] += falta / 2;
        mexeu = true;
      }
    }
    limites?.forEach(([menor, maior], i) => {
      const preso = Math.min(maior, Math.max(menor, lugares[i]));
      if (Math.abs(preso - lugares[i]) > 0.001) mexeu = true;
      lugares[i] = preso;
    });
    if (!mexeu) return true;
  }
  return false;
}

/**
 * Onde cada ilustração aparece. Quem ficaria em cima do vizinho vai para a
 * faixa de dentro e, se ainda faltar espaço, se afasta o mínimo, sem trocar
 * de ordem nem passar para outra casa. Só quando a casa não comporta todos
 * (cinco ou mais planetas nela) a separação fala mais alto; o grau exato
 * continua marcado no anel dos signos.
 */
export function acomodarPlanetas<T extends { longitude: number }>(
  planetas: readonly T[],
  ascendente: number | null = null
): Array<T & { posicaoNoDesenho: number; faixa: Faixa }> {
  const ordenados = [...planetas].sort(
    (a, b) => normalizar(a.longitude) - normalizar(b.longitude)
  );
  const faixas: Record<Faixa, T[]> = { fora: [], dentro: [] };
  for (const planeta of ordenados) {
    const anterior = faixas.fora.at(-1);
    const primeiro = faixas.fora[0];
    const cabe =
      !anterior ||
      (normalizar(planeta.longitude - anterior.longitude) >=
        DISTANCIA_POR_FAIXA.fora &&
        normalizar(primeiro.longitude - planeta.longitude) >=
          DISTANCIA_POR_FAIXA.fora);
    const folgaDentro = faixas.dentro.length
      ? normalizar(planeta.longitude - faixas.dentro.at(-1)!.longitude)
      : 360;
    const folgaFora = anterior
      ? normalizar(planeta.longitude - anterior.longitude)
      : 360;
    faixas[cabe || folgaFora > folgaDentro ? 'fora' : 'dentro'].push(planeta);
  }
  const acomodados = (Object.keys(faixas) as Faixa[]).flatMap((faixa) => {
    const grupo = faixas[faixa];
    const exatos = grupo.map((planeta) => normalizar(planeta.longitude));
    const limites =
      ascendente === null
        ? null
        : exatos.map((longitude): [number, number] => {
            const inicio =
              longitude - (normalizar(longitude - ascendente) % 30);
            return [inicio + FOLGA_DA_CASA, inicio + 30 - FOLGA_DA_CASA];
          });
    let lugares = [...exatos];
    if (!acomodar(lugares, DISTANCIA_POR_FAIXA[faixa], limites)) {
      lugares = [...exatos];
      acomodar(lugares, DISTANCIA_POR_FAIXA[faixa], null);
    }
    return grupo.map((planeta, i) => ({
      ...planeta,
      faixa,
      posicaoNoDesenho: normalizar(lugares[i]),
    }));
  });
  // Na ordem do céu, para as setas do teclado não pularem entre as faixas.
  return acomodados.sort(
    (a, b) => normalizar(a.longitude) - normalizar(b.longitude)
  );
}

/** Casa (1 a 12) no sistema de casas iguais do motor. */
export function casaDaLongitude(longitude: number, ascendente: number) {
  return Math.floor(normalizar(longitude - ascendente) / 30) + 1;
}

/** "9°03′", sem arredondar para cima: 29°59′59″ continua no mesmo signo. */
export function grauEMinuto(grau: number) {
  const minutos = Math.floor(grau * 60 + 1e-9);
  return `${Math.floor(minutos / 60)}°${String(minutos % 60).padStart(2, '0')}′`;
}
