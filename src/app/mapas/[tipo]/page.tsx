import { notFound } from 'next/navigation';

import { abaDoSlug } from '@/components/dashboard/navegacao-do-painel';
import { PaginaDoMapa } from '@/components/mapas/PaginaDoMapa';

/** Página própria de cada mapa do menu "Mapas" (tarefa 309). */
export default async function MapaPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const aba = abaDoSlug((await params).tipo);
  if (!aba) notFound();
  return <PaginaDoMapa aba={aba} />;
}
