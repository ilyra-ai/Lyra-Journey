import { describe, expect, it } from 'vitest';
import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { partesDoChatSchema, proximosDiasSchema } from './partes';
import { pedeProximosDias, proximosDiasDoPainel } from './proximos-dias';

const SAO_PAULO = {
  rotulo: 'São Paulo, SP',
  latitude: -23.5505,
  longitude: -46.6333,
  fuso: 'America/Sao_Paulo',
};
const COMPLETO: PerfilAstrologico = {
  nascimento: {
    data: '1990-06-15',
    hora: '14:30',
    horaEstimada: false,
    local: SAO_PAULO,
  },
  moradia: SAO_PAULO,
  localDoDia: SAO_PAULO,
  faltando: [],
};
const AGORA = new Date('2026-12-18T15:00:00Z');

describe('pedido de próximos dias no chat (tarefa 147.CHAT.03)', () => {
  it('reconhece os pedidos sobre os próximos dias', () => {
    for (const pergunta of [
      'Como posso compreender as leituras dos meus mapas para os próximos dias?',
      'O que a próxima semana reserva?',
      'Como vai ser essa semana?',
      'E amanhã?',
      'AMANHÃ, como fica?',
      'semana que vem tenho uma viagem',
    ])
      expect(pedeProximosDias(pergunta)).toBe(true);
  });

  it('não confunde com outras perguntas', () => {
    for (const pergunta of [
      'Como está a Lua de hoje?',
      'O que é Rahu?',
      'Fale do meu próximo dasha',
      'amanhecer',
    ])
      expect(pedeProximosDias(pergunta)).toBe(false);
  });
});

describe('bloco dos próximos dias montado do painel (tarefa 147.CHAT.03)', () => {
  it('leva os sete dias do painel com os três mapas e cabe no contrato', () => {
    const painel = montarPainelCelestial(COMPLETO, AGORA);
    const parte = proximosDiasDoPainel(painel, AGORA);
    expect(proximosDiasSchema.parse(parte)).toEqual(parte);
    expect(partesDoChatSchema.parse([parte])).toHaveLength(1);
    expect(parte.indisponivel).toBeNull();
    expect(parte.fuso).toBe('America/Sao_Paulo');
    expect(parte.dias.map((dia) => dia.data)).toEqual(
      painel.dias.map((dia) => dia.data)
    );
    expect(parte.dias).toHaveLength(7);
    expect(parte.dias[0].data).toBe('2026-12-18');
    for (const [indice, dia] of parte.dias.entries()) {
      const origem = painel.dias[indice];
      expect(dia.mapas.map((mapa) => mapa.id)).toEqual([
        'vedico',
        'samadhi',
        'quantum',
      ]);
      // O mesmo texto do pop-up da data no painel, sem reescrita.
      expect(dia.mapas[1].resumo).toBe(origem.leitura!.samadhi.sintese);
      if (origem.dia)
        expect(dia.lua).toContain(`Lua em ${origem.dia.signoDaLua}`);
    }
  });

  it('diz o que falta em vez de inventar dias', () => {
    const semLocal = proximosDiasDoPainel(
      montarPainelCelestial(
        { ...COMPLETO, moradia: null, localDoDia: null },
        AGORA
      ),
      AGORA
    );
    expect(semLocal.indisponivel).toBe('sem-local');
    expect(semLocal.dias).toEqual([]);

    const semNascimento = proximosDiasDoPainel(
      montarPainelCelestial(
        {
          ...COMPLETO,
          nascimento: {
            data: null,
            hora: null,
            horaEstimada: false,
            local: null,
          },
          faltando: ['data', 'hora', 'local'],
        },
        AGORA
      ),
      AGORA
    );
    expect(semNascimento.faltaNascimento).toBe(true);
    expect(semNascimento.dias).toHaveLength(7);
    expect(semNascimento.dias.every((dia) => dia.mapas.length === 0)).toBe(
      true
    );
  });
});
