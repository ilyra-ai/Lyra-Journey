import { describe, expect, it } from 'vitest';

import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';

import { montarLuaDaSemana } from './lua-da-semana';

const SAO_PAULO = {
  rotulo: 'São Paulo, SP, Brasil',
  latitude: -23.55,
  longitude: -46.63,
  fuso: 'America/Sao_Paulo',
};
const perfil: PerfilAstrologico = {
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
const ler = (instante: string, pessoa = perfil) =>
  montarLuaDaSemana(montarPainelCelestial(pessoa, new Date(instante)));

describe('Lua da semana (tarefa 260)', () => {
  it('vai de domingo a sábado com passado, hoje e futuro', () => {
    // 16/12/2026 é quarta-feira.
    const semana = ler('2026-12-16T15:00:00Z')!;
    expect(semana.dias.map((d) => [d.data, d.momento])).toEqual([
      ['2026-12-13', 'passado'],
      ['2026-12-14', 'passado'],
      ['2026-12-15', 'passado'],
      ['2026-12-16', 'hoje'],
      ['2026-12-17', 'futuro'],
      ['2026-12-18', 'futuro'],
      ['2026-12-19', 'futuro'],
    ]);
    expect(semana.sul).toBe(true);
  });

  it('o futuro traz só a data e a fase da Lua', () => {
    const semana = ler('2026-12-16T15:00:00Z')!;
    for (const dia of semana.dias.filter((d) => d.momento === 'futuro')) {
      expect(Object.keys(dia).sort()).toEqual([
        'data',
        'diaLunar',
        'fase',
        'momento',
      ]);
      expect(dia.fase).not.toBeNull();
    }
    for (const dia of semana.dias)
      if (dia.momento !== 'futuro')
        expect(dia.dia.dia?.pessoal?.tara.tema).toBeTruthy();
  });

  it('vira a semana na meia-noite do fuso da pessoa', () => {
    // 02h59 UTC de domingo ainda é sábado em São Paulo.
    const sabado = ler('2026-12-20T02:59:00Z')!;
    expect(sabado.dias.map((d) => d.momento)).toEqual([
      ...Array(6).fill('passado'),
      'hoje',
    ]);
    const domingo = ler('2026-12-20T03:01:00Z')!;
    expect(domingo.dias[0]).toMatchObject({
      data: '2026-12-20',
      momento: 'hoje',
    });
    expect(domingo.dias.at(-1)!.data).toBe('2026-12-26');
  });

  it('acompanha a Lua cheia de 23 para 24 de dezembro de 2026', () => {
    const fases = ler('2026-12-20T15:00:00Z')!.dias;
    expect(fases[0].fase).toBe('Crescente');
    expect(fases.map((d) => d.fase)).toContain('Cheia');
    expect(fases.at(-1)!.fase).toBe('Minguante');
    const lunares = fases.map((d) => d.diaLunar!);
    expect([...lunares].sort((a, b) => a - b)).toEqual(lunares);
  });

  it('sem cidade não há semana', () => {
    expect(
      ler('2026-12-16T15:00:00Z', {
        ...perfil,
        moradia: null,
        localDoDia: null,
      })
    ).toBeNull();
  });
});
