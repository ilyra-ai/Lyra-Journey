'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu, Gem, Users } from 'lucide-react';
import identidade from '@/components/public/CelestialIdentity.module.css';
import styles from './CelestialNavigation.module.css';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  HREF_DO_PARENTESCO,
  MAPAS_DO_MENU,
  hrefDoMapa,
} from '@/components/dashboard/navegacao-do-painel';
import { getVisibleNavigation, groupNavigation } from './navigation';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { useRotaLiberada } from '@/hooks/use-rota-liberada';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';

/** Menu suspenso móvel; a administração permanece na engrenagem própria. */
export function MobileSidebar({
  aoAbrirPlanos,
}: {
  aoAbrirPlanos: () => void;
}) {
  const isAdmin = useIsAdmin();
  const { config: appConfig } = usePublicSitePageConfig('app');
  const rotaLiberada = useRotaLiberada();

  const grupos = groupNavigation(
    getVisibleNavigation(isAdmin, appConfig, rotaLiberada).filter(
      (item) => !item.adminOnly && item.href !== '/planos'
    )
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Abrir navegação"
        >
          <Menu aria-hidden="true" strokeWidth={1.8} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={cn(identidade.theme, styles.mobileMenu)}
      >
        <DropdownMenuLabel className="text-primary">
          Seu espaço iLyra
        </DropdownMenuLabel>
        {/* Os mesmos atalhos do menu principal (tarefa 239). */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-primary">Mapas</DropdownMenuLabel>
          {MAPAS_DO_MENU.map((mapa) => (
            <DropdownMenuItem asChild key={mapa.aba}>
              <Link href={hrefDoMapa(mapa.aba)}>
                <Image
                  src={mapa.arte}
                  alt=""
                  width={20}
                  height={20}
                  className="size-5 object-contain"
                />
                {mapa.nome}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem asChild>
            <Link href={HREF_DO_PARENTESCO}>
              <Users aria-hidden="true" />
              Parentesco
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {Object.entries(grupos).map(([titulo, itens]) => (
          <DropdownMenuGroup key={titulo}>
            <DropdownMenuLabel className="text-primary">
              {titulo}
            </DropdownMenuLabel>
            {itens.map((item) => (
              <DropdownMenuItem asChild key={item.href}>
                <Link href={item.href}>
                  <item.icon aria-hidden="true" />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={aoAbrirPlanos}>
          <Gem aria-hidden="true" />
          Planos
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
