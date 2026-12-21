import { describe, expect, it } from 'vitest';

import { NOMES_DOS_VINCULOS } from '@/lib/lyra/vinculos-familiares';

import {
  ABAS_DO_MAPA,
  HREF_DO_PARENTESCO,
  MAPAS_DO_MENU,
  abaDoSlug,
  hrefDoMapa,
  hrefDoParente,
  lerAbaDoMapa,
  parentescoPedido,
} from './navegacao-do-painel';
import { PARENTES_DO_MENU } from './parentes';

describe('atalhos do menu para o painel (tarefa 239)', () => {
  it('o menu mostra os quatro mapas na ordem pedida, com o nome Quântico', () => {
    expect(MAPAS_DO_MENU.map((mapa) => mapa.nome)).toEqual([
      'Mapa Ocidental',
      'Mapa Védico',
      'Mapa Lyra DM Samādhi',
      'Mapa Quântico',
    ]);
    expect(new Set(MAPAS_DO_MENU.map((mapa) => mapa.aba))).toEqual(
      new Set(ABAS_DO_MAPA)
    );
  });

  it('cada mapa tem a própria página, que reconhece o endereço (tarefa 309)', () => {
    const caminhos = MAPAS_DO_MENU.map((mapa) => hrefDoMapa(mapa.aba));
    expect(caminhos).toEqual([
      '/mapas/ocidental',
      '/mapas/vedico',
      '/mapas/samadhi',
      '/mapas/quantico',
    ]);
    for (const mapa of MAPAS_DO_MENU) {
      const slug = hrefDoMapa(mapa.aba).split('/').at(-1);
      expect(abaDoSlug(slug)).toBe(mapa.aba);
    }
    expect(abaDoSlug('quantum')).toBeNull();
    expect(abaDoSlug('../admin')).toBeNull();
    expect(abaDoSlug(undefined)).toBeNull();
    // O atalho antigo do painel continua reconhecido.
    expect(lerAbaDoMapa('ocidental')).toBe('ocidental');
  });

  it('valores desconhecidos na URL são ignorados', () => {
    expect(lerAbaDoMapa(null)).toBeNull();
    expect(lerAbaDoMapa('')).toBeNull();
    expect(lerAbaDoMapa('Vedico')).toBeNull();
    expect(lerAbaDoMapa('<script>')).toBeNull();
  });

  it('Parentesco abre a tela completa dos vínculos', () => {
    const url = new URL(HREF_DO_PARENTESCO, 'https://ilyra.test');
    expect(url.pathname).toBe('/');
    expect(parentescoPedido(url.searchParams.get('parentesco'))).toBe('todos');
    expect(parentescoPedido('1')).toBeNull();
    expect(parentescoPedido('toString')).toBeNull();
    expect(parentescoPedido(null)).toBeNull();
  });

  it('o submenu traz cada parente uma vez, e o painel reconhece o endereço', () => {
    expect(PARENTES_DO_MENU.slice(0, 2)).toEqual(['pai', 'mae']);
    expect([...PARENTES_DO_MENU].sort()).toEqual(
      Object.keys(NOMES_DOS_VINCULOS).sort()
    );
    for (const id of PARENTES_DO_MENU) {
      const url = new URL(hrefDoParente(id), 'https://ilyra.test');
      expect(url.pathname).toBe('/');
      expect(parentescoPedido(url.searchParams.get('parentesco'))).toBe(id);
    }
  });
});
