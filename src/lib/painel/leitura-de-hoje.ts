import { faseDaLua } from '@/lib/astrology/fase-da-lua';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { NAKSHATRAS, SIGNOS } from '@/lib/astrology/sideral';
import { NAKSHATRA_INFO, NATUREZA } from '@/lib/coach/conhecimento';
import { GRAHA_INFO, grahaPorNome } from '@/lib/coach/leitura-conhecimento';
import {
  AREA_DO_MAPA,
  CLIMA_DA_NATUREZA,
  TEMA_DA_AREA,
} from '@/lib/coach/linguagem-simples';

/**
 * Leitura de hoje no painel (tarefa 258): dicas, possíveis conflitos, o que
 * fazer e o que evitar, a partir da Lua do dia sobre o mapa da pessoa. É
 * refeita a cada acesso, com a hora de agora: os horários que já passaram
 * saem da lista e a troca de clima da Lua entra quando acontece. De amanhã
 * vai só um resumo leve; a leitura completa fica para quem voltar.
 */
export interface LeituraDeHoje {
  data: string;
  titulo: string;
  /** Tema do dia, para a ilustração; null sem mapa pessoal. */
  tema: string | null;
  resumo: string;
  /**
   * Por que o dia é assim para esta pessoa (tarefa 311): frases tiradas do
   * mapa dela, nunca genéricas. Vazio sem mapa natal.
   */
  paraVoce: string[];
  dicas: string[];
  conflitos: string[];
  fazer: string[];
  evitar: string[];
  /**
   * Prévia de amanhã: o resumo e, com o mapa, detalhes pessoais (tarefa
   * 378). Os conselhos de fazer e evitar continuam só no próprio dia.
   */
  amanha: { data: string; resumo: string; detalhes: string[] } | null;
}

type DiaDoPainel = NonNullable<PainelCelestial['dias'][number]['dia']>;

/** Conselho prático de cada tema do dia, separado em fazer e evitar. */
const POR_TEMA: Record<
  string,
  { fazer: string; evitar?: string; conflito?: string }
> = {
  sensibilidade: {
    fazer: 'Cuide do corpo e das emoções: hoje você sente tudo com mais força.',
    conflito:
      'Uma crítica pequena pode parecer maior do que é. Respire antes de responder.',
  },
  prosperidade: { fazer: 'Dê um passo concreto em uma meta sua.' },
  obstáculos: {
    fazer: 'Vá por partes e confira os detalhes duas vezes.',
    evitar: 'Exageros e riscos desnecessários.',
    conflito: 'Imprevistos podem testar sua paciência com quem está por perto.',
  },
  'bem-estar': { fazer: 'Capriche na rotina e nos cuidados com você.' },
  resistências: {
    fazer: 'Escolha suas batalhas e poupe energia.',
    evitar: 'Insistir com quem não quer conversar agora.',
    conflito:
      'Pode haver resistência às suas ideias. Escute antes de insistir.',
  },
  realização: { fazer: 'Use a disciplina do dia para terminar o que começou.' },
  desgaste: {
    fazer: 'Priorize o descanso e deixe espaço livre na agenda.',
    evitar: 'Decisões grandes: deixe para um dia mais leve.',
    conflito: 'O cansaço pode virar irritação. Avise quando precisar de pausa.',
  },
  amizade: { fazer: 'Procure alguém querido: o dia é bom para encontros.' },
  'grande apoio': {
    fazer:
      'Aproveite: é um dos dias mais favoráveis do seu ciclo. Peça o que precisa.',
  },
};

/** Onde o atrito pode aparecer, pela área do mapa em que a Lua está hoje. */
const CONFLITO_DA_AREA: readonly string[] = [
  'Você pode reagir rápido demais ao que os outros dizem.',
  'Palavras apressadas e assuntos de dinheiro podem gerar atrito.',
  'A pressa de resolver tudo pode soar como impaciência.',
  'Assuntos de casa e de família podem mexer com você.',
  'Cobrança demais, sua ou dos outros, pode tirar a leveza do dia.',
  'Pequenas disputas no trabalho ou na rotina podem aparecer.',
  'Nas parcerias, cada um pode querer ir para um lado: combine antes.',
  'A Lua passa pelo ponto mais sensível do seu mapa: adie confrontos.',
  'Opiniões diferentes podem virar debate. Nem todo debate precisa de vencedor.',
  'A cobrança no trabalho pode subir o tom das conversas.',
  'Expectativas altas com amigos podem trazer uma decepção pequena.',
  'A vontade de ficar em silêncio pode ser lida como distância.',
];

function comMaiuscula(texto: string) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

/** A Lua muda de clima durante o dia; vale o clima do momento do acesso. */
function ceuAgora(dia: DiaDoPainel, agora: Date) {
  const mudou = new Date(dia.nakshatra.terminaEm) <= agora;
  const inicial = NAKSHATRAS.indexOf(
    dia.nakshatra.nome as (typeof NAKSHATRAS)[number]
  );
  const indice = (inicial + (mudou ? 1 : 0)) % NAKSHATRAS.length;
  const natureza = NAKSHATRA_INFO[indice].natureza;
  return {
    natureza,
    tara:
      (mudou ? dia.pessoal?.taraDepois : dia.pessoal?.tara) ??
      dia.pessoal?.tara ??
      null,
    depois: mudou ? null : (dia.pessoal?.taraDepois ?? null),
  };
}

