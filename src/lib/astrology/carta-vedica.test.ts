import { describe, expect, it } from 'vitest';

import { calcularMapaNatal } from './mapa-natal';
import { montarPainelVedico } from './painel-vedico';
import {
  CASAS_DO_NORTE,
  linhasDaCasa,
  ocupantesPorSigno,
  signoDaCasa,
} from './carta-vedica';

// Nascimento fictício, só para o teste.
const mapa = calcularMapaNatal({
  data: '1990-12-01',
  hora: '10:30',
  latitude: -23.5505,
  longitude: -46.6333,
  fuso: 'America/Sao_Paulo',
});
const painel = montarPainelVedico(mapa);
const d1 = painel.vargas.find((v) => v.codigo === 'D1')!;

describe('cartas védicas do norte e do sul da Índia', () => {
  it('põe cada astro no signo do motor, empilhado na ordem tradicional', () => {
    const porSigno = ocupantesPorSigno(d1);
    const total = [...porSigno.values()].reduce((s, l) => s + l.length, 0);
    expect(total).toBe(d1.planetas.length + 1);
    for (const p of d1.planetas) {
      expect(porSigno.get(p.indiceDoSigno)?.map((o) => o.ponto)).toContain(
        p.ponto
      );
    }
    const ordem = [
      'lagna',
      'sol',
      'lua',
      'marte',
      'mercurio',
      'jupiter',
      'venus',
      'saturno',
      'rahu',
      'ketu',
    ];
    for (const lista of porSigno.values()) {
      const indices = lista.map((o) => ordem.indexOf(o.ponto));
      expect(indices).toEqual([...indices].sort((a, b) => a - b));
    }
  });

  it('Rahu e Ketu ficam em signos e casas opostos, iguais ao motor', () => {
    const rahu = d1.planetas.find((p) => p.ponto === 'rahu')!;
    const ketu = d1.planetas.find((p) => p.ponto === 'ketu')!;
    expect((ketu.indiceDoSigno - rahu.indiceDoSigno + 12) % 12).toBe(6);
    const asc = d1.lagna!.indiceDoSigno;
    const casaDe = (signo: number) =>
      CASAS_DO_NORTE.find((c) => signoDaCasa(c.casa, asc) === signo)!.casa;
    expect(casaDe(rahu.indiceDoSigno)).toBe(rahu.casa);
    expect(casaDe(ketu.indiceDoSigno)).toBe(ketu.casa);
    expect(
      Math.abs(casaDe(rahu.indiceDoSigno) - casaDe(ketu.indiceDoSigno))
    ).toBe(6);
  });

  it('no norte a casa 1 é o signo do ascendente e as casas batem com o motor', () => {
    const asc = d1.lagna!.indiceDoSigno;
    expect(signoDaCasa(1, asc)).toBe(asc);
    expect(
      new Set(CASAS_DO_NORTE.map((c) => signoDaCasa(c.casa, asc))).size
    ).toBe(12);
    for (const p of d1.planetas) {
      expect(signoDaCasa(p.casa!, asc)).toBe(p.indiceDoSigno);
    }
  });

  it('mostra o grau inteiro no D1 e agrupa quando não cabe', () => {
    const porSigno = ocupantesPorSigno(
      d1,
      new Map([
        ['sol', 6.59],
        ['lua', 19.1],
      ])
    );
    const sol = [...porSigno.values()].flat().find((o) => o.ponto === 'sol')!;
    expect(sol.grau).toBe(6);
    const muitos = ['a', 'b', 'c', 'd', 'e'].map((sigla) => ({
      ponto: sigla,
      sigla,
      grau: null,
    }));
    expect(linhasDaCasa(muitos, 2)).toEqual(['a b c', 'd e']);
    expect(linhasDaCasa(muitos.slice(0, 2), 2)).toEqual(['a', 'b']);
  });
});
