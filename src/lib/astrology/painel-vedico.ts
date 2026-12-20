import { Body, Ecliptic, GeoVector, MakeTime } from 'astronomy-engine';

import {
  dignidadeDoGraha,
  grahaClassico,
  GRAHAS_CLASSICOS,
  type GrahaClassico,
  NOME_DA_DIGNIDADE,
  NOME_DA_RELACAO,
  SIGLA_NO_SIGNO,
} from './dignidade';
import { NIVEIS_DO_DASHA } from './dasha-niveis';
import { charaKarakas } from './karakas';
import type { MapaNatal } from './mapa-natal';
import {
  ayanamshaVerdadeira,
  grausMinutosSegundos,
  normalizarGraus,
  posicao,
} from './sideral';
import { calcularVargas } from './vargas';
import { calcularVimshottari } from './vimshottari';

/**
 * Painel védico completo do mapa natal (tarefa 243, a partir do mapa que o
 * usuário trouxe de um software de Jyotish): graus com segundos, velocidade,
 * dignidade, relação com o regente, Chara Karakas, os 16 vargas, os planetas
 * externos e o Vimshottari inteiro (Mahadasha e Antardasha; os níveis finos
 * são divididos na tela com `dasha-niveis.ts`). Rahu e Ketu: nodo verdadeiro.
 */

const EXTERNOS = [
  { planeta: 'urano', nome: 'Urano', corpo: Body.Uranus },
  { planeta: 'netuno', nome: 'Netuno', corpo: Body.Neptune },
  { planeta: 'plutao', nome: 'Plutão', corpo: Body.Pluto },
] as const;

const arredondar = (valor: number, casas: number) =>
  Math.round(valor * 10 ** casas) / 10 ** casas;

function longitudeExterna(corpo: Body, instante: Date) {
  return normalizarGraus(
    Ecliptic(GeoVector(corpo, MakeTime(instante), true)).elon -
      ayanamshaVerdadeira(instante)
  );
}

function velocidadeExterna(corpo: Body, instante: Date) {
  const antes = longitudeExterna(
    corpo,
    new Date(instante.getTime() - 43_200_000)
  );
  const depois = longitudeExterna(
    corpo,
    new Date(instante.getTime() + 43_200_000)
  );
  return normalizarGraus(depois - antes + 180) - 180;
}

/** Urano, Netuno e Plutão siderais: usados na tabela e na roda do Painel. */
export function planetasExternos(mapa: MapaNatal) {
  const signoDoLagna = mapa.lagna?.signo ?? null;
  return EXTERNOS.map(({ planeta, nome, corpo }) => {
    const longitude = longitudeExterna(corpo, mapa.nascimentoUtc);
    const pos = posicao(longitude);
    const velocidade = velocidadeExterna(corpo, mapa.nascimentoUtc);
    return {
      planeta,
      nome,
      indiceDoSigno: pos.signo,
      signo: pos.nomeDoSigno,
      longitude: arredondar(longitude, 4),
      grau: grausMinutosSegundos(pos.grauNoSigno),
      nakshatra: pos.nomeDoNakshatra,
      pada: pos.pada,
      casa:
        signoDoLagna === null
          ? null
          : ((pos.signo - signoDoLagna + 12) % 12) + 1,
      retrogrado: velocidade < 0,
      velocidade: arredondar(velocidade, 4),
    };
  });
}

