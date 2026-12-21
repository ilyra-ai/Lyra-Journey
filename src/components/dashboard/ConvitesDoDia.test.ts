import { describe, expect, it } from 'vitest';

import { fraseDoDia } from './ConvitesDoDia';

describe('fraseDoDia (tarefa 345)', () => {
  it('é a mesma o dia inteiro e muda ao longo dos dias', () => {
    expect(fraseDoDia('vinculos', '2026-12-21')).toBe(
      fraseDoDia('vinculos', '2026-12-21')
    );
    const semana = ['21', '22', '23', '24', '25', '26', '27'].map((dia) =>
      fraseDoDia('futuro', `2026-12-${dia}`)
    );
    expect(new Set(semana).size).toBeGreaterThan(1);
  });
});
