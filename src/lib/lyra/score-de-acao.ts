/**
 * Score de Ação do Mapa Quântico (§3.4 e §9.2):
 * SA = clamp(0, 100, 100 × (HD×0,5 + LA×0,5) × (0,4×corpo + 0,3×pressão + 0,3×tempo)),
 * com corpo = min(1, energia/8), pressão = 1 − min(1, pressão/10) e
 * tempo = min(1, minutos/30). HD e LA são aderências de 0 a 1 da ação aos
 * temas do Desenho Humano e ao módulo simbólico escolhido.
 */

export interface MomentoDeclarado {
  /** Energia física e mental, de 0 a 10. */
  energia: number;
  /** Pressão externa, de 0 a 10. */
  pressao: number;
  minutos: number;
}

const limitar = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Os três moduladores da fórmula, de 0 a 1. */
export function moduladoresDoMomento(momento: MomentoDeclarado) {
  return {
    corpo: Math.min(1, limitar(momento.energia, 0, 10) / 8),
    pressao: 1 - Math.min(1, limitar(momento.pressao, 0, 10) / 10),
    tempo: Math.min(1, Math.max(0, momento.minutos) / 30),
  };
}

export function scoreDeAcao(
  entrada: MomentoDeclarado & { aderenciaHd: number; aderenciaLyra: number }
): number {
  const { corpo, pressao, tempo } = moduladoresDoMomento(entrada);
  const fusao =
    limitar(entrada.aderenciaHd, 0, 1) * 0.5 +
    limitar(entrada.aderenciaLyra, 0, 1) * 0.5;
  const moduladores = 0.4 * corpo + 0.3 * pressao + 0.3 * tempo;
  return Math.round(limitar(100 * fusao * moduladores, 0, 100));
}

/**
 * O maior Score possível no momento: o de uma ação totalmente alinhada. É o
 * que dá para afirmar sem escolher a ação e sem o Desenho Humano, que a Lyra
 * ainda não calcula.
 */
export function tetoDoMomento(momento: MomentoDeclarado): number {
  return scoreDeAcao({ ...momento, aderenciaHd: 1, aderenciaLyra: 1 });
}

/** Ação só é executada com SA de 60 ou mais (regra prática do §3.4). */
export const SA_MINIMO = 60;
