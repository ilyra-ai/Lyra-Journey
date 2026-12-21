import { describe, expect, it } from 'vitest';

import { iluminacao } from './LinhaTemporal';

describe('iluminacao (tarefa 334)', () => {
  it('vai de quase nada na nova a quase tudo na cheia', () => {
    expect(iluminacao(0)).toBeLessThan(2);
    expect(iluminacao(14)).toBeGreaterThan(98);
    expect(iluminacao(29)).toBeLessThan(2);
  });

  it('distingue os dias perto da cheia, que no desenho parecem iguais', () => {
    const semana = [11, 12, 13, 14, 15, 16, 17].map(iluminacao);
    expect(new Set(semana.slice(0, 4)).size).toBe(4);
    expect(semana[0]).toBeLessThan(semana[1]);
    expect(semana[6]).toBeLessThan(semana[5]);
  });
});
