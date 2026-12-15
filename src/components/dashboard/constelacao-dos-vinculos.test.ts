import { describe, expect, it } from 'vitest';

import type {
  IdDoVinculo,
  LeituraDoVinculo,
} from '@/lib/lyra/vinculos-familiares';

import {
  AREA,
  CENTRO,
  FAMILIAS,
  pontosDaConstelacao,
  vinculoInicial,
  vinculosDaFamilia,
} from './constelacao-dos-vinculos';

const vinculo = (id: IdDoVinculo, tom: LeituraDoVinculo['tom']) =>
  ({ id, nome: id, tom }) as LeituraDoVinculo;

describe('constelação dos vínculos (tarefa 240)', () => {
  it('as duas famílias cobrem os 12 vínculos do motor, sem repetir', () => {
    const todos = [...FAMILIAS.origem, ...FAMILIAS.sua];
    expect(todos).toHaveLength(12);
    expect(new Set(todos).size).toBe(12);
  });

  it('os parentes ficam dentro da área, ao redor de "Você"', () => {
    for (const total of [5, 7]) {
      const pontos = pontosDaConstelacao(total);
      expect(pontos).toHaveLength(total);
      for (const ponto of pontos) {
        expect(ponto.x).toBeGreaterThan(0);
        expect(ponto.x).toBeLessThan(AREA.largura);
        expect(ponto.y).toBeGreaterThan(0);
        expect(ponto.y).toBeLessThan(AREA.altura);
        expect(
          Math.hypot(ponto.x - CENTRO.x, ponto.y - CENTRO.y)
        ).toBeGreaterThan(80);
      }
      // Só o nó do topo leva o nome ao lado.
      expect(pontos.filter((ponto) => ponto.rotuloAoLado)).toHaveLength(1);
      expect(pontos[0].rotuloAoLado).toBe(true);
    }
  });

  it('mostra só os parentes que o mapa trouxe, na ordem da família', () => {
    const lidos = [vinculo('pai', 'apoio'), vinculo('mae', 'equilibrio')];
    expect(vinculosDaFamilia(lidos, 'origem').map((v) => v.id)).toEqual([
      'mae',
      'pai',
    ]);
    expect(vinculosDaFamilia(lidos, 'sua')).toEqual([]);
  });

  it('começa pelo vínculo que pede atenção', () => {
    expect(
      vinculoInicial([vinculo('mae', 'apoio'), vinculo('pai', 'atrito')])?.id
    ).toBe('pai');
    expect(vinculoInicial([vinculo('mae', 'apoio')])?.id).toBe('mae');
    expect(vinculoInicial([])).toBeNull();
  });
});
