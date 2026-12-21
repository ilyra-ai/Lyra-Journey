import { describe, expect, it } from 'vitest';

import { solOcidental } from './serializacao';
import type { MapaNatal } from './mapa-natal';

/** Só o instante importa para o Sol tropical; dados fictícios. */
const mapaEm = (iso: string) =>
  ({ nascimentoUtc: new Date(iso) }) as unknown as MapaNatal;

describe('signo solar ocidental (tarefa 381)', () => {
  it('usa o zodíaco tropical, à frente do sideral', () => {
    // 1º de agosto: Sol tropical em Leão (sideral ainda em Câncer).
    expect(solOcidental(mapaEm('2000-08-01T12:00:00Z')).signo).toBe('Leão');
    // 1º de outubro: Libra no tropical (Virgem no sideral).
    expect(solOcidental(mapaEm('1995-10-01T12:00:00Z')).signo).toBe('Libra');
  });

  it('devolve índice e grau dentro do signo', () => {
    const sol = solOcidental(mapaEm('2000-03-25T12:00:00Z'));
    expect(sol.indiceDoSigno).toBe(0);
    expect(sol.grau).toMatch(/^\d+°\d+'$/);
  });
});
