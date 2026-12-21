import { describe, expect, it } from 'vitest';

import { taraBala } from '@/lib/astrology/dia-pessoal';
import { montarPainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PerfilAstrologico } from '@/lib/astrology/perfil-astrologico';

import { BARALHO, cartaPorId } from './baralho';
import { LIMITE_DA_PERGUNTA_DO_PONTO } from '@/lib/astrology/ponto-do-mapa';

import {
  cartaDoDia,
  linkDaPerguntaDaCarta,
  perguntaParaLyra,
} from './carta-do-dia';

const LOCAL = {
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
    local: LOCAL,
  },
  moradia: LOCAL,
  localDoDia: LOCAL,
  faltando: [],
};
const painel = (instante: string, pessoa = perfil) =>
  montarPainelCelestial(pessoa, new Date(instante));

describe('carta do dia (tarefa 261)', () => {
  it('tem 27 cartas únicas, completas e no tema da posição', () => {
    expect(BARALHO).toHaveLength(27);
    expect(new Set(BARALHO.map((c) => c.id)).size).toBe(27);
    expect(new Set(BARALHO.map((c) => c.nome)).size).toBe(27);
    BARALHO.forEach((carta, indice) => {
      expect(carta.tema).toBe(taraBala(0, indice).tema);
      expect(carta.id).toMatch(/^[a-z-]{3,40}$/);
      expect(cartaPorId(carta.id)).toBe(carta);
      for (const texto of [carta.frase, carta.convite])
        expect(texto).toMatch(/\.$/);
      expect(carta.pergunta).toMatch(/\?$/);
    });
    expect(cartaPorId('nao-existe')).toBeNull();
  });

  it('é a mesma o dia inteiro e combina com o tema do dia', () => {
    const manha = painel('2026-12-16T11:00:00Z');
    const carta = cartaDoDia(manha)!;
    expect(cartaDoDia(painel('2026-12-17T02:30:00Z'))).toEqual(carta);
    expect(carta.dia).toBe('2026-12-16');
    expect(carta.carta.tema).toBe(manha.dias[0].dia!.pessoal!.tara.tema);
  });

  it('percorre o baralho no ciclo da Lua, sem sorteio', () => {
    const vistas = Array.from({ length: 28 }, (_, i) => {
      const dia = new Date(Date.UTC(2026, 11, 1 + i, 15)).toISOString();
      return cartaDoDia(painel(dia))!.carta.id;
    });
    expect(new Set(vistas).size).toBeGreaterThan(20);
  });

  it('sem mapa pessoal não há carta', () => {
    const semMapa = montarPainelCelestial(
      perfil,
      new Date('2026-12-16T15:00:00Z'),
      null
    );
    expect(cartaDoDia(semMapa)).toBeNull();
  });
});

describe('pergunta da carta para a Lyra (tarefa 343)', () => {
  it('leva o nome e a pergunta da carta, dentro do limite do chat', () => {
    for (const carta of BARALHO) {
      const pergunta = perguntaParaLyra(carta);
      expect(pergunta).toContain(carta.nome);
      expect(pergunta).toContain(carta.pergunta);
      expect(pergunta.length).toBeLessThanOrEqual(LIMITE_DA_PERGUNTA_DO_PONTO);
      const link = new URL(linkDaPerguntaDaCarta(carta), 'http://x');
      expect(link.pathname).toBe('/chat');
      expect(link.searchParams.get('origem')).toBe('carta');
      expect(link.searchParams.get('pergunta')).toBe(pergunta);
    }
  });
});
