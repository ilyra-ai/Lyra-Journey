import { describe, expect, it } from 'vitest';

import { porQueDoisSignos } from './signos-ocidentais';

describe('explicação dos dois signos (tarefa 384)', () => {
  it('só explica quando os signos diferem', () => {
    expect(porQueDoisSignos('Virgem', 'Virgem')).toBeNull();
    const texto = porQueDoisSignos('Libra', 'Virgem');
    expect(texto).toContain('Libra no ocidental');
    expect(texto).toContain('Virgem no védico');
    expect(texto).toContain('precessão');
  });
});
