import { describe, expect, it } from 'vitest';

import { subperiodos } from './dasha-niveis';
import {
  dignidadeDoGraha,
  type GrahaClassico,
  relacaoComposta,
  relacaoTemporaria,
  SIGLA_NO_SIGNO,
} from './dignidade';
import { indiceDivisional } from './inovacoes/numerica';
import { charaKarakas } from './karakas';
import { calcularMapaNatal } from './mapa-natal';
import { montarPainelVedico } from './painel-vedico';
import { grausMinutosSegundos } from './sideral';
import { calcularVargas, DIVISOES, signoNoVarga } from './vargas';
import { calcularVimshottari } from './vimshottari';

const ANO = 365.25 * 86_400_000;

describe('dignidade e relação composta (Panchadha Maitri)', () => {
  // Signos de um mapa sintético: Sol, Mercúrio e Saturno em Virgem; Lua e
  // Marte em Escorpião; Júpiter em Libra; Vênus em Leão.
  const signos: Record<GrahaClassico, number> = {
    sol: 5,
    lua: 7,
    marte: 7,
    mercurio: 5,
    jupiter: 6,
    venus: 4,
    saturno: 5,
  };

  it('relação temporária: 2ª, 3ª, 4ª, 10ª, 11ª e 12ª são amigas', () => {
    expect(relacaoTemporaria(0, 1)).toBe('amigo');
    expect(relacaoTemporaria(0, 3)).toBe('amigo');
    expect(relacaoTemporaria(0, 9)).toBe('amigo');
    expect(relacaoTemporaria(0, 11)).toBe('amigo');
    expect(relacaoTemporaria(0, 0)).toBe('inimigo');
    expect(relacaoTemporaria(0, 4)).toBe('inimigo');
    expect(relacaoTemporaria(0, 6)).toBe('inimigo');
  });

  it('a soma natural + temporária', () => {
    expect(relacaoComposta('amigo', 'amigo')).toBe('grande-amigo');
    expect(relacaoComposta('amigo', 'inimigo')).toBe('neutro');
    expect(relacaoComposta('neutro', 'amigo')).toBe('amigo');
    expect(relacaoComposta('neutro', 'inimigo')).toBe('inimigo');
    expect(relacaoComposta('inimigo', 'amigo')).toBe('neutro');
    expect(relacaoComposta('inimigo', 'inimigo')).toBe('grande-inimigo');
  });

  it('confere a precedência e as relações com o regente', () => {
    // Sol em Virgem: Mercúrio é neutro natural e está no mesmo signo
    // (inimigo temporário) → inimigo.
    expect(dignidadeDoGraha('sol', 5, 6.6, signos)).toMatchObject({
      dignidade: 'inimigo',
      regente: 'mercurio',
    });
    // Lua em Escorpião: debilitada; a relação com Marte (mesmo signo) é
    // neutro + inimigo temporário = inimigo.
    expect(dignidadeDoGraha('lua', 7, 19.1, signos)).toMatchObject({
      dignidade: 'debilitado',
      relacaoComRegente: 'inimigo',
    });
    // Marte em Escorpião: signo próprio, sem relação com o regente.
    expect(dignidadeDoGraha('marte', 7, 8.8, signos)).toMatchObject({
      dignidade: 'proprio',
      relacaoComRegente: null,
    });
    // Júpiter em Libra: Vênus é inimiga natural, mas está na 11ª → neutro.
    expect(dignidadeDoGraha('jupiter', 6, 16.5, signos).dignidade).toBe(
      'neutro'
    );
    // Vênus em Leão: Sol inimigo natural na 2ª → neutro.
    expect(dignidadeDoGraha('venus', 4, 25.8, signos).dignidade).toBe('neutro');
    // Saturno em Virgem: Mercúrio amigo natural no mesmo signo → neutro.
    expect(dignidadeDoGraha('saturno', 5, 28.5, signos).dignidade).toBe(
      'neutro'
    );
  });

  it('Lua e Mercúrio: exaltação só antes da faixa de moolatrikona', () => {
    // BPHS cap. 3: Mercúrio exaltado até 15° de Virgem, moolatrikona de 15°
    // a 20° e signo próprio de 20° a 30° (coluna OWN dos softwares).
    expect(dignidadeDoGraha('mercurio', 5, 14.9, signos).dignidade).toBe(
      'exaltado'
    );
    expect(dignidadeDoGraha('mercurio', 5, 17, signos).dignidade).toBe(
      'moolatrikona'
    );
    expect(dignidadeDoGraha('mercurio', 5, 22.95, signos).dignidade).toBe(
      'proprio'
    );
    // Lua exaltada até 3° de Touro; depois, moolatrikona.
    const luaEmTouro = { ...signos, lua: 1 };
    expect(dignidadeDoGraha('lua', 1, 2.4, luaEmTouro).dignidade).toBe(
      'exaltado'
    );
    expect(dignidadeDoGraha('lua', 1, 10, luaEmTouro).dignidade).toBe(
      'moolatrikona'
    );
  });

  it('sigla "no signo" como nos softwares de Jyotish', () => {
    expect(SIGLA_NO_SIGNO.proprio).toBe('OWN');
    expect(SIGLA_NO_SIGNO.inimigo).toBe('ENM');
    expect(SIGLA_NO_SIGNO.neutro).toBe('NTL');
  });

  it('exaltação vem antes de moolatrikona e signo próprio', () => {
    expect(dignidadeDoGraha('mercurio', 5, 10, signos).dignidade).toBe(
      'exaltado'
    );
    expect(
      dignidadeDoGraha('sol', 4, 10, { ...signos, sol: 4 }).dignidade
    ).toBe('moolatrikona');
    expect(
      dignidadeDoGraha('sol', 4, 25, { ...signos, sol: 4 }).dignidade
    ).toBe('proprio');
    expect(dignidadeDoGraha('saturno', 0, 5, signos).dignidade).toBe(
      'debilitado'
    );
  });
});

