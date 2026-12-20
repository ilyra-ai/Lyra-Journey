import { describe, expect, it } from 'vitest';

import {
  acomodarPlanetas,
  casaDaLongitude,
  CENTRO,
  DISTANCIA_POR_FAIXA,
  fatia,
  grauEMinuto,
  ponto,
} from './roda-ocidental';
import { calcularMapaTropicalPorLocal } from './tropical';

const mapa = calcularMapaTropicalPorLocal(
  {
    data: '1990-12-01',
    hora: '10:30',
    local: {
      nome: 'São Paulo',
      latitude: -23.5505,
      longitude: -46.6333,
      fuso: 'America/Sao_Paulo',
    },
  },
  new Date('2026-11-09T12:00:00Z')
);

/** Longitude de volta a partir do ponto desenhado. */
function longitudeDoPonto({ x, y }: { x: number; y: number }, asc: number) {
  const angulo = (Math.atan2(CENTRO - y, x - CENTRO) * 180) / Math.PI;
  return (angulo - 180 + asc + 720) % 360;
}

describe('roda do mapa ocidental', () => {
  it('põe o Ascendente à esquerda e segue no sentido anti-horário', () => {
    const asc = ponto(100, 200, 100);
    expect(asc.x).toBeCloseTo(CENTRO - 200, 6);
    expect(asc.y).toBeCloseTo(CENTRO, 6);
    // Três casas depois do Ascendente fica o fundo do céu, embaixo.
    const fundo = ponto(190, 200, 100);
    expect(fundo.x).toBeCloseTo(CENTRO, 6);
    expect(fundo.y).toBeCloseTo(CENTRO + 200, 6);
  });

  it('desenha cada planeta na longitude exata do motor', () => {
    const asc = mapa.ascendente!.longitude;
    for (const { posicao } of mapa.planetas)
      expect(
        longitudeDoPonto(ponto(posicao.longitude, 374, asc), asc)
      ).toBeCloseTo(posicao.longitude, 6);
  });

  it('a casa do desenho é a mesma da cúspide do motor', () => {
    const asc = mapa.ascendente!.longitude;
    for (const { numero, cuspide } of mapa.casas!)
      expect(casaDaLongitude(cuspide.longitude + 0.001, asc)).toBe(numero);
  });

  /** Menor distância entre vizinhos de cada faixa. */
  function folgas(lugares: ReturnType<typeof acomodarPlanetas>) {
    return (['fora', 'dentro'] as const).map((faixa) => {
      const graus = lugares
        .filter((p) => p.faixa === faixa)
        .map((p) => p.posicaoNoDesenho)
        .sort((a, b) => a - b);
      return Math.min(
        360,
        ...graus.map(
          (g, i) => (graus[(i + 1) % graus.length] - g + 360) % 360 || 360
        )
      );
    });
  }
  function semSobrepor(lugares: ReturnType<typeof acomodarPlanetas>) {
    const [fora, dentro] = folgas(lugares);
    expect(fora).toBeGreaterThanOrEqual(DISTANCIA_POR_FAIXA.fora - 0.01);
    expect(dentro).toBeGreaterThanOrEqual(DISTANCIA_POR_FAIXA.dentro - 0.01);
  }

  it('seis planetas em 43 graus: ninguém se sobrepõe nem muda de casa', () => {
    const asc = mapa.ascendente!.longitude;
    const lugares = acomodarPlanetas(
      mapa.planetas.map((p) => ({ longitude: p.posicao.longitude })),
      asc
    );
    expect(lugares).toHaveLength(10);
    semSobrepor(lugares);
    for (const p of lugares)
      expect(casaDaLongitude(p.posicaoNoDesenho, asc)).toBe(
        casaDaLongitude(p.longitude, asc)
      );
  });

  it('não mexe em planetas que já têm espaço', () => {
    const lugares = acomodarPlanetas([{ longitude: 10 }, { longitude: 200 }]);
    expect(lugares.map((p) => p.posicaoNoDesenho)).toEqual([10, 200]);
    expect(lugares.every((p) => p.faixa === 'fora')).toBe(true);
  });

  it('em muitos céus, as ilustrações nunca se sobrepõem', () => {
    // Sequência fixa, para o teste dar sempre o mesmo resultado.
    let semente = 7;
    const sortear = () =>
      (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let ceu = 0; ceu < 400; ceu++) {
      const aperto = 40 + sortear() * 320;
      semSobrepor(
        acomodarPlanetas(
          Array.from({ length: 10 }, () => ({
            longitude: (sortear() * aperto + ceu) % 360,
          })),
          sortear() * 360
        )
      );
    }
  });

  it('os dez planetas cabem mesmo todos no mesmo grau', () => {
    semSobrepor(
      acomodarPlanetas(
        Array.from({ length: 10 }, () => ({ longitude: 0 })),
        100
      )
    );
  });

  it('fecha a fatia do signo e escreve o grau sem arredondar para cima', () => {
    expect(fatia(0, 30, 480, 374)).toMatch(/^M20\.00 500\.00 A480 480 .* Z$/);
    expect(grauEMinuto(29.9999)).toBe('29°59′');
    expect(grauEMinuto(9.05)).toBe('9°03′');
  });
});