const USO_DO_TRECHO: Record<string, string> = {
  Amrit: 'começar algo',
  Shubh: 'decidir',
  Labh: 'trabalhar e estudar',
};
const MINUTOS_MINIMOS = 20;

/** Próximo trecho favorável do dia, sem cruzar com o horário de pausa. */
function proximoBomHorario(dia: DiaDoPainel, agora: Date) {
  const pausa = dia.rahuKalam;
  const trecho = dia.choghadiya.dia.find(
    (item) =>
      Object.hasOwn(USO_DO_TRECHO, item.nome) &&
      new Date(item.fim).getTime() - agora.getTime() >
        MINUTOS_MINIMOS * 60_000 &&
      !(item.inicio < pausa.fim && item.fim > pausa.inicio)
  );
  if (!trecho) return null;
  const uso = USO_DO_TRECHO[trecho.nome];
  const [inicio, fim] = trecho.horario.split('–');
  return new Date(trecho.inicio) <= agora
    ? `Agora é um bom momento para ${uso}, até as ${fim}.`
    : `Bom horário para ${uso}: das ${inicio} às ${fim}.`;
}

type MapaDoPainel = NonNullable<PainelCelestial['mapa']>;
type TaraDoDia = NonNullable<DiaDoPainel['pessoal']>['tara'];

/**
 * O dia lido no mapa da pessoa (tarefa 311): a área da vida por onde a Lua
 * passa, contada do ascendente; os planetas de nascimento que ela toca; e o
 * tom que o dia ganha com a Lua natal. Só entra o que o mapa sustenta.
 */
function lerParaVoce(
  mapa: MapaDoPainel | null,
  dia: DiaDoPainel,
  tara: TaraDoDia | null
): string[] {
  if (!mapa) return [];
  const frases: string[] = [];
  const signoDaLua = SIGNOS.indexOf(dia.signoDaLua as (typeof SIGNOS)[number]);
  if (mapa.lagna && signoDaLua >= 0) {
    const casa = ((signoDaLua - mapa.lagna.indiceDoSigno + 12) % 12) + 1;
    frases.push(
      `No seu mapa, a Lua de hoje passa pela área de ${AREA_DO_MAPA[casa - 1]} (casa ${casa}, contada do seu ascendente em ${mapa.lagna.signo}): é um dia que favorece ${TEMA_DA_AREA[casa - 1]}.`
    );
  }
  const tocados = mapa.planetas.filter(
    (p) =>
      p.signo === dia.signoDaLua &&
      p.graha !== 'rahu' &&
      p.graha !== 'ketu' &&
      p.graha !== 'lua'
  );
  if (mapa.lua.signo === dia.signoDaLua) {
    frases.push(
      `A Lua volta hoje a ${dia.signoDaLua}, o signo em que estava quando você nasceu: as emoções ficam mais à flor da pele, então reserve um tempo só seu.`
    );
  } else if (tocados.length) {
    const nomes = tocados.map((p) => GRAHA_INFO[p.graha].nome);
    const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(
      nomes
    );
    const temas = tocados.map((p) => GRAHA_INFO[p.graha].tema).join('; ');
    frases.push(
      `Ela passa por ${dia.signoDaLua}, onde ${tocados.length > 1 ? 'estão' : 'está'} ${tocados.length > 1 ? 'os seus' : 'o seu'} ${lista} de nascimento: ${temas} ${tocados.length > 1 ? 'ficam' : 'fica'} em evidência hoje.`
    );
  }
  if (tara) {
    frases.push(
      `Junto da sua Lua de nascimento em ${mapa.lua.signo}, o dia ganha o tom de ${tara.tema}: ${tara.conselho}.`
    );
  }
  return frases;
}

function resumoDeAmanha(
  proximo: PainelCelestial['dias'][number] | undefined,
  mapa: MapaDoPainel | null
) {
  if (!proximo?.dia) return null;
  const { dia } = proximo;
  const lua = `Amanhã a Lua estará em ${dia.signoDaLua}`;
  const resumo = !dia.pessoal
    ? `${lua}, com um novo clima para o dia.`
    : dia.pessoal.chandra.chandrashtama
      ? `${lua} e o dia pede calma.`
      : `${lua} e o tema do seu dia será ${dia.pessoal.tara.tema}.`;
  return { data: proximo.data, resumo, detalhes: detalhesDeAmanha(mapa, dia) };
}

/**
 * O que amanhã traz para o mapa da pessoa (tarefa 378): a área da vida por
 * onde a Lua passa, os planetas de nascimento que ela toca, a fase e o
 * sentido do tema. Sem mapa, nada pessoal é inventado.
 */
