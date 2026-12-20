import { describe, expect, it } from 'vitest';

import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';

import { indicaRisco, lerRespostaDaNoite, MENSAGEM_DE_APOIO } from './leitura';
import { momentoDaPergunta, perguntaDaNoite } from './perguntas';

const SP = 'America/Sao_Paulo';
const LOCAL = {
  rotulo: 'São Paulo, SP, Brasil',
  latitude: -23.55,
  longitude: -46.63,
  fuso: SP,
};
const perfil: PerfilAstrologico = {
  nascimento: {
    data: '1990-06-15',
    hora: '14:30',
    horaEstimada: false,
    local: LOCAL,
  },
  moradia: LOCAL,
  localDoDia: LOCAL,
  faltando: [],
};
const AGORA = new Date('2026-12-16T12:00:00Z');
const hoje = montarPainelCelestial(perfil, AGORA).dias[0];

describe('momento da pergunta da noite (tarefa 262)', () => {
  it('a noite vai das 18h às 4h no fuso da pessoa', () => {
    const em = (instante: string) => momentoDaPergunta(new Date(instante), SP);
    expect(em('2026-12-16T20:59:00Z')).toEqual({
      periodo: 'dia',
      noite: '2026-12-15',
    });
    expect(em('2026-12-16T21:00:00Z')).toEqual({
      periodo: 'noite',
      noite: '2026-12-16',
    });
    // Depois da meia-noite ainda é a mesma noite.
    expect(em('2026-12-17T06:59:00Z')).toEqual({
      periodo: 'noite',
      noite: '2026-12-16',
    });
    expect(em('2026-12-17T07:00:00Z')).toEqual({
      periodo: 'dia',
      noite: '2026-12-16',
    });
  });

  it('a mesma noite repete a pergunta e a seguinte muda', () => {
    expect(perguntaDaNoite('2026-12-16')).toBe(perguntaDaNoite('2026-12-16'));
    expect(perguntaDaNoite('2026-12-16')).not.toBe(
      perguntaDaNoite('2026-12-17')
    );
  });
});

describe('leitura da manhã', () => {
  it('liga o assunto da resposta ao tema do dia', () => {
    const { tema } = hoje.dia!.pessoal!.tara;
    const leitura = lerRespostaDaNoite(
      'Fiquei pensando na reunião com a minha chefe.',
      hoje
    );
    expect(leitura.apoio).toBe(false);
    expect(leitura.textos[0]).toContain('trabalho');
    expect(leitura.textos[1]).toContain(tema);
    expect(
      lerRespostaDaNoite('Muita SAUDADE do meu pai', hoje).textos[0]
    ).toContain('falta');
    expect(lerRespostaDaNoite('Azul.', hoje).textos[0]).toContain(
      'Obrigada por escrever'
    );
  });

  it('com risco à vida, só o cuidado aparece', () => {
    for (const texto of [
      'Não quero mais viver',
      'hoje pensei em morrer',
      'às vezes tenho vontade de me machucar',
      'queria acabar com a minha vida',
    ]) {
      expect(indicaRisco(texto)).toBe(true);
      expect(lerRespostaDaNoite(texto, hoje)).toEqual({
        apoio: true,
        textos: [MENSAGEM_DE_APOIO],
      });
    }
    for (const texto of ['Quero viver melhor', 'morri de rir com a Ana'])
      expect(indicaRisco(texto)).toBe(false);
  });

  it('sem mapa pessoal, usa só a Lua do dia', () => {
    const semMapa = montarPainelCelestial(perfil, AGORA, null).dias[0];
    const { textos } = lerRespostaDaNoite('Descansei.', semMapa);
    expect(textos).toHaveLength(2);
    expect(textos[1]).toContain(semMapa.dia!.signoDaLua);
  });
});
