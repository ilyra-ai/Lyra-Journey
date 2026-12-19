import { AREA_DO_MAPA } from '@/lib/coach/linguagem-simples';

/**
 * Os cálculos de /inovacoes em palavras do dia a dia (tarefa 273). Só traduz
 * o que o motor calculou; o termo técnico continua na tela, como apoio.
 */

interface PlanetaSimples {
  nome: string;
  /** O que ele move agora no céu. */
  noCeu: string;
  /** O que ele representa na pessoa. */
  naPessoa: string;
}

const PLANETAS: Record<string, PlanetaSimples> = {
  sol: {
    nome: 'Sol',
    noCeu: 'A energia do momento',
    naPessoa: 'o seu brilho e a sua vitalidade',
  },
  lua: {
    nome: 'Lua',
    noCeu: 'O clima emocional do dia',
    naPessoa: 'as suas emoções',
  },
  mercurio: {
    nome: 'Mercúrio',
    noCeu: 'O ritmo das conversas e dos estudos',
    naPessoa: 'o seu jeito de pensar e conversar',
  },
  venus: {
    nome: 'Vênus',
    noCeu: 'O clima de afeto e prazer',
    naPessoa: 'o seu jeito de amar',
  },
  marte: {
    nome: 'Marte',
    noCeu: 'O impulso de agir',
    naPessoa: 'a sua coragem e a sua iniciativa',
  },
  jupiter: {
    nome: 'Júpiter',
    noCeu: 'A fase de crescimento',
    naPessoa: 'a sua confiança e a sua fé',
  },
  saturno: {
    nome: 'Saturno',
    noCeu: 'A cobrança por responsabilidade',
    naPessoa: 'a sua disciplina',
  },
  rahu: {
    nome: 'Rahu',
    noCeu: 'A vontade de novidade',
    naPessoa: 'os seus desejos e ambições',
  },
  ketu: {
    nome: 'Ketu',
    noCeu: 'A vontade de se recolher',
    naPessoa: 'a sua intuição e o seu desapego',
  },
};

export function planetaSimples(chave: string): PlanetaSimples {
  const normalizada = chave
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
  return (
    PLANETAS[normalizada] ?? {
      nome: chave,
      noCeu: chave,
      naPessoa: `o seu ${chave}`,
    }
  );
}

export type Tom = 'favoravel' | 'atencao' | 'destaque';

export const NOME_DO_TOM: Record<Tom, string> = {
  favoravel: 'Favorável',
  atencao: 'Vá com calma',
  destaque: 'Em destaque',
};

const ASPECTOS: Record<string, { tom: Tom; verbo: string; dica: string }> = {
  conjunção: {
    tom: 'destaque',
    verbo: 'encontra',
    dica: 'O assunto fica mais forte: dê atenção a ele.',
  },
  sextil: {
    tom: 'favoravel',
    verbo: 'ajuda',
    dica: 'É uma ajuda leve: dê o primeiro passo.',
  },
  trígono: {
    tom: 'favoravel',
    verbo: 'apoia',
    dica: 'Tudo flui com mais facilidade: aproveite para avançar.',
  },
  quadratura: {
    tom: 'atencao',
    verbo: 'pressiona',
    dica: 'Pode haver atrito: evite decidir no impulso.',
  },
  oposição: {
    tom: 'atencao',
    verbo: 'testa',
    dica: 'Busque o meio-termo e ouça o outro lado.',
  },
};

export function leituraDoTransito(evento: {
  transito: string;
  natal: string;
  aspecto: string;
}) {
  const aspecto = ASPECTOS[evento.aspecto] ?? ASPECTOS.conjunção;
  const ceu = planetaSimples(evento.transito);
  const pessoa = planetaSimples(evento.natal);
  return {
    tom: aspecto.tom,
    texto: `${ceu.noCeu} ${aspecto.verbo} ${pessoa.naPessoa}.`,
    dica: aspecto.dica,
    tecnico: `${ceu.nome} no céu em ${evento.aspecto} com ${pessoa.nome} do seu nascimento`,
  };
}

/** O jeito de cada signo, na ordem de Áries a Peixes. */
const JEITO_DO_SIGNO: readonly [signo: string, jeito: string][] = [
  ['Áries', 'com coragem e iniciativa'],
  ['Touro', 'com calma e constância'],
  ['Gêmeos', 'com curiosidade e conversa'],
  ['Câncer', 'com cuidado e afeto'],
  ['Leão', 'com brilho e generosidade'],
  ['Virgem', 'com atenção aos detalhes'],
  ['Libra', 'com equilíbrio e gentileza'],
  ['Escorpião', 'com intensidade e profundidade'],
  ['Sagitário', 'com otimismo e vontade de aprender'],
  ['Capricórnio', 'com disciplina e paciência'],
  ['Aquário', 'com liberdade e ideias novas'],
  ['Peixes', 'com sensibilidade e imaginação'],
];

