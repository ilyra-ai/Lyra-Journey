import { describe, expect, it } from 'vitest';

import { buscarCidades } from '@/lib/geo/cidades';

import { dadosDoParenteSchema, normalizarDados } from './dados-do-parente';

describe('dados do parente', () => {
  it('aceita todos os campos vazios e normaliza o nome', () => {
    const dados = dadosDoParenteSchema.parse({
      nome: '  Maria   da  Silva ',
      data: null,
      hora: null,
      cidadeId: null,
    });
    expect(normalizarDados(dados, '2026-12-19').nome).toBe('Maria da Silva');
    expect(
      normalizarDados({ ...dados, nome: '   ' }, '2026-12-19').nome
    ).toBeNull();
  });

  it('recusa data futura, anterior a 1900, hora e cidade inválidas', () => {
    const base = { nome: null, data: null, hora: null, cidadeId: null };
    expect(() =>
      normalizarDados({ ...base, data: '2027-01-01' }, '2026-12-19')
    ).toThrow(RangeError);
    expect(() =>
      normalizarDados({ ...base, data: '1899-12-31' }, '2026-12-19')
    ).toThrow(RangeError);
    expect(() => normalizarDados({ ...base, cidadeId: 999999999 })).toThrow(
      'Cidade não encontrada'
    );
    expect(
      dadosDoParenteSchema.safeParse({ ...base, hora: '25:00' }).success
    ).toBe(false);
    expect(
      dadosDoParenteSchema.safeParse({ ...base, extra: 'x' }).success
    ).toBe(false);
    const [cidade] = buscarCidades('campinas, sp');
    expect(
      normalizarDados({ ...base, cidadeId: cidade.id }, '2026-12-19').cidadeId
    ).toBe(cidade.id);
  });
});
