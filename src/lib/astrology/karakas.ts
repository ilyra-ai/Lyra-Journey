import { GRAHAS_CLASSICOS, type GrahaClassico } from './dignidade';

/**
 * Chara Karakas de Jaimini (esquema de 7, Sol a Saturno): ordenados pelo
 * grau dentro do signo, do maior para o menor. O de maior grau é o
 * Atmakaraka (a alma); o de menor, o Darakaraka (o cônjuge).
 */

export const KARAKAS = [
  { sigla: 'AK', nome: 'Atmakaraka', tema: 'a alma e o propósito' },
  {
    sigla: 'AmK',
    nome: 'Amatyakaraka',
    tema: 'a mente, a carreira e os conselheiros',
  },
  { sigla: 'BK', nome: 'Bhratrikaraka', tema: 'irmãos, pai e coragem' },
  { sigla: 'MK', nome: 'Matrikaraka', tema: 'a mãe e o acolhimento' },
  {
    sigla: 'PK',
    nome: 'Putrakaraka',
    tema: 'filhos, criatividade e discípulos',
  },
  {
    sigla: 'GK',
    nome: 'Gnatikaraka',
    tema: 'parentes, rivalidades e obstáculos',
  },
  { sigla: 'DK', nome: 'Darakaraka', tema: 'o cônjuge e as parcerias' },
] as const;

export interface KarakaDoGraha {
  graha: GrahaClassico;
  sigla: (typeof KARAKAS)[number]['sigla'];
  nome: (typeof KARAKAS)[number]['nome'];
  tema: string;
}

export function charaKarakas(
  grauNoSigno: Readonly<Record<GrahaClassico, number>>
): KarakaDoGraha[] {
  return [...GRAHAS_CLASSICOS]
    .sort((a, b) => grauNoSigno[b] - grauNoSigno[a])
    .map((graha, i) => ({ graha, ...KARAKAS[i] }));
}