export function montarPainelVedico(mapa: MapaNatal) {
  const doGraha = Object.fromEntries(
    mapa.planetas.map((p) => [p.graha, p])
  ) as Record<string, (typeof mapa.planetas)[number]>;
  const signos = Object.fromEntries(
    GRAHAS_CLASSICOS.map((g) => [g, doGraha[g].signo])
  ) as Record<GrahaClassico, number>;
  const graus = Object.fromEntries(
    GRAHAS_CLASSICOS.map((g) => [g, doGraha[g].grauNoSigno])
  ) as Record<GrahaClassico, number>;
  const karakas = charaKarakas(graus);
  const karakaDe = new Map(karakas.map((k) => [k.graha, k]));

  const planetas = mapa.planetas.map((p) => {
    const dignidade = grahaClassico(p.graha)
      ? dignidadeDoGraha(p.graha, p.signo, p.grauNoSigno, signos)
      : null;
    const karaka = grahaClassico(p.graha)
      ? (karakaDe.get(p.graha) ?? null)
      : null;
    return {
      graha: p.graha,
      nome: p.nome,
      indiceDoSigno: p.signo,
      signo: p.nomeDoSigno,
      rashi: p.rashi,
      longitude: arredondar(p.longitude, 4),
      grau: grausMinutosSegundos(p.grauNoSigno),
      nakshatra: p.nomeDoNakshatra,
      pada: p.pada,
      casa: p.casa,
      retrogrado: p.retrogrado,
      velocidade: arredondar(p.velocidade, 4),
      dignidade: dignidade
        ? {
            codigo: dignidade.dignidade,
            nome: NOME_DA_DIGNIDADE[dignidade.dignidade],
          }
        : null,
      relacaoComRegente: dignidade?.relacaoComRegente
        ? NOME_DA_RELACAO[dignidade.relacaoComRegente]
        : null,
      noSigno: dignidade
        ? dignidade.relacaoComRegente
          ? {
              codigo: dignidade.relacaoComRegente,
              sigla: SIGLA_NO_SIGNO[dignidade.relacaoComRegente],
              nome: NOME_DA_RELACAO[dignidade.relacaoComRegente],
            }
          : {
              codigo: 'proprio',
              sigla: SIGLA_NO_SIGNO.proprio,
              nome: 'Signo próprio',
            }
        : null,
      karaka: karaka
        ? { sigla: karaka.sigla, nome: karaka.nome, tema: karaka.tema }
        : null,
    };
  });

  // Sem a hora, a Lua natal (e o dasha) não é determinável: o motor não
  // inventa a linha do tempo (as alternativas ficam em `possibilidades`).
  const mahadashas = mapa.horaConhecida
    ? calcularVimshottari(mapa.lua.longitude, mapa.nascimentoUtc)
    : null;

  return {
    versao: 2,
    ayanamsha: 'Lahiri',
    nodo: 'verdadeiro' as const,
    lagna: mapa.lagna
      ? {
          indiceDoSigno: mapa.lagna.signo,
          signo: mapa.lagna.nomeDoSigno,
          rashi: mapa.lagna.rashi,
          longitude: arredondar(mapa.lagna.longitude, 4),
          grau: grausMinutosSegundos(mapa.lagna.grauNoSigno),
          nakshatra: mapa.lagna.nomeDoNakshatra,
          pada: mapa.lagna.pada,
          regente: mapa.lagna.nomeDoRegente,
        }
      : null,
    planetas,
    externos: planetasExternos(mapa),
    karakas: karakas.map((k) => ({
      graha: k.graha,
      nome: doGraha[k.graha].nome,
      sigla: k.sigla,
      karaka: k.nome,
      tema: k.tema,
    })),
    vargas: calcularVargas(
      mapa.lagna?.longitude ?? null,
      mapa.planetas.map((p) => ({ graha: p.graha, longitude: p.longitude }))
    ),
    dasha: mahadashas
      ? {
          niveis: [...NIVEIS_DO_DASHA],
          mahadashas: mahadashas.map((md) => ({
            graha: md.graha,
            nome: md.nome,
            inicio: md.inicio.toISOString(),
            fim: md.fim.toISOString(),
            antardashas: md.antardashas.map((ad) => ({
              graha: ad.graha,
              nome: ad.nome,
              inicio: ad.inicio.toISOString(),
              fim: ad.fim.toISOString(),
            })),
          })),
        }
      : null,
    limites: [
      'Urano, Netuno e Plutão aparecem como referência: não fazem parte do Jyotish clássico e não entram em dignidade, karakas nem dasha.',
      mapa.horaConhecida
        ? 'Lagna, casas e vargas finos (D30 a D60) mudam com poucos minutos de diferença na hora de nascimento.'
        : 'Sem a hora de nascimento não há Lagna, casas nem linha do tempo do dasha; os vargas mostram só os signos dos planetas.',
    ],
  };
}

export type PainelVedicoJson = ReturnType<typeof montarPainelVedico>;