export function jeitoDoSigno(signo: string) {
  return JEITO_DO_SIGNO.find(([nome]) => nome === signo)?.[1] ?? '';
}

export function signoDaLongitude(longitude: number) {
  const indice = Math.floor((((longitude % 360) + 360) % 360) / 30);
  return JEITO_DO_SIGNO[indice][0];
}

// Na frase "Área da vida: …", estes dois nomes curtos ficariam estranhos.
const AREA_POR_EXTENSO: Record<number, string> = {
  1: 'jeito de ser',
  8: 'mudanças profundas',
};

/** Área da vida de uma casa (1 a 12); `null` sem hora de nascimento. */
export function areaDaCasa(casa: number | null) {
  if (casa === null) return null;
  return AREA_POR_EXTENSO[casa] ?? AREA_DO_MAPA[casa - 1] ?? null;
}

export type Angulo = 'MC' | 'IC' | 'AS' | 'DS';

export const LINHA_SIMPLES: Record<
  Angulo,
  { nome: string; tecnico: string; efeito: string }
> = {
  AS: {
    nome: 'Você em evidência',
    tecnico: 'Linha do Ascendente (AS)',
    efeito: 'em evidência no seu jeito de chegar e de ser visto',
  },
  DS: {
    nome: 'Encontros',
    tecnico: 'Linha do Descendente (DS)',
    efeito: 'em evidência nas parcerias e nos relacionamentos',
  },
  MC: {
    nome: 'Trabalho',
    tecnico: 'Linha do Meio do Céu (MC)',
    efeito: 'em evidência na carreira e no reconhecimento',
  },
  IC: {
    nome: 'Casa e raízes',
    tecnico: 'Linha do Fundo do Céu (IC)',
    efeito: 'em evidência na casa, na família e no descanso',
  },
};

interface Ponto {
  latitude: number;
  longitude: number;
}

const KM_POR_GRAU = 111.32;

/** Até aqui a tradição considera que uma linha ainda influencia o lugar. */
export const ALCANCE_DA_LINHA_KM = 800;

function distanciaAoTrecho(local: Ponto, a: Ponto, b: Ponto) {
  // Projeção plana centrada no local: exata o bastante para poucas centenas
  // de quilômetros, e a volta de 360° cuida da linha de data.
  const escala = Math.cos((local.latitude * Math.PI) / 180);
  const plano = (ponto: Ponto) => ({
    x: ((((ponto.longitude - local.longitude + 540) % 360) + 360) % 360) - 180,
    y: ponto.latitude - local.latitude,
  });
  const inicio = plano(a);
  const fim = plano(b);
  if (Math.abs(inicio.x - fim.x) > 180) return Infinity;
  const dx = (fim.x - inicio.x) * escala;
  const dy = fim.y - inicio.y;
  const x0 = inicio.x * escala;
  const tamanho = dx * dx + dy * dy;
  const t = tamanho
    ? Math.min(1, Math.max(0, -(x0 * dx + inicio.y * dy) / tamanho))
    : 0;
  return Math.hypot(x0 + t * dx, inicio.y + t * dy) * KM_POR_GRAU;
}

export interface LinhaDoMapa {
  planeta: string;
  angulo: Angulo;
  segmentos: Ponto[][];
}

/** Linhas que passam perto do lugar, da mais próxima à mais distante. */
export function linhasPerto(linhas: readonly LinhaDoMapa[], local: Ponto) {
  return linhas
    .map((linha) => {
      let km = Infinity;
      for (const segmento of linha.segmentos) {
        for (let i = 1; i < segmento.length; i += 1) {
          km = Math.min(
            km,
            distanciaAoTrecho(local, segmento[i - 1], segmento[i])
          );
        }
      }
      return { planeta: linha.planeta, angulo: linha.angulo, km };
    })
    .filter((linha) => linha.km <= ALCANCE_DA_LINHA_KM)
    .sort((a, b) => a.km - b.km);
}

const ECLIPSES: Record<string, string> = {
  total: 'total',
  partial: 'parcial',
  annular: 'em forma de anel',
  penumbral: 'bem leve (penumbral)',
};

export function tituloDoEclipse(
  tipo: 'solar' | 'lunar',
  classificacao: string
) {
  const forma = ECLIPSES[classificacao] ?? classificacao;
  return `Eclipse ${tipo === 'solar' ? 'do Sol' : 'da Lua'} ${forma}`;
}
