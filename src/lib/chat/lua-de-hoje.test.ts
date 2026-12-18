import { describe, expect, it } from 'vitest';
import { faseDaLua } from '@/lib/astrology/fase-da-lua';
import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { partesDoBanco, partesDoChatSchema } from './partes';
import { luaDeHojeDoPainel, pedeLuaDeHoje } from './lua-de-hoje';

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

describe('pedido da Lua de hoje no chat (tarefa 147.CHAT.03)', () => {
  it('reconhece as perguntas sobre a Lua de agora', () => {
    for (const pergunta of [
      'Como está a Lua de hoje?',
      'Qual a fase da Lua?',
      'lua hoje',
      'E a Lua atual, o que pede?',
      'Como anda a Lua?',
    ])
      expect(pedeLuaDeHoje(pergunta)).toBe(true);
  });

  it('deixa de fora a Lua natal e outras palavras', () => {
    for (const pergunta of [
      'O que significa minha Lua natal em Peixes?',
      'Fale da minha Lua',
      'Fui à Luanda ontem',
      'Quais os próximos dias?',
    ])
      expect(pedeLuaDeHoje(pergunta)).toBe(false);
  });
});

describe('fase da Lua pelo tithi', () => {
  it('cheia, nova, crescente e minguante', () => {
    expect(faseDaLua({ nome: 'Purnima', paksha: 'Shukla Paksha' })).toBe(
      'Cheia'
    );
    expect(faseDaLua({ nome: 'Amavasya', paksha: 'Krishna Paksha' })).toBe(
      'Nova'
    );
    expect(faseDaLua({ nome: 'Navami', paksha: 'Shukla Paksha' })).toBe(
      'Crescente'
    );
    expect(faseDaLua({ nome: 'Navami', paksha: 'Krishna Paksha' })).toBe(
      'Minguante'
    );
  });
});

describe('bloco da Lua de hoje montado do painel (tarefa 147.CHAT.03)', () => {
  it('é o primeiro dia do painel, com horários e leitura pessoal', () => {
    const painel = montarPainelCelestial(COMPLETO, AGORA);
    const hoje = painel.dias[0].dia!;
    const parte = luaDeHojeDoPainel(painel, AGORA);
    expect(partesDoChatSchema.parse([parte])).toEqual([parte]);
    expect(partesDoBanco(JSON.stringify([parte]))).toEqual([parte]);
    expect(parte.indisponivel).toBeNull();
    expect(parte.dia).toMatchObject({
      data: '2026-12-18',
      fuso: 'America/Sao_Paulo',
      fase: faseDaLua(hoje.tithi),
      signo: hoje.signoDaLua,
      tithi: { nome: hoje.tithi.nome },
      nakshatra: { nome: hoje.nakshatra.nome },
      nascerDoSol: hoje.nascerDoSol,
      faltaHora: false,
    });
    expect(parte.dia!.tithi.ate).toMatch(
      /^(amanhã, |\d{2}\/\d{2}, )?\d{2}:\d{2}$/
    );
    expect(parte.dia!.pessoal).toMatchObject({
      casa: hoje.pessoal!.chandra.casa,
      chandrashtama: hoje.pessoal!.chandra.chandrashtama,
      sentido: hoje.pessoal!.tara.sentido,
    });
  });

  it('pede a cidade quando o perfil não tem local', () => {
    const parte = luaDeHojeDoPainel(
      montarPainelCelestial(
        { ...COMPLETO, moradia: null, localDoDia: null },
        AGORA
      ),
      AGORA
    );
    expect(parte.indisponivel).toBe('sem-local');
    expect(parte.dia).toBeNull();
  });

  it('recusa fase fora da lista e casa fora de 1 a 12', () => {
    const parte = luaDeHojeDoPainel(
      montarPainelCelestial(COMPLETO, AGORA),
      AGORA
    );
    for (const errada of [
      { ...parte, dia: { ...parte.dia!, fase: 'Gibosa' } },
      {
        ...parte,
        dia: { ...parte.dia!, pessoal: { ...parte.dia!.pessoal!, casa: 13 } },
      },
      { ...parte, script: 'alert(1)' },
    ])
      expect(partesDoChatSchema.safeParse([errada]).success).toBe(false);
  });
});
