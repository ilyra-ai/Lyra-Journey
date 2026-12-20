import { describe, expect, it } from 'vitest';

import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';

import { diaDoAviso, proximoAviso } from './agenda';
import { MENSAGEM_GERAL, mensagemDoDia } from './mensagem';
import { enderecoPermitido } from './push';

const SP = 'America/Sao_Paulo';
const agenda = {
  hora: '08:00',
  definidaEm: new Date('2026-12-15T12:00:00Z'),
  ultimoDia: null as string | null,
};
const em = (hora: string) => new Date(`2026-12-16T${hora}:00-03:00`);

describe('agenda do aviso diário (tarefa 263)', () => {
  it('avisa na hora escolhida, no fuso da pessoa', () => {
    expect(diaDoAviso(agenda, SP, em('07:59'))).toBeNull();
    expect(diaDoAviso(agenda, SP, em('08:00'))).toBe('2026-12-16');
    // No mesmo instante, em Tóquio já são 20h: passou da hora.
    expect(diaDoAviso(agenda, 'Asia/Tokyo', em('08:00'))).toBeNull();
  });

  it('não repete no dia nem chega com mais de duas horas de atraso', () => {
    const avisado = { ...agenda, ultimoDia: '2026-12-16' };
    expect(diaDoAviso(avisado, SP, em('08:05'))).toBeNull();
    expect(diaDoAviso(agenda, SP, em('10:00'))).toBe('2026-12-16');
    expect(diaDoAviso(agenda, SP, em('10:01'))).toBeNull();
  });

  it('ligar depois da hora começa no dia seguinte', () => {
    const tarde = { ...agenda, definidaEm: em('09:00') };
    expect(diaDoAviso(tarde, SP, em('09:01'))).toBeNull();
    expect(proximoAviso(tarde, SP, em('09:01'))).toBe('2026-12-17');
    expect(proximoAviso(agenda, SP, em('07:00'))).toBe('2026-12-16');
    expect(
      proximoAviso({ ...agenda, ultimoDia: '2026-12-16' }, SP, em('07:00'))
    ).toBe('2026-12-17');
  });

  it('no início do horário de verão, a hora que não existiu ainda avisa', () => {
    // Nova York, 08/03/2026: 2h30 não existiu.
    const madrugada = {
      hora: '02:30',
      definidaEm: new Date('2026-03-07T12:00:00Z'),
      ultimoDia: '2026-03-07',
    };
    expect(
      diaDoAviso(
        madrugada,
        'America/New_York',
        new Date('2026-03-08T08:00:00Z')
      )
    ).toBe('2026-03-08');
  });
});

describe('endereço do serviço de push', () => {
  it('aceita só os serviços dos navegadores', () => {
    for (const endereco of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://wns2-bl2p.notify.windows.com/w/?token=abc',
      'https://web.push.apple.com/abc',
    ])
      expect(enderecoPermitido(endereco)).toBe(true);
    for (const endereco of [
      'http://fcm.googleapis.com/abc',
      'https://127.0.0.1/abc',
      'https://fcm.googleapis.com.exemplo.com/abc',
      'https://exemplo.com/fcm.googleapis.com',
      'https://fcm.googleapis.com:8443/abc',
      'https://a@fcm.googleapis.com/abc',
      'nada',
    ])
      expect(enderecoPermitido(endereco)).toBe(false);
  });
});

describe('mensagem do aviso', () => {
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

  it('diz quando a Lua mudou de signo e quando continua', () => {
    const titulos = [16, 17, 18, 19].map((dia) => {
      const agora = new Date(`2026-12-${dia}T12:00:00Z`);
      const painel = montarPainelCelestial(perfil, agora);
      const { titulo, corpo } = mensagemDoDia(painel, agora);
      expect(corpo).toContain('Seu dia já está pronto.');
      expect(titulo).toContain(painel.dias[0].dia!.signoDaLua);
      return titulo;
    });
    expect(titulos.some((t) => t.startsWith('A Lua entrou em'))).toBe(true);
    expect(titulos.some((t) => t.startsWith('A Lua segue em'))).toBe(true);
  });

  it('sem cidade, usa a frase geral', () => {
    const vazio = { ...perfil, moradia: null, localDoDia: null };
    expect(mensagemDoDia(montarPainelCelestial(vazio))).toEqual(MENSAGEM_GERAL);
  });
});
