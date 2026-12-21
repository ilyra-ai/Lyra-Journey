import { describe, expect, it } from 'vitest';

import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { termoTecnicoEm } from '@/lib/coach/linguagem-simples';

import { lerHoje } from './leitura-de-hoje';

const SAO_PAULO = {
  rotulo: 'São Paulo, SP',
  latitude: -23.5505,
  longitude: -46.6333,
  fuso: 'America/Sao_Paulo',
};
const PERFIL: PerfilAstrologico = {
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
const ler = (instante: string, perfil = PERFIL) => {
  const agora = new Date(instante);
  return lerHoje(montarPainelCelestial(perfil, agora), agora);
};

describe('leitura de hoje no painel (tarefa 258)', () => {
  it('traz os quatro blocos em linguagem simples, todos os dias do ciclo', () => {
    const titulos = new Set<string>();
    for (let dia = 1; dia <= 28; dia += 1) {
      const leitura = ler(`2027-01-${String(dia).padStart(2, '0')}T12:00:00Z`)!;
      titulos.add(leitura.titulo);
      for (const bloco of [
        leitura.dicas,
        leitura.conflitos,
        leitura.fazer,
        leitura.evitar,
      ]) {
        expect(bloco.length).toBeGreaterThan(0);
        expect(new Set(bloco).size).toBe(bloco.length);
      }
      expect(leitura.dicas.join()).toContain('Na sua fase de vida');
      const texto = JSON.stringify(leitura);
      expect(termoTecnicoEm(texto)).toBeNull();
      expect(texto).not.toMatch(/undefined|null"|NaN/);
    }
    // O tema muda com a Lua: não é um texto fixo.
    expect(titulos.size).toBeGreaterThan(5);
  });

  it('explica o dia pelo mapa da pessoa, não com texto genérico (tarefa 311)', () => {
    const outro: PerfilAstrologico = {
      ...PERFIL,
      nascimento: { ...PERFIL.nascimento, data: '1975-02-03', hora: '06:10' },
    };
    let diferentes = 0;
    for (let dia = 1; dia <= 14; dia += 1) {
      const instante = `2027-03-${String(dia).padStart(2, '0')}T15:00:00Z`;
      const minha = ler(instante)!;
      const dela = ler(instante, outro)!;
      for (const leitura of [minha, dela]) {
        expect(leitura.paraVoce.length).toBeGreaterThanOrEqual(2);
        expect(leitura.paraVoce[0]).toMatch(
          /^No seu mapa, a Lua de hoje passa pela área de .+ \(casa \d{1,2}, contada do seu ascendente em /
        );
        expect(termoTecnicoEm(leitura.paraVoce.join(' '))).toBeNull();
      }
      if (minha.paraVoce.join() !== dela.paraVoce.join()) diferentes += 1;
    }
    // O mesmo céu, lido em dois mapas, dá explicações diferentes.
    expect(diferentes).toBe(14);
  });

  it('vira o dia pelo fuso da pessoa, não pelo UTC', () => {
    expect(ler('2026-12-21T02:59:00Z')!.data).toBe('2026-12-20');
    const virou = ler('2026-12-21T03:00:00Z')!;
    expect(virou.data).toBe('2026-12-21');
    expect(virou.amanha!.data).toBe('2026-12-22');
  });

  it('refaz a leitura com a hora do acesso', () => {
    const cedo = ler('2026-12-21T09:00:00Z')!;
    const noite = ler('2026-12-22T01:00:00Z')!;
    expect(noite.data).toBe(cedo.data);
    const horarios = (itens: string[]) =>
      itens.filter((item) => /\d{2}:\d{2}/.test(item));
    expect(horarios(cedo.evitar)).toHaveLength(1);
    expect(horarios(noite.evitar)).toHaveLength(0);
    expect(noite.dicas.join()).not.toMatch(/Bom horário|Agora é um bom/);
  });

  it('de amanhã conta só o resumo, sem os conselhos do dia', () => {
    const hoje = ler('2026-12-21T15:00:00Z')!;
    const amanha = ler('2026-12-22T15:00:00Z')!;
    expect(hoje.amanha!.resumo).toMatch(/^Amanhã a Lua estará em /);
    expect(hoje.amanha!.resumo.match(/\./g)).toHaveLength(1);
    const texto = JSON.stringify(hoje.amanha);
    for (const conselho of [...amanha.fazer, ...amanha.evitar])
      expect(texto).not.toContain(conselho);
  });

  it('de amanhã traz detalhes do mapa da pessoa (tarefa 378)', () => {
    const hoje = ler('2026-12-21T15:00:00Z')!;
    const { detalhes } = hoje.amanha!;
    expect(detalhes.length).toBeGreaterThanOrEqual(2);
    expect(detalhes.join(' ')).toMatch(/casa \d+, a área de /);
    expect(detalhes.join(' ')).toMatch(/Lua (nova|crescente|cheia|minguante)/i);
  });

  it('sem dados de nascimento lê só o céu; sem cidade não inventa', () => {
    const semNascimento = ler('2026-12-21T15:00:00Z', {
      ...PERFIL,
      nascimento: { ...PERFIL.nascimento, data: null, hora: null },
    })!;
    expect(semNascimento.tema).toBeNull();
    expect(semNascimento.titulo).toMatch(/^Hoje o clima é /);
    expect(semNascimento.conflitos).toHaveLength(1);
    expect(semNascimento.paraVoce).toEqual([]);
    expect(
      ler('2026-12-21T15:00:00Z', {
        ...PERFIL,
        moradia: null,
        localDoDia: null,
      })
    ).toBeNull();
  });
});
