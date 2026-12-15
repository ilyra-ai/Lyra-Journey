import { describe, expect, it } from 'vitest';

import {
  ABAS_DO_MAPA,
  HREF_DO_PARENTESCO,
  MAPAS_DO_MENU,
  hrefDoMapa,
  lerAbaDoMapa,
  parentescoPedido,
} from './navegacao-do-painel';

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

  it('cada mapa leva ao painel com a própria aba, que o painel reconhece', () => {
    for (const mapa of MAPAS_DO_MENU) {
      const url = new URL(hrefDoMapa(mapa.aba), 'https://ilyra.test');
      expect(url.pathname).toBe('/');
      expect(lerAbaDoMapa(url.searchParams.get('mapa'))).toBe(mapa.aba);
    }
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
    expect(parentescoPedido(url.searchParams.get('parentesco'))).toBe(true);
    expect(parentescoPedido('1')).toBe(false);
    expect(parentescoPedido(null)).toBe(false);
  });
});
