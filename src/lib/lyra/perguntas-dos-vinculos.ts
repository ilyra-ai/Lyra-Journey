import type { MapaNatal } from '@/lib/astrology/mapa-natal';
import { PERGUNTAS_DE_PARENTESCO } from '@/lib/site-page-config/perguntas-de-parentesco';

import { normalizar } from './texto';
import {
  type IdDoVinculo,
  type LeituraDoVinculo,
  lerVinculosFamiliares,
  type PesosDosVinculos,
  ponderarVinculos,
} from './vinculos-familiares';

/**
 * Perguntas sobre parentes no chat (tarefa 265): reconhece de quem a pessoa
 * fala e responde com a leitura simbólica dos vínculos, a mesma da tela
 * Parentesco. Sem modelo de IA.
 */

export type AlvoDaPergunta =
  | { tipo: 'vinculos'; ids: IdDoVinculo[] }
  | { tipo: 'familia' }
  | { tipo: 'sem-regra'; parente: string };

const POSSE = '(?:meus?|minhas?|uma?)';

/** Do mais específico para o mais geral: vale o primeiro que casar. */
const PARENTES: ReadonlyArray<readonly [RegExp, readonly IdDoVinculo[]]> = [
  [/\bavos? matern[oa]s?\b/, ['avos-maternos']],
  [/\bavos? patern[oa]s?\b/, ['avos-paternos']],
  [new RegExp(`\\b${POSSE} avos?\\b`), ['avos-maternos', 'avos-paternos']],
  [/\bti[oa]s? matern[oa]s?\b/, ['tios-maternos']],
  [/\b(irma|irmao|irmas|irmaos) (mais nov|cacula)/, ['irmaos-mais-novos']],
  [/\b(irma|irmao|irmas|irmaos) mais velh/, ['irmaos-mais-velhos']],
  [
    new RegExp(`\\b${POSSE} (irma|irmao|irmas|irmaos)\\b`),
    ['irmaos-mais-velhos', 'irmaos-mais-novos'],
  ],
  [new RegExp(`\\b${POSSE} sogra\\b`), ['sogra']],
  [new RegExp(`\\b${POSSE} sogro\\b`), ['sogro']],
  [new RegExp(`\\b${POSSE} sogros\\b`), ['sogra', 'sogro']],
  [new RegExp(`\\b${POSSE} net[oa]s?\\b`), ['netos']],
  [new RegExp(`\\b${POSSE} filh[oa]s?\\b`), ['filhos']],
  [
    new RegExp(
      `\\b${POSSE} (par|conjuge|marido|esposa|mulher|companheir[oa]|parceir[oa]|namorad[oa]|noiv[oa])\\b`
    ),
    ['conjuge'],
  ],
  [new RegExp(`\\b${POSSE} mae\\b`), ['mae']],
  [new RegExp(`\\b${POSSE} pai\\b`), ['pai']],
  [new RegExp(`\\b${POSSE} pais\\b`), ['mae', 'pai']],
];

/** A tradição não dá regra fixa para estes parentes. */
const SEM_REGRA =
  /\b(?:meus?|minhas?) (prim[oa]s?)\b|\b(ti[oa]s? patern[oa]s?)\b/;

/** A pessoa quer a leitura simbólica, e não falar de um fato da vida. */
const PEDE_LEITURA =
  /\b(mapa|vinculos?|lacos?|parentesco|herdei|heranca|puxei|signo|astrologia|jyotish|vedic[oa]|tradicao)\b/;

/**
 * Saúde, perda e violência pedem escuta e ajuda de verdade: nunca uma leitura
 * simbólica no lugar.
 */
const ASSUNTO_SERIO =
  /\b(doente|doencas?|hospital|internad[oa]|cancer|depress\w*|suicid\w*|remedios?|medic[oa]s?|morreu|morrer|morte|faleceu|falecid[oa]|luto|perdi|bateu?|batem|agred\w*|agress\w*|violen\w*|abus\w*|ameac\w*|medo)\b/;

const PERGUNTAS_PRONTAS = new Set(PERGUNTAS_DE_PARENTESCO.map(normalizar));

export function alvoDaPergunta(pergunta: string): AlvoDaPergunta | null {
  const texto = normalizar(pergunta);
  if (ASSUNTO_SERIO.test(texto)) return null;
  if (!PERGUNTAS_PRONTAS.has(texto) && !PEDE_LEITURA.test(texto)) return null;
  const semRegra = SEM_REGRA.exec(texto);
  if (semRegra)
    return { tipo: 'sem-regra', parente: semRegra[1] ?? semRegra[2] };
  for (const [padrao, ids] of PARENTES) {
    if (padrao.test(texto)) return { tipo: 'vinculos', ids: [...ids] };
  }
  return /\b(familia|familiares|parentes|parentesco)\b/.test(texto)
    ? { tipo: 'familia' }
    : null;
}

