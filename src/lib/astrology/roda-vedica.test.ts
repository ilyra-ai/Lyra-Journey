import { describe, expect, it } from 'vitest';

import { CENTRO, ponto } from './roda-ocidental';
import { acomodarNosSignos, esquerdaDaRoda } from './roda-vedica';

describe('Roda védica do cartão (tarefa 307)', () => {
  it('o meio do signo do ascendente fica no alto e o seguinte, à esquerda', () => {
    for (let signo = 0; signo < 12; signo++) {
      const esquerda = esquerdaDaRoda(signo);
      const alto = ponto(signo * 30 + 15, 100, esquerda);
      expect(alto.x).toBeCloseTo(CENTRO);
      expect(alto.y).toBeCloseTo(CENTRO - 100);
      expect(ponto(signo * 30 + 45, 100, esquerda).x).toBeLessThan(CENTRO);
    }
  });

  it('separa vizinhos sem mudar a ordem nem o signo', () => {
    const longitudes = [
      210.2, 210.4, 218.8, 219.1, 238.9, 239.9, 240.1, 0, 359.9,
    ];
    const saida = acomodarNosSignos(
      longitudes.map((longitude) => ({ longitude }))
    );
    expect(saida).toHaveLength(longitudes.length);
    for (const astro of saida) {
      expect(Math.floor(astro.posicaoNoDesenho / 30)).toBe(
        Math.floor(astro.longitude / 30)
      );
    }
    const doSigno = saida.filter((a) => Math.floor(a.longitude / 30) === 7);
    for (let i = 1; i < doSigno.length; i++) {
      expect(doSigno[i].longitude).toBeGreaterThan(doSigno[i - 1].longitude);
      expect(
        doSigno[i].posicaoNoDesenho - doSigno[i - 1].posicaoNoDesenho
      ).toBeGreaterThanOrEqual(4.39);
    }
  });

  it('quem tem espaço fica no grau exato', () => {
    expect(acomodarNosSignos([{ longitude: 75 }])).toEqual([
      { longitude: 75, posicaoNoDesenho: 75, baixo: false },
    ]);
  });
});
