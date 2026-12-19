import { describe, expect, it } from 'vitest';

import {
  areaDaCasa,
  jeitoDoSigno,
  leituraDoTransito,
  linhasPerto,
  planetaSimples,
  signoDaLongitude,
  tituloDoEclipse,
} from './linguagem';

describe('Inovações em palavras simples (tarefa 273)', () => {
  it('traduz o alinhamento e mantém o termo técnico como apoio', () => {
    expect(
      leituraDoTransito({
        transito: 'lua',
        natal: 'venus',
        aspecto: 'quadratura',
      })
    ).toEqual({
      tom: 'atencao',
      texto: 'O clima emocional do dia pressiona o seu jeito de amar.',
      dica: 'Pode haver atrito: evite decidir no impulso.',
      tecnico: 'Lua no céu em quadratura com Vênus do seu nascimento',
    });
  });

  it('todo aspecto do motor tem leitura própria', () => {
    const textos = [
      'conjunção',
      'sextil',
      'quadratura',
      'trígono',
      'oposição',
    ].map(
      (aspecto) =>
        leituraDoTransito({ transito: 'sol', natal: 'lua', aspecto }).texto
    );
    expect(new Set(textos).size).toBe(5);
  });

  it('reconhece o planeta com e sem acento', () => {
    expect(planetaSimples('Mercúrio')).toBe(planetaSimples('mercurio'));
  });

  it('acha o signo pela longitude, com o jeito dele', () => {
    expect(signoDaLongitude(0)).toBe('Áries');
    expect(signoDaLongitude(359.9)).toBe('Peixes');
    expect(signoDaLongitude(-1)).toBe('Peixes');
    expect(jeitoDoSigno('Capricórnio')).toBe('com disciplina e paciência');
    expect(areaDaCasa(10)).toBe('trabalho');
    expect(areaDaCasa(1)).toBe('jeito de ser');
    expect(areaDaCasa(null)).toBeNull();
  });

  it('lista só as linhas próximas, medindo até o trecho e na linha de data', () => {
    const meridiano = (longitude: number) => [
      [
        { latitude: -80, longitude },
        { latitude: 80, longitude },
      ],
    ];
    const perto = linhasPerto(
      [
        { planeta: 'Sol', angulo: 'MC', segmentos: meridiano(3) },
        { planeta: 'Lua', angulo: 'IC', segmentos: meridiano(1) },
        { planeta: 'Marte', angulo: 'AS', segmentos: meridiano(40) },
      ],
      { latitude: 0, longitude: 0 }
    );
    expect(perto.map((linha) => linha.planeta)).toEqual(['Lua', 'Sol']);
    expect(perto[0].km).toBeCloseTo(111.32, 1);

    const naLinhaDeData = linhasPerto(
      [{ planeta: 'Sol', angulo: 'MC', segmentos: meridiano(-179) }],
      { latitude: 0, longitude: 179 }
    );
    expect(naLinhaDeData[0].km).toBeCloseTo(222.64, 1);
  });

  it('nomeia o eclipse em português', () => {
    expect(tituloDoEclipse('solar', 'annular')).toBe(
      'Eclipse do Sol em forma de anel'
    );
    expect(tituloDoEclipse('lunar', 'partial')).toBe('Eclipse da Lua parcial');
  });
});