describe('Chara Karakas (7, Jaimini)', () => {
  it('ordena pelo grau no signo, do maior ao menor', () => {
    const karakas = charaKarakas({
      sol: 6.59,
      lua: 19.1,
      marte: 8.8,
      mercurio: 22.9,
      jupiter: 16.5,
      venus: 25.8,
      saturno: 28.5,
    });
    expect(karakas.map((k) => [k.sigla, k.graha])).toEqual([
      ['AK', 'saturno'],
      ['AmK', 'venus'],
      ['BK', 'mercurio'],
      ['MK', 'lua'],
      ['PK', 'jupiter'],
      ['GK', 'marte'],
      ['DK', 'sol'],
    ]);
  });
});

describe('Shodashavarga (16 vargas de Parāśara)', () => {
  it('D9 e D10 iguais às regras já usadas no app', () => {
    for (let lon = 0.05; lon < 360; lon += 0.37) {
      expect(signoNoVarga(lon, 9)).toBe(indiceDivisional(lon, 9).indice);
      expect(signoNoVarga(lon, 10)).toBe(indiceDivisional(lon, 10).indice);
    }
  });

  it('confere pontos das tabelas clássicas', () => {
    // Hora: 1ª metade de signo ímpar = Leão; de signo par = Câncer.
    expect(signoNoVarga(10, 2)).toBe(4);
    expect(signoNoVarga(40, 2)).toBe(3);
    // Drekkana: 3º terço de Áries = Sagitário.
    expect(signoNoVarga(25, 3)).toBe(8);
    // Trimshamsa: Áries 7° = Aquário (Saturno); Touro 3° = Touro (Vênus).
    expect(signoNoVarga(7, 30)).toBe(10);
    expect(signoNoVarga(33, 30)).toBe(1);
    // Shashtiamsa: Áries 0,6° = 2ª parte = Touro.
    expect(signoNoVarga(0.6, 60)).toBe(1);
    // Saptavimshamsa: Touro (terra) começa em Câncer.
    expect(signoNoVarga(30.1, 27)).toBe(3);
    // Khavedamsa: signo par começa em Libra.
    expect(signoNoVarga(30.1, 40)).toBe(6);
  });

  it('todos os signos ficam entre 0 e 11, inclusive no último grau', () => {
    for (const divisao of DIVISOES) {
      for (const lon of [0, 29.9999999, 59.9999999, 359.9999999]) {
        const indice = signoNoVarga(lon, divisao);
        expect(indice).toBeGreaterThanOrEqual(0);
        expect(indice).toBeLessThanOrEqual(11);
      }
    }
  });

  it('monta casas e vargottama a partir do Lagna do varga', () => {
    const vargas = calcularVargas(100, [{ graha: 'sol', longitude: 10 }]);
    expect(vargas).toHaveLength(16);
    const d1 = vargas[0];
    expect(d1.codigo).toBe('D1');
    expect(d1.lagna?.indiceDoSigno).toBe(3);
    expect(d1.planetas[0]).toMatchObject({ casa: 10, vargottama: true });
    expect(
      calcularVargas(null, [{ graha: 'sol', longitude: 10 }])[5].lagna
    ).toBeNull();
  });
});

