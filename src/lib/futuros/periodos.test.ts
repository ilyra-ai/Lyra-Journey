import { describe, expect, it } from 'vitest';

import { periodoDoFuturo } from './periodos';

// 21/12/2026 às 10h em Brasília.
const DEZEMBRO = new Date('2026-12-21T13:00:00Z');

describe('períodos do calendário do Meu Futuro (tarefa 326)', () => {
  it('dá a chave, o rótulo e quando o próximo período libera', () => {
    expect(periodoDoFuturo('1m', DEZEMBRO)).toEqual({
      horizonte: '1m',
      chave: '2026-12',
      rotulo: 'dezembro de 2026',
      inicio: new Date('2026-12-01T03:00:00Z'),
      fim: new Date('2027-01-01T03:00:00Z'),
    });
    expect(periodoDoFuturo('3m', DEZEMBRO)).toMatchObject({
      chave: '2026-T4',
      rotulo: '4º trimestre de 2026',
      fim: new Date('2027-01-01T03:00:00Z'),
    });
    expect(periodoDoFuturo('6m', DEZEMBRO)).toMatchObject({
      chave: '2026-S2',
      rotulo: '2º semestre de 2026',
      inicio: new Date('2026-07-01T03:00:00Z'),
    });
    expect(periodoDoFuturo('1a', DEZEMBRO)).toMatchObject({
      chave: '2026',
      rotulo: '2026',
    });
    expect(periodoDoFuturo('3a', DEZEMBRO)).toMatchObject({
      chave: '2025-2027',
      rotulo: '2025 a 2027',
      inicio: new Date('2025-01-01T03:00:00Z'),
      fim: new Date('2028-01-01T03:00:00Z'),
    });
  });

  it('vira à meia-noite de Brasília, não à meia-noite UTC', () => {
    // 01/01/2027 01h UTC ainda é 31/12/2026 em Brasília.
    expect(periodoDoFuturo('1m', new Date('2027-01-01T01:00:00Z')).chave).toBe(
      '2026-12'
    );
    expect(periodoDoFuturo('1m', new Date('2027-01-01T03:00:00Z')).chave).toBe(
      '2027-01'
    );
    expect(periodoDoFuturo('3m', new Date('2027-04-15T12:00:00Z')).chave).toBe(
      '2027-T2'
    );
    expect(periodoDoFuturo('3a', new Date('2028-02-01T12:00:00Z')).chave).toBe(
      '2028-2030'
    );
  });
});