const EMOJI_DO_TOM = { apoio: '🌿', equilibrio: '⚖️', atrito: '🔎' } as const;

/** Título em negrito e lista; cada bloco é separado por uma linha em branco. */
function lista(titulo: string, itens: readonly string[]) {
  return itens.length
    ? [`**${titulo}**\n\n${itens.map((item) => `- ${item}`).join('\n')}`]
    : [];
}

function blocosDoVinculo(vinculo: LeituraDoVinculo) {
  return [
    `**${EMOJI_DO_TOM[vinculo.tom]} ${vinculo.nome}**`,
    vinculo.resumo,
    ...lista('O que fortalece', vinculo.apoios),
    ...lista('O que pede atenção', vinculo.atritos),
    ...lista('Para olhar com calma', vinculo.reflexoes),
  ];
}

const saldo = (v: LeituraDoVinculo) => v.apoios.length - v.atritos.length;

export function responderSobreVinculos(
  alvo: AlvoDaPergunta,
  mapa: MapaNatal,
  nome?: string | null,
  pesos: PesosDosVinculos = {}
): { assunto: string; texto: string } {
  const abertura = nome ? `${nome}, ` : '';
  if (alvo.tipo === 'sem-regra') {
    return {
      assunto: 'vinculo-sem-regra',
      texto: `${abertura}para ${alvo.parente} a tradição não tem uma regra fixa no mapa, e prefiro não inventar. Posso ler com você mãe, pai, irmãos, avós, tios maternos, par, filhos, sogros e netos.`,
    };
  }
  const doMapa = lerVinculosFamiliares(mapa);
  if (!doMapa) {
    return {
      assunto: 'vinculo-indisponivel',
      texto: `${abertura}para ler os seus vínculos eu preciso da hora do seu nascimento: sem ela, a Lua pode estar em dois signos no seu dia, e cada um daria uma leitura diferente. Complete a hora no seu perfil.`,
    };
  }
  const leitura = ponderarVinculos(doMapa, pesos);
  const convite =
    'Quer ir mais fundo? Em Parentesco você vê este laço por inteiro e pode juntar os dados da pessoa para cruzar os dois mapas.';
  if (alvo.tipo === 'familia') {
    const ordenados = [...leitura.vinculos].sort((a, b) => saldo(b) - saldo(a));
    const apoio = ordenados[0];
    // O que a pessoa diz que pesa vale mais que o mapa; o que ela diz que
    // não pesa nunca volta como ponto de atenção.
    const atencao =
      ordenados.find((v) => v.pesa === 'sim') ??
      ordenados.filter((v) => v.pesa !== 'nao' && v.atritos.length).at(-1);
    return {
      assunto: 'vinculo-familia',
      texto: [
        `${abertura}olhei os seus ${leitura.vinculos.length} vínculos no mapa${atencao ? ', e dois se destacam' : ''}.`,
        ...lista(`🌿 Onde aparece mais apoio: ${apoio.nome}`, apoio.apoios),
        `Este laço fala de ${apoio.tema}.`,
        ...(atencao
          ? [
              ...lista(
                `🔎 ${atencao.pesa === 'sim' ? 'Onde vale mais atenção' : 'Onde o mapa pede mais atenção'}: ${atencao.nome}`,
                [
                  ...(atencao.pesa === 'sim'
                    ? ['Você disse que este vínculo pesa hoje.']
                    : []),
                  ...atencao.atritos,
                ]
              ),
              `Este laço fala de ${atencao.tema}.`,
            ]
          : ['Pelo que você me contou, nenhum vínculo pede atenção agora.']),
        ...lista('Para olhar com calma', [(atencao ?? apoio).reflexoes[0]]),
        convite,
        leitura.limite,
      ].join('\n\n'),
    };
  }
  const lidos = alvo.ids.map((id) =>
    leitura.vinculos.find((vinculo) => vinculo.id === id)!
  );
  return {
    assunto: `vinculo-${alvo.ids.join('-e-')}`,
    texto: [
      `${abertura}essa pergunta toca em algo importante. Veja o que o seu mapa mostra.`,
      ...lidos.flatMap(blocosDoVinculo),
      convite,
      leitura.limite,
      `Fonte: ${lidos.map((v) => v.origem).join(' ')}`,
    ].join('\n\n'),
  };
}
