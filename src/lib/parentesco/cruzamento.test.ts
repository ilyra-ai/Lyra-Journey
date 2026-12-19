import { describe, expect, it } from 'vitest';

import { calcularMapaNatal } from '@/lib/astrology/mapa-natal';

import { contatosEntreMapas, cruzarMapas } from './cruzamento';
import { mapaDoParente } from './leitura-do-parente';

// Nascimentos fictícios, só para o teste.
const SAO_PAULO = {
  latitude: -23.5505,
  longitude: -46.6333,
  fuso: 'America/Sao_Paulo',
};
const titular = calcularMapaNatal({
  data: '1990-12-01',
  hora: '10:30',
  ...SAO_PAULO,
});
const parente = calcularMapaNatal({
  data: '1962-05-14',
  hora: '08:15',
  ...SAO_PAULO,
});

describe('cruzamento dos mapas do titular e do parente', () => {
  it('no mesmo mapa todos os pontos se encontram (conjunção exata)', () => {
    const contatos = contatosEntreMapas(titular, titular);
    const sol = contatos.find(
      (c) => c.doTitular === 'sol' && c.doParente === 'sol'
    );
    expect(sol).toMatchObject({ natureza: 'apoio', tema: 'cobranca' });
    expect(sol!.forca).toBeGreaterThan(0.85);
    const marte = contatos.find(
      (c) => c.doTitular === 'marte' && c.doParente === 'marte'
    );
    expect(marte).toMatchObject({ natureza: 'atrito', tema: 'raiva' });
    // Júpiter e Saturno com eles mesmos marcam a geração: ficam de fora.
    expect(
      contatos.some(
        (c) => c.doTitular === c.doParente && c.doTitular === 'jupiter'
      )
    ).toBe(false);
  });

  it('ordena do contato mais forte ao mais fraco', () => {
    const contatos = contatosEntreMapas(titular, parente);
    expect(contatos.length).toBeGreaterThan(0);
    for (let i = 1; i < contatos.length; i++) {
      expect(contatos[i - 1].forca).toBeGreaterThanOrEqual(contatos[i].forca);
    }
  });

  it('sem a hora do parente, a Lua e o Ascendente dele ficam de fora', () => {
    const semHora = mapaDoParente({
      nome: null,
      data: '1962-05-14',
      hora: '08:15',
      cidadeId: null,
    })!;
    expect(semHora.horaConhecida).toBe(false);
    const contatos = contatosEntreMapas(titular, semHora);
    expect(
      contatos.some(
        (c) => c.doParente === 'lua' || c.doParente === 'ascendente'
      )
    ).toBe(false);
    const resultado = cruzarMapas(titular, semHora, 'pai');
    expect(resultado.avisos.join(' ')).toContain('Sem a hora e a cidade');
  });

  it('sem data não há mapa do parente', () => {
    expect(
      mapaDoParente({
        nome: 'Fulano',
        data: null,
        hora: '08:00',
        cidadeId: null,
      })
    ).toBeNull();
  });

  it('entrega no máximo três conflitos e duas forças, sem termos técnicos', () => {
    const resultado = cruzarMapas(titular, parente, 'mae');
    expect(resultado.conflitos.length).toBeLessThanOrEqual(3);
    expect(resultado.forcas.length).toBeLessThanOrEqual(2);
    expect(resultado.resumo.length).toBeGreaterThan(20);
    // O olhar sobre o tipo de laço aparece uma vez, fora dos temas.
    expect(resultado.olharDoVinculo).toContain('pai e mãe');
    for (const tema of resultado.conflitos) {
      expect(tema.freud).toContain('Freud');
      expect(tema.jung).toContain('Jung');
      expect(tema.passos.length).toBeGreaterThan(0);
    }
    const texto = JSON.stringify(resultado);
    for (const tecnico of [
      '°',
      'grau',
      'conjunção',
      'quadratura',
      'oposição',
      'trígono',
      'sextil',
      'Áries',
      'Escorpião',
      'casa ',
      'longitude',
    ]) {
      expect(texto).not.toContain(tecnico);
    }
    expect(resultado.avisos.at(-1)).toContain('substitui terapia');
  });

  it('é determinístico para os mesmos nascimentos', () => {
    expect(cruzarMapas(titular, parente, 'conjuge')).toEqual(
      cruzarMapas(titular, parente, 'conjuge')
    );
  });
});
