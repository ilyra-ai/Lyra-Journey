import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { calcularMapaNatal } from '@/lib/astrology/mapa-natal';
import { planetasExternos } from '@/lib/astrology/painel-vedico';
import { mapaParaJson } from '@/lib/astrology/serializacao';
import {
  ayanamshaLahiri,
  longitudeDoNodoVerdadeiro,
} from '@/lib/astrology/sideral';
import { lerMapaComoLyra } from '@/lib/lyra/leitura-do-mapa';
import { SA_MINIMO, tetoDoMomento } from '@/lib/lyra/score-de-acao';

import {
  MapaQuanticoDaPessoa,
  MapaSamadhiDaPessoa,
  MapaVedicoDaPessoa,
} from './MapasDaPessoa';

// Fora do Next, as imagens importadas são só o endereço, sem tamanho.
vi.mock('next/image', () => ({ default: () => null }));

/** Nascimento fictício. */
const nascimento = {
  data: '1990-12-01',
  latitude: -23.5475,
  longitude: -46.6361,
  fuso: 'America/Sao_Paulo',
};
const agora = new Date('2026-12-20T12:00:00Z');
const natal = (hora: string | null) =>
  calcularMapaNatal({ ...nascimento, hora }, agora);

describe('Mapas da pessoa no cartão do Painel (tarefa 306)', () => {
  it('a roda védica traz astros, ascendente e graus do motor', () => {
    const base = natal('10:30');
    const mapa = mapaParaJson(base);
    const html = renderToStaticMarkup(
      createElement(MapaVedicoDaPessoa, {
        mapa,
        externos: planetasExternos(base),
      })
    );
    expect(html).toContain(`ascendente em ${mapa.lagna!.signo}`);
    for (const p of mapa.planetas) {
      // O apóstrofo dos minutos vira entidade no HTML.
      expect(html.replaceAll('&#x27;', "'")).toContain(
        `${p.nome.split(' (')[0]} em ${p.signo} ${p.grau}`
      );
    }
    // Nove grahas, três externos e o ascendente.
    expect(html.match(/data-claro=/g)).toHaveLength(13);
    expect(html).toContain('nodo verdadeiro');
  });

  it('Rahu da roda é o do nodo verdadeiro, oposto a Ketu', () => {
    const base = natal('10:30');
    const { planetas } = mapaParaJson(base);
    const rahu = planetas.find((p) => p.graha === 'rahu')!.longitude;
    const ketu = planetas.find((p) => p.graha === 'ketu')!.longitude;
    const verdadeiro =
      longitudeDoNodoVerdadeiro(base.nascimentoUtc) -
      ayanamshaLahiri(base.nascimentoUtc);
    expect(rahu).toBeCloseTo((verdadeiro + 360) % 360, 1);
    expect((ketu - rahu + 360) % 360).toBeCloseTo(180, 1);
  });

  it('sem a hora, não marca o ascendente e diz o que falta', () => {
    const base = natal(null);
    const html = renderToStaticMarkup(
      createElement(MapaVedicoDaPessoa, {
        mapa: mapaParaJson(base),
        externos: planetasExternos(base),
      })
    );
    expect(html.match(/data-claro=/g)).toHaveLength(12);
    expect(html).not.toContain('Ascendente (L)');
    expect(html).toContain('Sem a hora de nascimento');
  });

  it('o desenho do Samādhi usa os mesmos dados do texto da leitura', () => {
    for (const hora of ['03:00', '10:30', null]) {
      const mapa = natal(hora);
      const { samadhi } = lerMapaComoLyra(mapa);
      const { contagem, dominantes } = samadhi.elementos;
      expect(Object.values(contagem).reduce((a, b) => a + b, 0)).toBe(
        mapa.lagna ? 10 : 9
      );
      expect(samadhi.terrestre).toContain(
        `Fogo ${contagem.fogo}, Terra ${contagem.terra}, Ar ${contagem.ar}, Água ${contagem.agua}`
      );
      const html = renderToStaticMarkup(
        createElement(MapaSamadhiDaPessoa, {
          mapa: mapaParaJson(mapa),
          samadhi,
        })
      );
      expect(html.match(/data-dominante="true"/g)).toHaveLength(
        dominantes.length
      );
    }
  });

  it('o Quântico não mostra Score antes de a pessoa responder', () => {
    const html = renderToStaticMarkup(
      createElement(MapaQuanticoDaPessoa, {
        mapa: mapaParaJson(natal('10:30')),
      })
    );
    expect(html).toContain('agora?');
    expect(html).not.toContain('de 100');
    expect(html.match(/type="range"/g)).toHaveLength(3);
  });

  it('o teto do momento é o Score de uma ação totalmente alinhada', () => {
    expect(tetoDoMomento({ energia: 6, pressao: 4, minutos: 20 })).toBe(68);
    expect(tetoDoMomento({ energia: 10, pressao: 0, minutos: 60 })).toBe(100);
    expect(tetoDoMomento({ energia: 2, pressao: 9, minutos: 5 })).toBeLessThan(
      SA_MINIMO
    );
  });
});