describe('níveis do Vimshottari', () => {
  it('nove subperíodos proporcionais, do próprio senhor, sem sobra', () => {
    const inicio = new Date('2000-01-01T00:00:00Z');
    const fim = new Date(inicio.getTime() + 18 * ANO);
    const subs = subperiodos({ graha: 'rahu', inicio, fim });
    expect(subs.map((s) => s.graha)).toEqual([
      'rahu',
      'jupiter',
      'saturno',
      'mercurio',
      'ketu',
      'venus',
      'sol',
      'lua',
      'marte',
    ]);
    // Rahu/Rahu = 18 × 18 / 120 anos = 2,7 anos.
    expect(subs[0].fim.getTime() - subs[0].inicio.getTime()).toBeCloseTo(
      2.7 * ANO,
      -3
    );
    expect(subs[8].fim.getTime()).toBe(fim.getTime());
    for (let i = 1; i < 9; i++) {
      expect(subs[i].inicio.getTime()).toBe(subs[i - 1].fim.getTime());
    }
  });

  it('os 9 Mahadashas cobrem 120 anos e as Antardashas fecham neles', () => {
    const nascimento = new Date('1990-12-01T12:30:00Z');
    const mds = calcularVimshottari(33.796, nascimento);
    const total = mds[8].fim.getTime() - mds[0].inicio.getTime();
    expect(total).toBeCloseTo(120 * ANO, -3);
    for (const md of mds) {
      expect(md.antardashas[0].graha).toBe(md.graha);
      expect(md.antardashas[8].fim.getTime()).toBe(md.fim.getTime());
    }
  });
});

describe('painel védico do mapa natal', () => {
  const mapa = calcularMapaNatal(
    {
      data: '1990-12-01',
      hora: '10:30',
      latitude: -23.5475,
      longitude: -46.6361,
      fuso: 'America/Sao_Paulo',
    },
    new Date('2026-10-12T12:00:00Z')
  );
  const painel = montarPainelVedico(mapa);

  it('graus com segundos, velocidade e nodo verdadeiro', () => {
    expect(painel.nodo).toBe('verdadeiro');
    const lua = painel.planetas.find((p) => p.graha === 'lua');
    // Lua 33,796° no Swiss Ephemeris (Touro 3°47'46"); o motor fica a menos
    // de 0,02° (≈ 1'12") disso.
    expect(lua?.grau).toMatch(/^3°4[6-8]'\d{2}"$/);
    expect(lua?.velocidade).toBeGreaterThan(15);
    expect(painel.lagna?.grau).toMatch(/^13°\d{2}'\d{2}"$/);
    const rahu = painel.planetas.find((p) => p.graha === 'rahu');
    expect(rahu?.dignidade).toBeNull();
    expect(rahu?.karaka).toBeNull();
  });

  it('sete karakas, um por graha clássico', () => {
    expect(painel.karakas).toHaveLength(7);
    expect(new Set(painel.karakas.map((k) => k.graha)).size).toBe(7);
    const comKaraka = painel.planetas.filter((p) => p.karaka);
    expect(comKaraka).toHaveLength(7);
  });

  it('16 vargas, externos e o Vimshottari inteiro', () => {
    expect(painel.vargas.map((v) => v.codigo)).toEqual(
      DIVISOES.map((d) => `D${d}`)
    );
    expect(painel.externos.map((e) => e.planeta)).toEqual([
      'urano',
      'netuno',
      'plutao',
    ]);
    expect(painel.dasha?.mahadashas).toHaveLength(9);
    expect(painel.dasha?.mahadashas[0].antardashas).toHaveLength(9);
    expect(painel.dasha?.niveis[0]).toBe('Mahadasha');
  });

  it('sem hora: sem Lagna nem dasha, vargas sem casas', () => {
    const semHora = montarPainelVedico(
      calcularMapaNatal({
        data: '1985-07-15',
        hora: null,
        latitude: 28.6519,
        longitude: 77.2315,
        fuso: 'Asia/Kolkata',
      })
    );
    expect(semHora.lagna).toBeNull();
    expect(semHora.dasha).toBeNull();
    expect(semHora.vargas[0].planetas.every((p) => p.casa === null)).toBe(true);
  });
});

describe('graus, minutos e segundos', () => {
  it('arredonda os segundos e propaga', () => {
    expect(grausMinutosSegundos(28.3231)).toBe('28°19\'23"');
    expect(grausMinutosSegundos(6.99999)).toBe('7°00\'00"');
    expect(grausMinutosSegundos(0)).toBe('0°00\'00"');
  });
});
