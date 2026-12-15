import { describe, expect, it } from 'vitest';

import { agruparConversas, rotuloDaData } from './grupos-de-conversas';

// Segunda, 14/12/2026, 15h no horário local.
const agora = new Date(2026, 11, 14, 15, 0, 0);
const em = (ano: number, mes: number, dia: number, hora = 12) =>
  new Date(ano, mes, dia, hora).toISOString();

describe('grupos da lateral de conversas (tarefa 237)', () => {
  it('rotula pelo dia local', () => {
    expect(rotuloDaData(em(2026, 11, 14, 0), agora)).toBe('Hoje');
    expect(rotuloDaData(em(2026, 11, 13, 23), agora)).toBe('Ontem');
    expect(rotuloDaData(em(2026, 11, 8), agora)).toBe('Esta semana');
    expect(rotuloDaData(em(2026, 11, 7), agora)).toBe('Este mês');
    expect(rotuloDaData(em(2026, 10, 30), agora)).toBe('Mais antigas');
    expect(rotuloDaData('data inválida', agora)).toBe('Mais antigas');
  });

  it('agrupa mantendo a ordem da API', () => {
    const conversas = [
      { id: 'a', titulo: 'A', atualizadaEm: em(2026, 11, 14) },
      { id: 'b', titulo: 'B', atualizadaEm: em(2026, 11, 14, 9) },
      { id: 'c', titulo: 'C', atualizadaEm: em(2026, 11, 10) },
      { id: 'd', titulo: 'D', atualizadaEm: em(2025, 5, 1) },
    ];
    expect(
      agruparConversas(conversas, agora).map((grupo) => [
        grupo.rotulo,
        grupo.conversas.map((conversa) => conversa.id),
      ])
    ).toEqual([
      ['Hoje', ['a', 'b']],
      ['Esta semana', ['c']],
      ['Mais antigas', ['d']],
    ]);
    expect(agruparConversas([], agora)).toEqual([]);
  });
});
