import type { Metadata } from 'next';

import {
  abaDoSlug,
  MAPAS_DO_MENU,
} from '@/components/dashboard/navegacao-do-painel';

/** Título da aba do navegador de cada mapa (tarefa 309). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ tipo: string }>;
}): Promise<Metadata> {
  const aba = abaDoSlug((await params).tipo);
  const mapa = MAPAS_DO_MENU.find((item) => item.aba === aba);
  return mapa
    ? { title: mapa.nome, description: mapa.descricao }
    : { title: 'Mapas' };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
