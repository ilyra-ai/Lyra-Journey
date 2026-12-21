import type { StaticImageData } from 'next/image';

import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';
import {
  type IdDoVinculo,
  NOMES_DOS_VINCULOS,
} from '@/lib/lyra/vinculos-familiares';

/**
 * Atalhos do menu principal (tarefa 239). "Mapas" abre a página própria de
 * cada mapa (`/mapas/ocidental`, tarefa 309); o painel ainda entende o
 * atalho antigo `/?mapa=ocidental`. "Parentesco" abre a tela completa dos vínculos familiares
 * (`/?parentesco=todos`) ou a leitura de um parente (`/?parentesco=pai`,
 * tarefa 275). O painel lê os parâmetros e os tira da URL quando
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

/** Endereço de cada mapa, em português (tarefa 309). */
export const ROTA_DOS_MAPAS = '/mapas';
const SLUG_DO_MAPA: Record<AbaDoMapa, string> = {
  vedico: 'vedico',
  samadhi: 'samadhi',
  quantum: 'quantico',
  ocidental: 'ocidental',
};

export function hrefDoMapa(aba: AbaDoMapa): string {
  return `${ROTA_DOS_MAPAS}/${SLUG_DO_MAPA[aba]}`;
}

/** O mapa de um endereço `/mapas/<slug>`; qualquer outro valor é ignorado. */
export function abaDoSlug(slug: string | null | undefined): AbaDoMapa | null {
  return ABAS_DO_MAPA.find((aba) => SLUG_DO_MAPA[aba] === slug) ?? null;
}

/** Só as abas conhecidas; qualquer outro valor da URL é ignorado. */
export function lerAbaDoMapa(
  valor: string | null | undefined
): AbaDoMapa | null {
  return ABAS_DO_MAPA.find((aba) => aba === valor) ?? null;
}

export type PedidoDeParentesco = 'todos' | IdDoVinculo;

export function hrefDoParente(id: IdDoVinculo): string {
  return `/?${PARAMETRO_DO_PARENTESCO}=${id}`;
}

/** "todos" ou um parente conhecido; qualquer outro valor é ignorado. */
export function parentescoPedido(
  valor: string | null | undefined
): PedidoDeParentesco | null {
  if (valor === 'todos') return valor;
  return valor && Object.hasOwn(NOMES_DOS_VINCULOS, valor)
    ? (valor as IdDoVinculo)
    : null;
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
