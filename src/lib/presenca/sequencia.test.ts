import { describe, expect, it } from 'vitest';

import { calcularSequencia } from './sequencia';

const HOJE = '2026-12-20';
const ler = (...dias: number[]) =>
  calcularSequencia(
    dias.map((dia) => `2026-12-${String(dia).padStart(2, '0')}`),
    HOJE
  );

describe('sequência de dias com a Lyra (tarefa 259)', () => {
  it('conta os dias seguidos e o primeiro dia', () => {
    expect(ler(20)).toMatchObject({ dias: 1, pausaUsada: false });
    expect(ler(18, 19, 20)).toMatchObject({ dias: 3, pausaUsada: false });
    expect(ler().dias).toBe(0);
  });

  it('um dia perdido vira pausa: não quebra e não soma', () => {
    const sequencia = ler(17, 18, 20);
    expect(sequencia).toMatchObject({ dias: 3, pausaUsada: true });
    expect(sequencia.semana.at(-2)).toEqual({
      data: '2026-12-19',
      estado: 'pausa',
    });
  });

  it('dois dias perdidos seguidos recomeçam a conta', () => {
    expect(ler(15, 16, 17, 20)).toMatchObject({ dias: 1, pausaUsada: false });
  });

  it('só uma pausa a cada 7 dias', () => {
    // Pausas no dia 19 e no dia 13 (6 dias antes): a segunda não vale.
    expect(ler(12, 14, 15, 16, 17, 18, 20).dias).toBe(6);
    // No dia 12 (7 dias antes) já vale outra vez.
    expect(ler(11, 13, 14, 15, 16, 17, 18, 20).dias).toBe(8);
  });

  it('antes de abrir hoje, a sequência de ontem continua', () => {
    const sequencia = ler(18, 19);
    expect(sequencia.dias).toBe(2);
    expect(sequencia.semana.at(-1)!.estado).toBe('vazio');
  });

  it('atravessa a virada do mês e do ano', () => {
    expect(
      calcularSequencia(
        ['2026-12-30', '2026-12-31', '2027-01-01'],
        '2027-01-01'
      ).dias
    ).toBe(3);
  });
});
