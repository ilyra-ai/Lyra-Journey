import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { AREA_DO_MAPA, TEMA_DA_AREA } from '@/lib/coach/linguagem-simples';

/**
 * Leitura da manhã (tarefa 262): liga o que a pessoa escreveu à noite ao céu
 * de hoje. É montada aqui, por regras: o relato não vai a nenhum modelo de
 * IA nem a serviço externo.
 */
export interface LeituraDaManha {
  /** Risco à vida: só o cuidado, sem astrologia. */
  apoio: boolean;
  textos: string[];
}

export const MENSAGEM_DE_APOIO =
  'Sinto muito que você esteja passando por isso. Você não precisa enfrentar sem companhia: fale agora com o CVV, pelo 188 (ligação gratuita, 24 horas) ou em cvv.org.br. Em perigo imediato, ligue 192 (SAMU) ou vá a um pronto-socorro.';

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');

const RISCO =
  /suicid|me matar|tirar (a )?(minha )?(propria )?vida|acabar com (a )?minha (propria )?vida|nao (quero|aguento|consigo) (mais )?viver|nao queria (mais )?(viver|estar viv[oa])|(quero|queria|vontade de|pensei em|pensando em) (morrer|sumir para sempre)|melhor mort[oa]|autoles|automutil|me (machucar|cortar|ferir)\b/;

export function indicaRisco(texto: string) {
  return RISCO.test(normalizar(texto));
}

/** Do mais delicado ao mais leve: vale o primeiro assunto encontrado. */
const ASSUNTOS: ReadonlyArray<{ busca: RegExp; abertura: string }> = [
  {
    busca: /\b(luto|faleceu|falecimento|morreu|morte|saudades?|perdi)\b/,
    abertura:
      'Você falou de uma falta ou de uma perda. Isso tem o seu próprio tempo, e hoje não precisa ser resolvido.',
  },
  {
    busca:
      /\b(doente|doenca|dor|dores|hospital|medic[oa]s?|exames?|remedios?)\b/,
    abertura:
      'Você falou de saúde. Trate disso com carinho e, se algo preocupa, procure um profissional.',
  },
  {
    busca:
      /\b(medo|ansios[oa]|ansiedade|preocupad[oa]|preocupacao|preocupacoes|angustia|nervos[oa]|insegur[oa])\b/,
    abertura:
      'Você falou de algo que preocupa. Só de escrever, já ficou um pouco menos preso dentro de você.',
  },
  {
    busca:
      /\b(triste|tristeza|chorei|chorar|sozinh[oa]|solidao|magoad[oa]|magoa|decepcao|decepcionad[oa])\b/,
    abertura:
      'Você falou de algo que doeu. Não precisa ter pressa de ficar bem.',
  },
  {
    busca:
      /\b(raiva|briga|briguei|brigamos|discussao|discuti|discutimos|irritad[oa]|conflito)\b/,
    abertura:
      'Você falou de um atrito. A noite já passou por ele, e hoje dá para olhar de outro lugar.',
  },
  {
    busca:
      /\b(cansad[oa]|cansaco|exaust[oa]|sono|dormir|descanso|descansar|sobrecarregad[oa])\b/,
    abertura: 'Você falou de cansaço. O descanso também faz parte do caminho.',
  },
  {
    busca:
      /\b(dinheiro|contas?|dividas?|salario|pagar|boletos?|gastos?|financeir[oa]s?)\b/,
    abertura:
      'Você falou de dinheiro. Olhar para isso com calma já é uma forma de cuidado.',
  },
  {
    busca:
      /\b(trabalho|trabalhar|trabalhei|chefe|emprego|empresa|reuniao|projetos?|clientes?|carreira)\b/,
    abertura:
      'Você falou de trabalho. Há mais de você do que aquilo que ficou por fazer.',
  },
  {
    busca:
      /\b(mae|pai|filh[oa]s?|irmaos?|irmas?|familia|avos?|net[oa]s?|casa)\b/,
    abertura:
      'Você falou de casa e de família. É onde os laços pedem presença, não perfeição.',
  },
  {
    busca:
      /\b(amor|namorad[oa]|marido|esposa|companheir[oa]|relacionamento|casamento|beijo|paixao)\b/,
    abertura:
      'Você falou de amor. O que é importante para você merece ser dito com simplicidade.',
  },
  {
    busca: /\b(amig[oa]s?|amizades?|conversa|encontro|visita)\b/,
    abertura:
      'Você falou de alguém. Os encontros também contam a sua história.',
  },
  {
    busca: /\b(estudo|estudar|estudei|prova|curso|faculdade|escola|aula)\b/,
    abertura: 'Você falou de estudo. Aprender é um passo de cada vez.',
  },
  {
    busca:
      /\b(feliz|alegria|alegre|grat[oa]|gratidao|agradeco|consegui|orgulho|paz|sorri)\b/,
    abertura: 'Você falou de algo bom. Deixe isso acompanhar o seu dia.',
  },
];

/** Como levar a resposta da noite para o tema de hoje. */
const PASSO_DO_TEMA: Record<string, string> = {
  sensibilidade:
    'Hoje você sente tudo com mais força. Releia o que escreveu com a gentileza que teria com alguém querido.',
  prosperidade:
    'O dia favorece avançar. Escolha um passo concreto ligado ao que você escreveu.',
  obstáculos:
    'O dia pede calma. Não resolva tudo de uma vez: cuide só da primeira parte.',
  'bem-estar':
    'O dia favorece o cuidado. Reserve um momento para o que você escreveu pedir menos de você.',
  resistências:
    'O dia pode trazer resistência. Antes de insistir, pergunte o que é mesmo importante nisso.',
  realização:
    'O dia favorece a constância. Termine uma coisa pequena ligada ao que você escreveu.',
  desgaste:
    'O dia pede descanso. O que você escreveu pode esperar um momento com mais energia.',
  amizade:
    'O dia favorece a companhia. Conte a alguém de confiança um pouco do que você escreveu.',
  'grande apoio':
    'É um dos dias mais favoráveis do seu ciclo. Peça ajuda ou dê o passo que faltava.',
};

export function lerRespostaDaNoite(
  resposta: string,
  hoje: PainelCelestial['dias'][number] | undefined
): LeituraDaManha {
  if (indicaRisco(resposta))
    return { apoio: true, textos: [MENSAGEM_DE_APOIO] };
  const texto = normalizar(resposta);
  const assunto = ASSUNTOS.find(({ busca }) => busca.test(texto));
  const textos = [
    assunto?.abertura ??
      'Obrigada por escrever. O que você colocou em palavras já começou a se mover.',
  ];
  const dia = hoje?.dia;
  const pessoal = dia?.pessoal;
  if (dia && pessoal) {
    const { tema } = pessoal.tara;
    const casa = pessoal.chandra.casa - 1;
    textos.push(
      pessoal.chandra.chandrashtama
        ? 'Hoje a Lua passa pelo ponto mais sensível do seu mapa. Vá com calma e deixe as decisões sobre isso para depois.'
        : `Hoje o tema do seu dia é ${tema} e a área em destaque é ${AREA_DO_MAPA[casa]}: bom para ${TEMA_DA_AREA[casa]}. ${PASSO_DO_TEMA[tema]}`
    );
  } else if (dia) {
    textos.push(
      `Hoje a Lua está em ${dia.signoDaLua}. Releia o que você escreveu e veja o que mudou depois de uma noite de sono.`
    );
  }
  return { apoio: false, textos };
}
