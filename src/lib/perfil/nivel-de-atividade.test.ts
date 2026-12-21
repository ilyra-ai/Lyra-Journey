import { describe, expect, it } from 'vitest';

import { nivelPelosDias } from './nivel-de-atividade';

describe('nível de atividade pelo uso (tarefa 348)', () => {
  it('sobe de 1 a 5 conforme os dias com a Lyra em 30', () => {
    expect([0, 3, 4, 8, 9, 14, 15, 21, 22, 30].map(nivelPelosDias)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
  });
});
