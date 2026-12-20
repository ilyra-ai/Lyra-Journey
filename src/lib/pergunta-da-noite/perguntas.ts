import { somarDias } from '@/lib/acontecimentos/analise';
import { partesLocais, dataLocal } from '@/lib/astrology/tempo';

/**
 * Pergunta da noite (tarefa 262). A noite vai das 18h às 4h no fuso da
 * pessoa: quem responde depois da meia-noite ainda fecha o dia que terminou.
 */
export const INICIO_DA_NOITE = 18;
export const FIM_DA_NOITE = 4;
export const LIMITE_DA_RESPOSTA = 500;

const PERGUNTAS: readonly string[] = [
  'O que ficou com você do dia de hoje?',
  'Que momento de hoje você guardaria?',
  'O que pesou mais hoje?',
  'Com quem você queria ter conversado mais?',
  'O que você fez hoje que ninguém viu?',
  'Que conversa ainda está na sua cabeça?',
  'O que você quer deixar para trás antes de dormir?',
  'Em que momento você se sentiu em paz?',
  'O que você adiou hoje, e por quê?',
  'Que gentileza você recebeu ou ofereceu?',
  'O que surpreendeu você hoje?',
  'Do que você sente falta agora?',
  'O que você gostaria de ter dito?',
  'Que passo, mesmo pequeno, você deu hoje?',
  'O que pede mais cuidado na sua vida agora?',
  'Que decisão está esperando por você?',
  'O que fez você sorrir hoje?',
  'Onde você colocou mais energia hoje?',
  'O que você espera do dia de amanhã?',
  'Que parte de você pede descanso?',
  'Pelo que você agradece hoje?',
];

export interface MomentoDaPergunta {
  periodo: 'noite' | 'dia';
  /** De noite, a noite de agora; de dia, a noite que passou. */
  noite: string;
}

export function momentoDaPergunta(
  agora: Date,
  fuso: string
): MomentoDaPergunta {
  const hoje = dataLocal(agora, fuso);
  const { hora } = partesLocais(agora, fuso);
  if (hora >= INICIO_DA_NOITE) return { periodo: 'noite', noite: hoje };
  return {
    periodo: hora < FIM_DA_NOITE ? 'noite' : 'dia',
    noite: somarDias(hoje, -1),
  };
}

/** A mesma noite traz sempre a mesma pergunta. */
export function perguntaDaNoite(noite: string) {
  const dia = Math.floor(Date.parse(`${noite}T00:00:00Z`) / 86_400_000);
  return PERGUNTAS[dia % PERGUNTAS.length];
}