function detalhesDeAmanha(mapa: MapaDoPainel | null, dia: DiaDoPainel) {
  const detalhes: string[] = [];
  const signoDaLua = SIGNOS.indexOf(dia.signoDaLua as (typeof SIGNOS)[number]);
  if (mapa?.lagna && signoDaLua >= 0) {
    const casa = ((signoDaLua - mapa.lagna.indiceDoSigno + 12) % 12) + 1;
    detalhes.push(
      `🏠 A Lua entra na sua casa ${casa}, a área de ${AREA_DO_MAPA[casa - 1]}: um dia para ${TEMA_DA_AREA[casa - 1]}.`
    );
  }
  const tocados = (mapa?.planetas ?? []).filter(
    (p) =>
      p.signo === dia.signoDaLua &&
      p.graha !== 'rahu' &&
      p.graha !== 'ketu' &&
      p.graha !== 'lua'
  );
  if (tocados.length)
    detalhes.push(
      `🪐 Ela passa sobre ${tocados.length > 1 ? 'os seus planetas' : 'o seu planeta'} de nascimento em ${dia.signoDaLua} (${new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(tocados.map((p) => GRAHA_INFO[p.graha].nome))}), o que deixa esse tema mais sensível.`
    );
  detalhes.push(
    `🌙 Lua ${faseDaLua(dia.tithi).toLocaleLowerCase('pt-BR')}${dia.pessoal ? `, e o tema ${dia.pessoal.tara.tema} pede: ${dia.pessoal.tara.conselho}` : ''}.`
  );
  if (dia.pessoal?.chandra.chandrashtama)
    detalhes.push(
      '⚠️ É o dia mais delicado do mês para a sua Lua de nascimento: guarde as decisões grandes para depois.'
    );
  return detalhes;
}

export function lerHoje(
  painel: PainelCelestial,
  agora = new Date()
): LeituraDeHoje | null {
  const [hoje, proximo] = painel.dias;
  if (!hoje?.dia) return null;
  const { dia } = hoje;
  const { natureza, tara, depois } = ceuAgora(dia, agora);
  const clima = CLIMA_DA_NATUREZA[natureza].clima;
  const sentido = NATUREZA[natureza];
  const chandra = dia.pessoal?.chandra ?? null;
  const doTema = tara ? POR_TEMA[tara.tema] : null;
  const pausa = dia.rahuKalam;
  const fase = painel.mapa?.dasha
    ? // O painel guarda "Lua (Chandra)"; o motor conhece "Lua".
      grahaPorNome(painel.mapa.dasha.antardasha.nome.split(' (')[0])
    : null;

  const dicas = [
    proximoBomHorario(dia, agora),
    fase ? `Na sua fase de vida, vale dar atenção a ${fase.tema}.` : null,
    depois && depois.tema !== tara?.tema
      ? `A partir das ${depois.aPartirDe}, o clima muda e o tema passa a ser ${depois.tema}.`
      : null,
  ];
  const conflitos = [
    chandra ? CONFLITO_DA_AREA[chandra.casa - 1] : null,
    doTema?.conflito ?? null,
    natureza === 'ugra' || natureza === 'tikshna'
      ? `O clima ${clima} deixa as conversas mais diretas. Escolha bem as palavras.`
      : null,
  ];
  const fazer = [
    doTema?.fazer ?? null,
    `O clima do dia ajuda a ${CLIMA_DA_NATUREZA[natureza].curto}.`,
    chandra && !chandra.chandrashtama
      ? `A área em destaque é ${AREA_DO_MAPA[chandra.casa - 1]}: bom para ${TEMA_DA_AREA[chandra.casa - 1]}.`
      : null,
  ];
  const evitar = [
    chandra?.chandrashtama
      ? 'Confrontos, riscos e decisões por impulso.'
      : null,
    doTema?.evitar ?? null,
    `${comMaiuscula(sentido.evite)}.`,
    new Date(pausa.fim) > agora
      ? `Começar algo importante das ${pausa.horario.replace('–', ' às ')}.`
      : null,
  ];
  const limpar = (itens: Array<string | null>) =>
    itens.filter((item): item is string => item !== null);

  return {
    data: hoje.data,
    tema: tara?.tema ?? null,
    titulo: chandra?.chandrashtama
      ? 'Hoje é dia de ir com calma'
      : tara
        ? `Hoje é dia de ${tara.tema}`
        : `Hoje o clima é ${clima}`,
    resumo: `Lua ${faseDaLua(dia.tithi).toLocaleLowerCase('pt-BR')} em ${dia.signoDaLua}, em um dia de clima ${clima}.`,
    paraVoce: lerParaVoce(painel.mapa, dia, tara),
    dicas: limpar(dicas),
    conflitos: conflitos.some(Boolean)
      ? limpar(conflitos)
      : ['Nenhum ponto de atrito em destaque. Mantenha a gentileza.'],
    fazer: limpar(fazer),
    evitar: limpar(evitar),
    amanha: resumoDeAmanha(proximo, painel.mapa),
  };
}
