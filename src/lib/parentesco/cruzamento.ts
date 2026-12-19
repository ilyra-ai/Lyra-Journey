import type { MapaNatal } from '@/lib/astrology/mapa-natal';
import { ayanamshaVerdadeira, type Graha } from '@/lib/astrology/sideral';
import type { IdDoVinculo } from '@/lib/lyra/vinculos-familiares';

/**
 * Cruzamento do mapa do titular com o de um parente (tarefa 257).
 *
 * A técnica é a sinastria: compara onde estavam o Sol, a Lua, Mercúrio,
 * Vênus, Marte, Júpiter, Saturno e o Ascendente de cada um e procura os
 * contatos fortes entre os dois mapas (mesmo ponto, lados opostos, ângulo de
 * 90°, 120° ou 60°). Os contatos tensos apontam onde a convivência tende a
 * atritar; os harmônicos, onde ela flui. Cada contato cai num tema de
 * convivência (carinho, raiva, cobrança, conversa, espaço para ser quem é).
 *
 * Os ângulos são medidos nas longitudes tropicais (sideral + ayanamsha de
 * cada nascimento), para que a diferença de precessão entre duas datas não
 * desloque os contatos. A tela mostra só os temas, em linguagem simples, com
 * a leitura de Freud e de Jung sobre como lidar com cada um: nunca o mapa do
 * parente, nem graus, signos ou nomes técnicos. É uma leitura simbólica para
 * reflexão, não descreve as pessoas reais nem substitui terapia.
 */

type Ponto =
  | Extract<
      Graha,
      'sol' | 'lua' | 'mercurio' | 'venus' | 'marte' | 'jupiter' | 'saturno'
    >
  | 'ascendente';

const PLANETAS: Ponto[] = [
  'sol',
  'lua',
  'mercurio',
  'venus',
  'marte',
  'jupiter',
  'saturno',
];

type Natureza = 'atrito' | 'apoio';

interface Aspecto {
  angulo: number;
  orbe: number;
  peso: number;
  /** null: depende dos pontos (a conjunção). */
  natureza: Natureza | null;
}

const ASPECTOS: Aspecto[] = [
  { angulo: 0, orbe: 7, peso: 1, natureza: null },
  { angulo: 180, orbe: 7, peso: 0.9, natureza: 'atrito' },
  { angulo: 90, orbe: 6, peso: 0.9, natureza: 'atrito' },
  { angulo: 120, orbe: 6, peso: 0.7, natureza: 'apoio' },
  { angulo: 60, orbe: 4, peso: 0.5, natureza: 'apoio' },
];

export type IdDoTema = 'carinho' | 'raiva' | 'cobranca' | 'conversa' | 'espaco';

export interface Contato {
  doTitular: Ponto;
  doParente: Ponto;
  natureza: Natureza;
  /** Força de 0 a 1 (aspecto mais exato e mais forte pesa mais). */
  forca: number;
  tema: IdDoTema;
}

export interface TemaNoCruzamento {
  id: IdDoTema;
  titulo: string;
  emoji: string;
  /** O que o cruzamento mostra, em linguagem simples. */
  texto: string;
  freud: string;
  jung: string;
  passos: string[];
}

export interface ResultadoDoCruzamento {
  /** Frase de abertura sobre o equilíbrio do vínculo. */
  resumo: string;
  /** O olhar de Freud sobre este tipo de laço, mostrado uma vez. */
  olharDoVinculo: string;
  conflitos: TemaNoCruzamento[];
  forcas: TemaNoCruzamento[];
  /** Limites da leitura em linguagem simples (ex.: hora desconhecida). */
  avisos: string[];
}

