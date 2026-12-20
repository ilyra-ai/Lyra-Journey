import type { PlanetaTropical } from '@/lib/astrology/tropical';

/**
 * Vocabulário do mapa ocidental: um só lugar para a leitura da Lyra e para a
 * roda interativa (tarefa 242). Só textos, sem cálculo, para a tela não
 * carregar a biblioteca de astronomia.
 */

/** Vocabulário editorial ocidental: interpretações simbólicas, separado dos cálculos. */
export const SIGNIFICADOS = [
  'iniciativa e autonomia; observe como começa e sustenta suas escolhas',
  'constância e valores; observe o que lhe dá estabilidade sem impedir mudanças',
  'curiosidade e comunicação; observe como escuta e conecta ideias',
  'vínculos e acolhimento; observe como cuida de si e estabelece limites',
  'expressão e criatividade; observe como participa sem depender de aprovação',
  'discernimento e aperfeiçoamento; observe como organiza sem exigir perfeição',
  'reciprocidade e negociação; observe como concilia diálogo e posicionamento',
  'profundidade e transformação; observe como constrói confiança e aceita transições',
  'exploração e sentido; observe como testa suas convicções na experiência',
  'responsabilidade e construção; observe como combina ambição e descanso',
  'originalidade e participação coletiva; observe como une independência e cooperação',
  'imaginação e sensibilidade; observe como transforma inspiração em escolhas concretas',
] as const;

export const PLANETAS: Record<PlanetaTropical, { nome: string; tema: string }> =
  {
    sol: { nome: 'Sol', tema: 'identidade e expressão consciente' },
    lua: { nome: 'Lua', tema: 'necessidades emocionais e pertencimento' },
    mercurio: {
      nome: 'Mercúrio',
      tema: 'pensamento, aprendizagem e comunicação',
    },
    venus: { nome: 'Vênus', tema: 'afetos, valores e reciprocidade' },
    marte: {
      nome: 'Marte',
      tema: 'iniciativa, desejo e modo de enfrentar conflitos',
    },
    jupiter: {
      nome: 'Júpiter',
      tema: 'expansão, confiança e busca de significado',
    },
    saturno: {
      nome: 'Saturno',
      tema: 'limites, responsabilidade e amadurecimento',
    },
    urano: { nome: 'Urano', tema: 'autonomia, inovação e ruptura de padrões' },
    netuno: {
      nome: 'Netuno',
      tema: 'imaginação, ideais e discernimento das expectativas',
    },
    plutao: {
      nome: 'Plutão',
      tema: 'transformação, poder e processos de desapego',
    },
  };

export const CASAS = [
  'apresentação pessoal e iniciativa',
  'recursos, valores e segurança material',
  'comunicação, estudo e ambiente próximo',
  'raízes, intimidade e vida doméstica',
  'criatividade, prazer e expressão autoral',
  'organização do cotidiano e responsabilidades práticas',
  'parcerias, acordos e reciprocidade',
  'intimidade, recursos compartilhados e transições',
  'estudos amplos, viagens e visão de mundo',
  'atuação pública, carreira e direção',
  'amizades, redes e projetos coletivos',
  'recolhimento, elaboração interior e encerramentos',
] as const;

export const ASPECTOS: Record<string, string> = {
  conjunção: 'aproxima esses temas e convida a reconhecer como atuam juntos',
  sextil:
    'sugere uma oportunidade de colaboração que pede participação consciente',
  quadratura:
    'simboliza tensão entre necessidades e convida a experimentar novas respostas',
  trígono:
    'sugere fluidez entre esses temas, sem dispensar escolhas e desenvolvimento',
  oposição: 'convida a equilibrar necessidades que podem parecer opostas',
};

/** Emoji, palavra-chave e papel de cada planeta, para quem nunca leu um mapa. */
export const JEITO_DO_PLANETA: Record<
  PlanetaTropical,
  { emoji: string; palavra: string; papel: string }
> = {
  sol: { emoji: '☀️', palavra: 'Essência', papel: 'quem você é no fundo' },
  lua: { emoji: '🌙', palavra: 'Emoções', papel: 'o que você sente' },
  mercurio: { emoji: '💬', palavra: 'Mente', papel: 'como você pensa e fala' },
  venus: { emoji: '💖', palavra: 'Amor', papel: 'como você ama e aprecia' },
  marte: { emoji: '🔥', palavra: 'Ação', papel: 'como você age e se defende' },
  jupiter: { emoji: '🍀', palavra: 'Expansão', papel: 'onde você cresce' },
  saturno: {
    emoji: '⏳',
    palavra: 'Maturidade',
    papel: 'o que você aprende com o tempo',
  },
  urano: { emoji: '⚡', palavra: 'Mudança', papel: 'onde você inova' },
  netuno: { emoji: '🌊', palavra: 'Sonho', papel: 'o que inspira você' },
  plutao: {
    emoji: '🦋',
    palavra: 'Transformação',
    papel: 'onde você se renova',
  },
};

/** Nome curto de cada casa, a área da vida de que ela fala. */
export const AREA_DA_CASA = [
  'Você',
  'Dinheiro e valores',
  'Conversas e estudos',
  'Casa e família',
  'Criação e prazer',
  'Rotina e cuidado',
  'Parcerias',
  'Intimidade e recomeços',
  'Viagens e sentido',
  'Carreira',
  'Amigos e projetos',
  'Mundo interior',
] as const;

/** Como dois planetas conversam, em linguagem simples. */
export const JEITO_DO_ASPECTO: Record<
  string,
  { emoji: string; resumo: string; frase: string }
> = {
  conjunção: {
    emoji: '🤝',
    resumo: 'andam juntos',
    frase: 'Esses dois lados seus agem juntos, quase como um só.',
  },
  sextil: {
    emoji: '🌱',
    resumo: 'se ajudam',
    frase: 'Um lado ajuda o outro quando você dá o primeiro passo.',
  },
  quadratura: {
    emoji: '⚡',
    resumo: 'se desafiam',
    frase:
      'Os dois puxam para lados diferentes. O atrito ensina e faz crescer.',
  },
  trígono: {
    emoji: '✨',
    resumo: 'fluem bem',
    frase: 'Esses lados combinam sem esforço. É um talento seu para usar.',
  },
  oposição: {
    emoji: '⚖️',
    resumo: 'buscam equilíbrio',
    frase: 'São lados opostos. Vale ouvir os dois antes de escolher.',
  },
};
