import { describe, expect, it } from 'vitest';
import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { avisoDosBlocos } from './aviso-dos-blocos';
import { partesDoBanco, partesDoChatSchema } from './partes';
import { pedePeriodoAtual, periodoAtualDoPainel } from './periodo-atual';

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
const montar = (perfil: PerfilAstrologico) =>
  periodoAtualDoPainel(montarPainelCelestial(perfil, AGORA), AGORA);

describe('pedido do período atual no chat (tarefa 147.CHAT.03)', () => {
  it('reconhece perguntas sobre o dasha', () => {
    for (const pergunta of [
      'Qual é o meu dasha?',
      'Fale do meu próximo Antardasha',
      'O que significa o meu período atual?',
      'Em que mahadasha estou?',
      'meu período de vida',
      'E o subperíodo?',
    ])
      expect(pedePeriodoAtual(pergunta)).toBe(true);
  });

  it('não confunde com outros períodos', () => {
    for (const pergunta of [
      'Como está a Lua de hoje?',
      'Qual o melhor período do dia para treinar?',
      'Dashboard da Lyra',
    ])
      expect(pedePeriodoAtual(pergunta)).toBe(false);
  });
});

describe('bloco do período atual montado do painel (tarefa 147.CHAT.03)', () => {
  it('com a hora informada, traz o dasha do painel com as datas', () => {
    const painel = montarPainelCelestial(COMPLETO, AGORA);
    const parte = periodoAtualDoPainel(painel, AGORA);
    expect(partesDoChatSchema.parse([parte])).toEqual([parte]);
    expect(partesDoBanco(JSON.stringify([parte]))).toEqual([parte]);
    const dasha = painel.mapa!.dasha!;
    expect(parte.mahadasha).toEqual({
      nome: dasha.mahadasha.nome,
      inicio: dasha.mahadasha.inicio,
      fim: dasha.mahadasha.fim,
    });
    expect(parte.antardasha?.nome).toBe(dasha.antardasha.nome);
    expect(parte.proxima?.nome).toBe(dasha.proximaAntardasha?.nome);
    expect(parte.proxima?.fim).toBeNull();
    expect(parte.leitura).toBe(painel.leitura!.vedico.dasha);
    expect(parte.possiveis).toEqual([]);
    expect(avisoDosBlocos([parte])).toContain(
      `Mahadasha de ${dasha.mahadasha.nome}`
    );
  });

  it('com a hora estimada, mostra os períodos sem as datas', () => {
    const parte = montar({
      ...COMPLETO,
      nascimento: { ...COMPLETO.nascimento, horaEstimada: true },
    });
    expect(parte.precisaoDaHora).toBe('estimada');
    expect(parte.mahadasha?.nome).toBeTruthy();
    expect(parte.mahadasha?.inicio).toBeNull();
    expect(parte.antardasha?.fim).toBeNull();
  });

  it('sem a hora, lista os períodos possíveis e não inventa um', () => {
    const parte = montar({
      ...COMPLETO,
      nascimento: { ...COMPLETO.nascimento, hora: null },
      faltando: ['hora'],
    });
    expect(parte.mahadasha).toBeNull();
    expect(parte.possiveis.length).toBeGreaterThan(0);
    expect(parte.leitura).toContain('Sem a hora de nascimento');
  });

  it('sem nascimento, pede os dados', () => {
    const parte = montar({
      ...COMPLETO,
      nascimento: { data: null, hora: null, horaEstimada: false, local: null },
      faltando: ['data', 'hora', 'local'],
    });
    expect(parte.indisponivel).toBe('sem-nascimento');
    expect(parte.mahadasha).toBeNull();
  });
});
