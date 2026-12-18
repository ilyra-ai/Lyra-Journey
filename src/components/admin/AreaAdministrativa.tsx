'use client';

import Link from 'next/link';
import { Suspense, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronDown, LayoutGrid, Menu, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { getVisibleNavigation } from '@/components/layout/navigation';
import {
  ABAS_FINANCEIRAS,
  organizarNavegacaoLateral,
} from '@/components/layout/sidebar-structure';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';
import { cn } from '@/lib/utils';

type Destino = { href: string; label: string; icon: LucideIcon; aba?: string };
type Area = {
  id: string;
  titulo: string;
  icone: LucideIcon;
  destinos: Destino[];
};

/** As seis áreas, montadas da mesma navegação que filtra o construtor. */
function useAreas(): Area[] {
  const { config } = usePublicSitePageConfig('app');
  const administracao = organizarNavegacaoLateral(
    getVisibleNavigation(true, config).filter((item) => item.adminOnly),
    config
  ).find((secao) => secao.id === 'administracao');
  if (!administracao) return [];
  const areas: Area[] = [
    {
      id: 'visao-geral',
      titulo: 'Visão geral',
      icone: LayoutGrid,
      destinos: administracao.itens.map((item) => ({
        ...item,
        label: item.href === '/admin/dashboard' ? 'Visão geral' : item.label,
      })),
    },
    ...administracao.submenus.map((submenu) => ({
      id: submenu.id,
      titulo: submenu.titulo,
      icone: submenu.icone,
      destinos: [
        ...submenu.itens,
        ...(submenu.id === 'financeiro' ? ABAS_FINANCEIRAS : []),
      ],
    })),
  ];
  // Uma área só existe se tiver ao menos uma página visível.
  return areas.filter((area) => area.destinos.length > 0);
}

function destinoAtivo(destino: Destino, caminho: string, aba: string | null) {
  if (destino.aba) return caminho === '/admin/dashboard' && aba === destino.aba;
  if (destino.href === '/admin/dashboard')
    return (
      caminho === '/admin/dashboard' &&
      !ABAS_FINANCEIRAS.some((financeira) => financeira.aba === aba)
    );
  return caminho === destino.href || caminho.startsWith(`${destino.href}/`);
}

function ListaDasAreas({
  areas,
  aba,
  aoNavegar,
}: {
  areas: Area[];
  aba: string | null;
  aoNavegar?: () => void;
}) {
  const caminho = usePathname();
  const areaAtual = areas.find((area) =>
    area.destinos.some((destino) => destinoAtivo(destino, caminho, aba))
  )?.id;
  const [abertas, setAbertas] = useState<string[]>([]);
  return (
    <ul className="flex flex-col gap-1">
      {areas.map((area) => {
        const atual = area.id === areaAtual;
        const aberta = atual || abertas.includes(area.id);
        const unica = area.destinos.length === 1 ? area.destinos[0] : null;
        const Icone = area.icone;
        const classeDaArea = cn(
          'flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-[0.92rem] leading-snug transition-colors',
          'hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          atual && 'bg-primary/12 font-medium text-foreground'
        );
        return (
          <li key={area.id}>
            {unica ? (
              <Link
                href={unica.href}
                className={classeDaArea}
                aria-current={
                  destinoAtivo(unica, caminho, aba) ? 'page' : undefined
                }
                onClick={aoNavegar}
              >
                <Icone
                  aria-hidden="true"
                  className="size-[18px] text-primary"
                />
                {area.titulo}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  className={classeDaArea}
                  aria-expanded={aberta}
                  aria-controls={`area-${area.id}`}
                  onClick={() =>
                    setAbertas((lista) =>
                      lista.includes(area.id)
                        ? lista.filter((id) => id !== area.id)
                        : [...lista, area.id]
                    )
                  }
                >
                  <Icone
                    aria-hidden="true"
                    className="size-[18px] text-primary"
                  />
                  <span className="flex-1 whitespace-nowrap">
                    {area.titulo}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'size-4 text-muted-foreground transition-transform',
                      aberta && 'rotate-180'
                    )}
                  />
                </button>
                <ul
                  id={`area-${area.id}`}
                  hidden={!aberta}
                  className="mb-1 ml-[1.35rem] mt-0.5 flex flex-col gap-0.5 border-l border-border/70 pl-3"
                >
                  {area.destinos.map((destino) => {
                    const ativo = destinoAtivo(destino, caminho, aba);
                    return (
                      <li key={destino.href}>
                        <Link
                          href={destino.href}
                          aria-current={ativo ? 'page' : undefined}
                          onClick={aoNavegar}
                          className={cn(
                            'flex min-h-10 items-center rounded-xl px-3 text-sm text-muted-foreground transition-colors',
                            'hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            ativo &&
                              'bg-foreground/[0.06] font-medium text-foreground'
                          )}
                        >
                          {destino.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** `useSearchParams` fica isolado num limite de Suspense, como o Next pede. */
function ListaComAba(props: { areas: Area[]; aoNavegar?: () => void }) {
  const aba = useSearchParams().get('aba');
  return <ListaDasAreas {...props} aba={aba} />;
}

function Areas(props: { areas: Area[]; aoNavegar?: () => void }) {
  return (
    <Suspense fallback={<ListaDasAreas {...props} aba={null} />}>
      <ListaComAba {...props} />
    </Suspense>
  );
}

/**
 * Molde das páginas `/admin` (tarefa 142): uma faixa deixa claro que as
 * mudanças valem para toda a plataforma, com o caminho de volta ao espaço
 * pessoal, e o menu lateral organiza o trabalho nas seis áreas.
 */
export function AreaAdministrativa({ children }: { children: ReactNode }) {
  const areas = useAreas();
  const [gavetaAberta, setGavetaAberta] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <div
        role="note"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-primary/25 bg-primary/[0.07] px-4 py-3 text-sm text-foreground"
      >
        <ShieldCheck
          aria-hidden="true"
          className="size-4 shrink-0 text-primary"
        />
        <p className="min-w-0 flex-1">
          Você está na <strong>área de administração</strong>. As mudanças valem
          para toda a plataforma.
        </p>
        <Link
          href="/"
          className="font-medium text-primary underline underline-offset-4 hover:text-foreground"
        >
          Voltar ao meu espaço
        </Link>
      </div>

      <div className="lg:hidden">
        <Sheet open={gavetaAberta} onOpenChange={setGavetaAberta}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-full"
            >
              <Menu aria-hidden="true" className="size-4" />
              Áreas da administração
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className={cn(identidade.theme, 'w-[300px] overflow-y-auto')}
          >
            <SheetHeader className="mb-4 text-left">
              <SheetTitle>Administração</SheetTitle>
              <SheetDescription>
                Escolha a área que você quer cuidar.
              </SheetDescription>
            </SheetHeader>
            <Areas areas={areas} aoNavegar={() => setGavetaAberta(false)} />
          </SheetContent>
        </Sheet>
      </div>

      <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <nav
          aria-label="Áreas da administração"
          className="hidden rounded-[22px] bg-foreground/[0.035] p-3 lg:sticky lg:top-24 lg:block"
        >
          <p className="px-3 pb-2 pt-1 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Administração
          </p>
          <Areas areas={areas} />
        </nav>
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
      </div>
    </div>
  );
}
