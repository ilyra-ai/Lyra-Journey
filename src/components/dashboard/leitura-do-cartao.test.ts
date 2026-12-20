import { describe, expect, it } from 'vitest';

import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { LeituraTropical } from '@/lib/lyra/leitura-tropical';

import { resumoDoMapa, resumoDoOcidental } from './leitura-do-cartao';

const leitura = {
  avisoDaHora: null,
  tipos: [],
  vedico: {
    lagna: 'Ascendente em Leão. O regente está na casa 4.',
    lua: 'Lua em Touro. Rohini tem como símbolo a carroça.',
    sol: 'Sol em Gêmeos.',
    planetas: [],
    dasha: 'Período de Vênus. Dentro dele, o subperíodo do Sol.',
    dosha: { predominante: 'vata', texto: 'Vata predomina.' },
  },
  samadhi: {
    terrestre: 'Plano terrestre.',
    sutil: 'Plano sutil.',
    celestial: 'Plano celestial.',
    sintese: 'Síntese.',
    indisponivel: [],
  },
  quantum: {
    texto: 'Score de Ação.',
  },
  percepcoes: [],
  vinculos: null,
} as unknown as LeituraDaLyra;

describe('resumo do cartão dos mapas (tarefa 252)', () => {
  it('o védico fica em três frases: período, Lua e ascendente', () => {
    expect(resumoDoMapa(leitura, 'vedico')).toEqual([
      'Período de Vênus.',
      'Lua em Touro.',
      'Ascendente em Leão.',
    ]);
  });

  it('sem período, começa pela Lua', () => {
    const semDasha = {
      ...leitura,
      vedico: { ...leitura.vedico, dasha: null },
    } as LeituraDaLyra;
    expect(resumoDoMapa(semDasha, 'vedico')).toEqual([
      'Lua em Touro.',
      'Ascendente em Leão.',
    ]);
  });

  it('o Samādhi traz só a síntese; o Quântico, só a leitura', () => {
    expect(resumoDoMapa(leitura, 'samadhi')).toEqual(['Síntese.']);
    expect(resumoDoMapa(leitura, 'quantum')).toEqual(['Score de Ação.']);
  });

  it('o ocidental traz Sol, ascendente e Lua, sem os outros planetas', () => {
    const tropical = {
      resumo: 'Sol em Leão. Na casa 2, valores.',
      ascendente: 'Ascendente em Câncer.',
      planetas: ['sol', 'lua', 'mercurio'].map((planeta) => ({
        planeta,
        nome: planeta,
        casa: null,
        texto: `${planeta} em Touro. Na casa 4, raízes.`,
      })),
      aspectos: [],
      limites: [],
    } as unknown as LeituraTropical;
    expect(resumoDoOcidental(tropical)).toEqual([
      'Sol em Leão.',
      'Ascendente em Câncer.',
      'lua em Touro.',
    ]);
    expect(
      resumoDoOcidental({ ...tropical, ascendente: null, planetas: [] })
    ).toEqual(['Sol em Leão.']);
  });
});