function distancia(a: number, b: number) {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/** Longitudes tropicais dos pontos confiáveis do mapa. */
function pontosDoMapa(mapa: MapaNatal): Map<Ponto, number> {
  const ayanamsha = ayanamshaVerdadeira(mapa.nascimentoUtc);
  const pontos = new Map<Ponto, number>();
  for (const planeta of mapa.planetas) {
    const ponto = planeta.graha as Ponto;
    if (!PLANETAS.includes(ponto)) continue;
    // Sem a hora, a Lua anda até ~15° no dia: não serve para contato.
    if (ponto === 'lua' && !mapa.horaConhecida) continue;
    pontos.set(ponto, (planeta.longitude + ayanamsha) % 360);
  }
  if (mapa.lagna) {
    pontos.set('ascendente', (mapa.lagna.longitude + ayanamsha) % 360);
  }
  return pontos;
}

function temaDoPar(a: Ponto, b: Ponto): IdDoTema {
  const par = new Set([a, b]);
  if (par.has('mercurio')) return 'conversa';
  if (par.has('marte')) return par.has('venus') ? 'carinho' : 'raiva';
  if (par.has('saturno')) return par.has('venus') ? 'carinho' : 'cobranca';
  if (par.has('venus') || (a === 'lua' && b === 'lua')) return 'carinho';
  if (a === 'sol' && b === 'sol') return 'cobranca';
  return 'espaco';
}

function naturezaDaConjuncao(a: Ponto, b: Ponto): Natureza {
  const duros: Ponto[] = ['marte', 'saturno'];
  return duros.includes(a) || duros.includes(b) ? 'atrito' : 'apoio';
}

/** Contatos fortes entre os dois mapas, do mais forte ao mais fraco. */
export function contatosEntreMapas(
  titular: MapaNatal,
  parente: MapaNatal
): Contato[] {
  const doTitular = pontosDoMapa(titular);
  const doParente = pontosDoMapa(parente);
  const contatos: Contato[] = [];
  for (const [a, longA] of doTitular) {
    for (const [b, longB] of doParente) {
      // Júpiter com Júpiter e Saturno com Saturno marcam a geração (idades
      // parecidas ou com 12 e 29 anos de diferença), não o vínculo.
      if (a === b && (a === 'jupiter' || a === 'saturno')) continue;
      const d = distancia(longA, longB);
      for (const aspecto of ASPECTOS) {
        const desvio = Math.abs(d - aspecto.angulo);
        if (desvio > aspecto.orbe) continue;
        contatos.push({
          doTitular: a,
          doParente: b,
          natureza: aspecto.natureza ?? naturezaDaConjuncao(a, b),
          forca: aspecto.peso * (1 - desvio / (aspecto.orbe + 1)),
          tema: temaDoPar(a, b),
        });
        break;
      }
    }
  }
  return contatos.sort((x, y) => y.forca - x.forca);
}

type Grupo =
  | 'pais'
  | 'avos'
  | 'irmaos'
  | 'parceiro'
  | 'filhos'
  | 'familia-do-parceiro'
  | 'tios';

const GRUPO: Record<IdDoVinculo, Grupo> = {
  mae: 'pais',
  pai: 'pais',
  'avos-paternos': 'avos',
  'avos-maternos': 'avos',
  'irmaos-mais-novos': 'irmaos',
  'irmaos-mais-velhos': 'irmaos',
  conjuge: 'parceiro',
  filhos: 'filhos',
  netos: 'filhos',
  sogra: 'familia-do-parceiro',
  sogro: 'familia-do-parceiro',
  'tios-maternos': 'tios',
};

/** O olhar de Freud sobre o tipo de laço, somado ao de cada tema. */
const FREUD_DO_GRUPO: Record<Grupo, string> = {
  pais: 'Com pai e mãe, Freud lembrava que os primeiros laços servem de molde para todos os outros: muito do que incomoda hoje começou cedo, quando ainda não havia palavras para isso.',
  avos: 'Com os avós chegam histórias de outra época, que passaram pelos seus pais antes de chegar até você; nem tudo o que pesa nasceu entre vocês dois.',
  irmaos:
    'Entre irmãos, Freud via a disputa pelo carinho e pela atenção dos pais, que muitas vezes continua na vida adulta sem que ninguém perceba.',
  parceiro:
    'Na vida a dois, Freud notava que tendemos a repetir, sem querer, o jeito de amar e de brigar que aprendemos em casa.',
  filhos:
    'Com filhos e netos é comum colocar neles sonhos e medos que são nossos; Freud chamaria isso de passar adiante o que não foi resolvido.',
  'familia-do-parceiro':
    'Com a família de quem você ama entram em jogo lealdades antigas: cada um defende, sem perceber, o jeito da própria casa.',
  tios: 'Com os tios aparecem papéis parecidos com os dos pais, mas com mais liberdade para ser diferente, o que ajuda a enxergar o que vem da família inteira.',
};

interface TextoDoTema {
  titulo: string;
  emoji: string;
  atrito: string;
  apoio: string;
  freud: string;
  jung: string;
  passos: string[];
}

const TEMAS: Record<IdDoTema, TextoDoTema> = {
  carinho: {
    titulo: 'O jeito de dar e receber carinho',
    emoji: '💗',
    atrito:
      'Vocês demonstram afeto de jeitos diferentes. O que para um é cuidado, para o outro pode parecer pouco ou demais, e os dois acabam se sentindo pouco amados sem que ninguém tenha deixado de amar.',
    apoio:
      'Existe uma afinidade natural no jeito de cuidar: um gesto simples de um costuma chegar no outro como carinho de verdade.',
    freud:
      'Freud mostrou que amor e mágoa podem morar juntos na mesma relação. Reconhecer a mágoa, sem culpa, é o que abre espaço para o carinho voltar a circular.',
    jung: 'Jung diria que cada um traz uma imagem interna de como o amor deveria ser. Quando o outro não cabe nessa imagem, vale perguntar: estou vendo a pessoa ou a imagem que eu esperava?',
    passos: [
      'Pergunte, com curiosidade: "o que faz você se sentir cuidado(a)?".',
      'Diga uma vez por semana, em voz alta, algo que você valoriza nessa pessoa.',
      'Quando sentir falta de carinho, peça algo concreto em vez de esperar que o outro adivinhe.',
    ],
  },
  raiva: {
    titulo: 'Impaciência e brigas',
    emoji: '🔥',
    atrito:
      'A energia de vocês se esbarra com facilidade: pequenas coisas viram discussão, e cada um sente que o outro começou.',
    apoio:
      'Quando vocês se juntam por um objetivo, a energia dos dois se soma: é uma dupla que consegue fazer acontecer.',
    freud:
      'Para Freud, a raiva que não é dita não desaparece: ela volta em forma de ironia, distância ou explosões por motivos pequenos. Colocar em palavras o que irrita, com calma, desarma a briga antes que ela comece.',
    jung: 'Jung falava da sombra: o que não aceitamos em nós costuma nos irritar muito no outro. Se algo nessa pessoa tira você do sério, vale olhar se aquilo também existe em você.',
    passos: [
      'Combine uma pausa: quando a voz subir, qualquer um pode pedir dez minutos.',
      'Fale do que você sente ("eu fico chateado quando…") em vez de acusar ("você sempre…").',
      'Gaste a energia juntos em algo prático: uma tarefa, um passeio, um projeto.',
    ],
  },
  cobranca: {
    titulo: 'Cobrança, regras e quem decide',
    emoji: '⚖️',
    atrito:
      'Aparece a sensação de cobrança: alguém se sente vigiado, criticado ou sem voz nas decisões, e a relação vira uma disputa por quem tem razão.',
    apoio:
      'Há respeito e confiança na palavra do outro: vocês conseguem combinar responsabilidades e cumprir o que foi acertado.',
    freud:
      'Freud chamava de "voz interna crítica" aquela parte que nos cobra o tempo todo; muitas vezes ela tem o tom de alguém da família. Perceber de quem é essa voz ajuda a não brigar com a pessoa real como se fosse ela.',
    jung: 'Jung lembrava que crescer é se tornar quem a gente é, e não quem esperam que sejamos. Dá para respeitar a autoridade do outro sem abrir mão do próprio caminho.',
    passos: [
      'Combine as regras em conversa, não no momento da cobrança.',
      'Separe pedido de crítica: "pode fazer isso?" funciona melhor que "você nunca faz".',
      'Reconheça em voz alta quando o outro cumprir o combinado.',
    ],
  },
  conversa: {
    titulo: 'Mal-entendidos na conversa',
    emoji: '💬',
    atrito:
      'Vocês pensam e falam em ritmos diferentes: um ouve crítica onde o outro só quis explicar, e conversas simples terminam em mal-entendido.',
    apoio:
      'A conversa flui: vocês se entendem com poucas palavras e trocam ideias com facilidade.',
    freud:
      'Freud percebeu que, ao falar, dizemos mais do que pretendemos, e ao ouvir escutamos com as nossas feridas. Antes de responder, vale conferir o que o outro quis dizer de verdade.',
    jung: 'Para Jung, cada pessoa tem um jeito de perceber o mundo: uns pelos fatos, outros pelo sentimento, outros pela intuição. Nenhum está errado; são línguas diferentes.',
    passos: [
      'Repita com suas palavras o que entendeu antes de responder: "você quis dizer que…?".',
      'Deixe assuntos difíceis para um momento calmo, não para a pressa ou o cansaço.',
      'Se a conversa travar, escreva: às vezes uma mensagem pensada ajuda mais do que a fala na hora.',
    ],
  },
  espaco: {
    titulo: 'Espaço para ser quem é',
    emoji: '🌿',
    atrito:
      'Um sente que precisa caber no jeito do outro para ser aceito, e isso cansa: cada um quer ser reconhecido como é.',
    apoio:
      'Vocês se reconhecem: um ajuda o outro a crescer e a confiar mais em si.',
    freud:
      'Freud mostrou que muito do que esperamos de alguém vem de expectativas antigas. Quando um parente nos decepciona, às vezes é a expectativa que pede revisão, não a pessoa.',
    jung: 'Jung chamava de individuação o caminho de se tornar inteiro. Num vínculo saudável, cada um pode seguir esse caminho sem deixar de pertencer à família.',
    passos: [
      'Diga ao outro uma qualidade dele que você admira e que é diferente das suas.',
      'Defina, com carinho, um limite que proteja o seu jeito de ser.',
      'Lembre que pertencer à família não exige ser igual a ela.',
    ],
  },
};

export const AVISO_DO_CRUZAMENTO =
  'É uma leitura simbólica dos dois mapas, para reflexão. Não descreve as pessoas reais nem substitui terapia. Se houver violência ou sofrimento intenso, procure ajuda profissional.';

function temaNaTela(id: IdDoTema, natureza: Natureza): TemaNoCruzamento {
  const tema = TEMAS[id];
  return {
    id,
    titulo: tema.titulo,
    emoji: tema.emoji,
    texto: natureza === 'atrito' ? tema.atrito : tema.apoio,
    freud: tema.freud,
    jung: tema.jung,
    passos: natureza === 'atrito' ? tema.passos : tema.passos.slice(1, 2),
  };
}

/**
 * Resultado do cruzamento para a tela: até três temas de conflito e até dois
 * de força, com os limites da leitura.
 */
export function cruzarMapas(
  titular: MapaNatal,
  parente: MapaNatal,
  vinculo: IdDoVinculo
): ResultadoDoCruzamento {
  const contatos = contatosEntreMapas(titular, parente);
  const soma = (natureza: Natureza) => {
    const porTema = new Map<IdDoTema, number>();
    for (const c of contatos) {
      if (c.natureza !== natureza) continue;
      porTema.set(c.tema, (porTema.get(c.tema) ?? 0) + c.forca);
    }
    return [...porTema.entries()]
      .filter(([, total]) => total >= 0.35)
      .sort((a, b) => b[1] - a[1]);
  };
  const grupo = GRUPO[vinculo];
  const atritos = soma('atrito');
  const apoios = soma('apoio');
  const totalAtrito = atritos.reduce((s, [, v]) => s + v, 0);
  const totalApoio = apoios.reduce((s, [, v]) => s + v, 0);

  const resumo =
    !atritos.length && !apoios.length
      ? 'Os dois mapas quase não se tocam: a relação depende mais das escolhas de cada um do que de afinidades ou atritos naturais.'
      : totalAtrito > totalApoio * 1.3
        ? 'O cruzamento mostra mais pontos de atrito do que de apoio. Isso não condena a relação: mostra onde vale ter mais paciência e conversa.'
        : totalApoio > totalAtrito * 1.3
          ? 'O cruzamento mostra mais pontos de apoio do que de atrito: há uma base boa para resolver o que incomoda.'
          : 'O cruzamento mostra apoio e atrito em equilíbrio: a mesma proximidade que aproxima também esbarra.';

  const avisos: string[] = [];
  if (!parente.horaConhecida) {
    avisos.push(
      'Sem a hora e a cidade de nascimento do seu parente, a leitura deixa de fora as emoções do dia a dia (a Lua) e o jeito de se mostrar (o Ascendente). Com elas, o cruzamento fica mais completo.'
    );
  }
  if (!titular.horaConhecida) {
    avisos.push(
      'Sem a sua hora de nascimento, parte do cruzamento fica de fora. Você pode informá-la no seu perfil.'
    );
  }
  avisos.push(AVISO_DO_CRUZAMENTO);

  return {
    resumo,
    olharDoVinculo: FREUD_DO_GRUPO[grupo],
    conflitos: atritos.slice(0, 3).map(([id]) => temaNaTela(id, 'atrito')),
    forcas: apoios.slice(0, 2).map(([id]) => temaNaTela(id, 'apoio')),
    avisos,
  };
}
