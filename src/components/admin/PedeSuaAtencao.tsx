'use client';

import Link from 'next/link';
import { ArrowUpRight, CircleCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePendenciasDoAdmin } from '@/components/admin/AreaAdministrativa';
import type { AreaDaPendencia } from '@/lib/admin/pendencias';

const NOME_DA_AREA: Record<AreaDaPendencia, string> = {
  financeiro: 'Financeiro',
  'conteudo-experiencia': 'Conteúdo',
  'inteligencia-artificial': 'IA',
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * O que espera uma ação do administrador agora (tarefa 142). Os números vêm
 * de `/api/admin/pendencias`; quando não há nada, a lista diz isso.
 */
export function PedeSuaAtencao() {
  const estado = usePendenciasDoAdmin();
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Pede a sua atenção</CardTitle>
      </CardHeader>
      <CardContent>
        {estado === undefined ? (
          <p className="text-sm text-muted-foreground" role="status">
            Conferindo as pendências…
          </p>
        ) : estado === null ? (
          <p className="text-sm text-muted-foreground" role="status">
            Não foi possível conferir as pendências agora. Tente abrir a página
            de novo em instantes.
          </p>
        ) : estado.pendencias.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck aria-hidden="true" className="size-4 text-primary" />
            Nada pede a sua atenção agora. Conferido às{' '}
            {hora(estado.consultadoEm)}.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-border/70">
              {estado.pendencias.map((pendencia) => (
                <li key={pendencia.chave}>
                  <Link
                    href={pendencia.href}
                    className="group flex min-h-12 items-center gap-3 rounded-lg py-2.5 text-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full bg-destructive"
                    />
                    <span className="min-w-0 flex-1">{pendencia.titulo}</span>
                    <span className="shrink-0 text-xs text-primary">
                      {NOME_DA_AREA[pendencia.area]}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Conferido às {hora(estado.consultadoEm)}.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
