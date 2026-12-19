import { describe, expect, it } from 'vitest';

import { PERGUNTAS_DE_PARENTESCO } from '@/lib/site-page-config/perguntas-de-parentesco';

import { sugestoesDoDia } from './sugestoes-do-dia';

describe('Perguntas prontas do dia', () => {
  it('mostra quatro por dia e passa por todas antes de repetir', () => {
    const dias = PERGUNTAS_DE_PARENTESCO.length / 4;
    const vistas = Array.from({ length: dias }, (_, i) =>
      sugestoesDoDia(PERGUNTAS_DE_PARENTESCO, new Date(2026, 11, 19 + i, 23))
    );
    expect(vistas.every((lista) => lista.length === 4)).toBe(true);
    expect(new Set(vistas.flat())).toEqual(new Set(PERGUNTAS_DE_PARENTESCO));
    expect(
      sugestoesDoDia(PERGUNTAS_DE_PARENTESCO, new Date(2026, 11, 19, 0))
    ).toEqual(vistas[0]);
  });

  it('mostra inteira a lista curta do administrador e ignora itens vazios', () => {
    expect(sugestoesDoDia(['a', ' ', 'b'], new Date())).toEqual(['a', 'b']);
  });
});
