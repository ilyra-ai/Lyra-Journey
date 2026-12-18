import { describe, expect, it } from 'vitest';

import { partesDoBanco, partesDoChatSchema } from './partes';

const PONTO = {
  tipo: 'ponto-do-mapa',
  versao: 1,
  graha: 'sol',
  nome: 'Sol',
  signo: 'Gêmeos',
  grau: "29°09'",
  nakshatra: 'Punarvasu',
  pada: 3,
  casa: null,
  retrogrado: false,
  precisaoDaHora: 'desconhecida',
  leitura: 'Sol em Gêmeos: a alma com o tom da curiosidade.',
  geradoEm: '2026-11-23T15:00:00.000Z',
};

describe('catálogo fechado de partes do chat (tarefa 180)', () => {
  it('aceita a parte ponto-do-mapa versão 1', () => {
    expect(partesDoChatSchema.parse([PONTO])).toEqual([PONTO]);
    expect(partesDoBanco(JSON.stringify([PONTO]))).toEqual([PONTO]);
  });

  it('recusa tipo desconhecido, HTML, campos extras e versão futura', () => {
    for (const parte of [
      { tipo: 'html', conteudo: '<script>alert(1)</script>' },
      { ...PONTO, componente: 'Botao', onClick: 'fetch()' },
      { ...PONTO, versao: 2 },
      { ...PONTO, graha: 'plutao' },
      { ...PONTO, casa: 13 },
    ])
      expect(partesDoChatSchema.safeParse([parte]).success).toBe(false);
  });

  it('limita a quantidade de partes por resposta', () => {
    expect(
      partesDoChatSchema.safeParse(Array.from({ length: 5 }, () => PONTO))
        .success
    ).toBe(false);
  });
});

describe('leitura tolerante das partes (tarefa 147.CHAT.03)', () => {
  const DIAS = {
    tipo: 'proximos-dias',
    versao: 1,
    geradoEm: '2026-12-18T15:00:00.000Z',
    fuso: 'America/Sao_Paulo',
    indisponivel: null,
    faltaNascimento: false,
    dias: [
      {
        data: '2026-12-18',
        tema: 'Sampat',
        lua: 'Lua em Peixes · Shukla Navami · Shukla',
        sentido: 'Dia de colher.',
        conselho: 'Agradeça',
        mapas: [
          { id: 'vedico', nome: 'Védico', resumo: 'Período de Júpiter.' },
        ],
        erro: null,
      },
    ],
  };

  it('aceita o bloco próximos dias e recusa campos e mapas fora do contrato', () => {
    expect(partesDoChatSchema.parse([DIAS])).toEqual([DIAS]);
    for (const parte of [
      { ...DIAS, html: '<b>x</b>' },
      { ...DIAS, versao: 2 },
      { ...DIAS, dias: Array.from({ length: 8 }, () => DIAS.dias[0]) },
      {
        ...DIAS,
        dias: [
          { ...DIAS.dias[0], mapas: [{ id: 'tarot', nome: 'x', resumo: 'y' }] },
        ],
      },
    ])
      expect(partesDoChatSchema.safeParse([parte]).success).toBe(false);
  });

  it('descarta só a parte desconhecida e mantém o resto da resposta', () => {
    const gravado = JSON.stringify([
      { tipo: 'grafico-3d', versao: 9 },
      PONTO,
      { ...DIAS, versao: 2 },
      DIAS,
    ]);
    expect(partesDoBanco(gravado)).toEqual([PONTO, DIAS]);
    expect(partesDoBanco('{não é json')).toEqual([]);
    expect(partesDoBanco({ tipo: 'painel' })).toEqual([]);
    expect(partesDoBanco(Array.from({ length: 9 }, () => PONTO))).toHaveLength(
      4
    );
  });
});
