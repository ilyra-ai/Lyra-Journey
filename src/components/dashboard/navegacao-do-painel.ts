import type { StaticImageData } from 'next/image';

import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';

/**
 * Atalhos do menu principal para dentro do painel (tarefa 239). "Mapas"
 * abre o painel com a aba do mapa escolhida (`/?mapa=ocidental`) e
 * "Parentesco" abre a tela completa dos vínculos familiares
 * (`/?parentesco=todos`). O painel lê os parâmetros e os tira da URL quando
 * a pessoa troca de aba ou fecha a tela.
 */
export const ABAS_DO_MAPA = [
  'vedico',
  'samadhi',
  'quantum',
  'ocidental',
] as const;
export type AbaDoMapa = (typeof ABAS_DO_MAPA)[number];

export const PARAMETRO_DO_MAPA = 'mapa';
export const PARAMETRO_DO_PARENTESCO = 'parentesco';
export const HREF_DO_PARENTESCO = `/?${PARAMETRO_DO_PARENTESCO}=todos`;

export function hrefDoMapa(aba: AbaDoMapa): string {
  return `/?${PARAMETRO_DO_MAPA}=${aba}`;
}

/** Só as abas conhecidas; qualquer outro valor da URL é ignorado. */
export function lerAbaDoMapa(
  valor: string | null | undefined
): AbaDoMapa | null {
  return ABAS_DO_MAPA.find((aba) => aba === valor) ?? null;
}

export function parentescoPedido(valor: string | null | undefined): boolean {
  return valor === 'todos';
}

export interface MapaDoMenu {
  aba: AbaDoMapa;
  nome: string;
  descricao: string;
  arte: StaticImageData;
}

/** Na ordem pedida pelo usuário para o menu "Mapas". */
export const MAPAS_DO_MENU: readonly MapaDoMenu[] = [
  {
    aba: 'ocidental',
    nome: 'Mapa Ocidental',
    descricao: 'Signos, casas e aspectos',
    arte: esfera,
  },
  {
    aba: 'vedico',
    nome: 'Mapa Védico',
    descricao: 'Seu céu sideral e os seus períodos',
    arte: ceu,
  },
  {
    aba: 'samadhi',
    nome: 'Mapa Lyra DM Samādhi',
    descricao: 'Leitura integrativa da Lyra',
    arte: lotus,
  },
  {
    aba: 'quantum',
    nome: 'Mapa Quântico',
    descricao: 'Coerência e ritmo do seu dia',
    arte: esfera,
  },
];
