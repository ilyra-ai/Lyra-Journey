import { describe, expect, it } from 'vitest';

import { AREA_DA_CASA, CASA_EM_PALAVRAS_SIMPLES } from './mapa-ocidental';

describe('casas do mapa ocidental para leigos (tarefa 305)', () => {
  it('explica as 12 casas com textos próprios', () => {
    expect(CASA_EM_PALAVRAS_SIMPLES).toHaveLength(AREA_DA_CASA.length);
    for (const campo of ['emoji', 'oQueE', 'noDiaADia', 'pergunta'] as const)
      expect(
        new Set(CASA_EM_PALAVRAS_SIMPLES.map((casa) => casa[campo])).size
      ).toBe(12);
  });

  it('não usa termos técnicos e mantém frases curtas', () => {
    for (const { oQueE, noDiaADia, pergunta } of CASA_EM_PALAVRAS_SIMPLES) {
      expect(`${oQueE} ${noDiaADia} ${pergunta}`).not.toMatch(
        /cúspide|ascendente|regente|aspecto|tropical|grau|elaboração|reciprocidade/i
      );
      for (const texto of [oQueE, noDiaADia, pergunta])
        expect(texto.split(' ').length).toBeLessThanOrEqual(16);
    }
  });
});
