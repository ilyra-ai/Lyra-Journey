import { describe, expect, it } from 'vitest';

import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { LeituraTropical } from '@/lib/lyra/leitura-tropical';

import { paragrafosDoMapa, paragrafosDoOcidental } from './leitura-do-cartao';

const leitura = {
  avisoDaHora: null,
  tipos: [],
  vedico: {
    lagna: 'Ascendente em Leão.',
    lua: 'Lua em Touro.',
    sol: 'Sol em Gêmeos.',
    planetas: [],
    dasha: 'Período de Vênus.',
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
    indisponivel: ['Desenho Humano não é calculado.'],
  },
  percepcoes: [],
  vinculos: null,
} as unknown as LeituraDaLyra;

describe('textos do cartão dos mapas (tarefa 240)', () => {
  it('o védico mostra período, Lua, Sol, ascendente e dosha', () => {
    expect(paragrafosDoMapa(leitura, 'vedico')).toEqual([
      'Período de Vênus.',
      'Lua em Touro.',
      'Sol em Gêmeos.',
      'Ascendente em Leão.',
      'Vata predomina.',
    ]);
  });

  it('sem período, começa pela Lua e não repete o texto', () => {
    const semDasha = {
      ...leitura,
      vedico: { ...leitura.vedico, dasha: null },
    } as LeituraDaLyra;
    const paragrafos = paragrafosDoMapa(semDasha, 'vedico');
    expect(paragrafos[0]).toBe('Lua em Touro.');
    expect(paragrafos.filter((p) => p === 'Lua em Touro.')).toHaveLength(1);
  });

  it('o Samādhi traz a síntese e os três planos; o Quântico, o que falta', () => {
    expect(paragrafosDoMapa(leitura, 'samadhi')).toEqual([
      'Síntese.',
      'Plano terrestre.',
      'Plano sutil.',
      'Plano celestial.',
    ]);
    expect(paragrafosDoMapa(leitura, 'quantum')).toEqual([
      'Score de Ação.',
      'Desenho Humano não é calculado.',
    ]);
  });

  it('o ocidental traz resumo, ascendente e até três planetas além do Sol', () => {
    const tropical = {
      resumo: 'Resumo.',
      ascendente: null,
      planetas: ['sol', 'lua', 'mercurio', 'venus', 'marte'].map((planeta) => ({
        planeta,
        nome: planeta,
        casa: null,
        texto: planeta,
      })),
      aspectos: [],
      limites: [],
    } as unknown as LeituraTropical;
    expect(paragrafosDoOcidental(tropical)).toEqual([
      'Resumo.',
      'lua',
      'mercurio',
      'venus',
    ]);
  });
});
