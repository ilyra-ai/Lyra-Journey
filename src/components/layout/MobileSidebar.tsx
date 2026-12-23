'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, Gem, Menu, Users } from 'lucide-react';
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
  hrefDoParente,
} from '@/components/dashboard/navegacao-do-painel';
import {
  ILUSTRACAO_DO_VINCULO,
  PARENTES_DO_MENU,
} from '@/components/dashboard/parentes';
import { NOMES_DOS_VINCULOS } from '@/lib/lyra/vinculos-familiares';
import { ItemBloqueado } from './ItemBloqueado';
import {
  getVisibleNavigation,
  groupNavigation,
  navegacaoDoConvidado,
} from './navigation';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { useRotaLiberada } from '@/hooks/use-rota-liberada';
import { ROTA_DO_CONVIDADO } from '@/lib/auth/destino-de-acesso';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';

/** Menu suspenso móvel; a administração permanece na engrenagem própria. */
export function MobileSidebar({
  aoAbrirPlanos,
  destinoBloqueado,
  hrefDoPainel = ROTA_DO_CONVIDADO,
}: {
  aoAbrirPlanos: () => void;
  /** Com ele, tudo aparece com cadeado e leva aos planos (tarefa 269). */
  destinoBloqueado?: string;
  /** Onde fica o Painel de quem vê os itens com cadeado. */
  hrefDoPainel?: string;
}) {
  const isAdmin = useIsAdmin();
  const { config: appConfig } = usePublicSitePageConfig('app');
  const rotaLiberada = useRotaLiberada();
  const [parentesAbertos, setParentesAbertos] = useState(false);
  // Página aberta, destacada no menu (tarefa 372).
  const caminho = usePathname();
  const atual = (href: string) =>
    !destinoBloqueado && href === caminho ? 'page' : undefined;

  const grupos = groupNavigation(
    (destinoBloqueado
      ? navegacaoDoConvidado(appConfig)
      : getVisibleNavigation(isAdmin, appConfig, rotaLiberada)
    ).filter((item) => !item.adminOnly && item.href !== '/planos')
  );

  // O Painel é a única página aberta ao convidado e ao perfil Free.
  const fechado = (href: string) => Boolean(destinoBloqueado) && href !== '/';
  const destinoDoItem = (href: string) => {
    if (!destinoBloqueado) return href;
    return fechado(href) ? destinoBloqueado : hrefDoPainel;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* Tarefa 330: o ☰ só aparece onde o menu principal some (abaixo de
            700 px, ver .primary em CelestialNavigation.module.css); antes
            sumia só em 1024 px e convivia com o menu em duas linhas. */}
        <Button
          variant="ghost"
          size="icon"
          className="min-[700px]:hidden"
          aria-label="Abrir navegação"
        >
          <Menu aria-hidden="true" strokeWidth={1.8} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={cn(identidade.theme, styles.mobileMenu)}
      >
        <DropdownMenuLabel className={styles.menuTopo}>
          <span aria-hidden="true">✨</span> Seu espaço iLyra
        </DropdownMenuLabel>
        {/* Os mesmos atalhos do menu principal (tarefa 239), com arte e
            descrição como no menu do computador (tarefa 372). */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className={styles.menuSecao}>
            Mapas
          </DropdownMenuLabel>
          {MAPAS_DO_MENU.map((mapa) => (
            <DropdownMenuItem asChild key={mapa.aba}>
              <Link
                href={destinoBloqueado ?? hrefDoMapa(mapa.aba)}
                className={styles.mapaItem}
                aria-current={atual(hrefDoMapa(mapa.aba))}
              >
                <Image src={mapa.arte} alt="" width={40} height={40} />
                <span>
                  <strong>{mapa.nome}</strong>
                  <small>{mapa.descricao}</small>
                </span>
                {destinoBloqueado ? <ItemBloqueado /> : null}
              </Link>
            </DropdownMenuItem>
          ))}
          {/* Recolhido, para os 12 parentes não alongarem o menu. */}
          <DropdownMenuItem
            aria-expanded={parentesAbertos}
            onSelect={(evento) => {
              evento.preventDefault();
              setParentesAbertos((aberto) => !aberto);
            }}
          >
            <Users aria-hidden="true" />
            Parentesco
            <ChevronDown
              className={cn(
                'ml-auto transition-transform',
                parentesAbertos && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </DropdownMenuItem>
          {parentesAbertos ? (
            <>
              <DropdownMenuItem asChild className="pl-8">
                <Link href={destinoBloqueado ?? HREF_DO_PARENTESCO}>
                  Todos
                  {destinoBloqueado ? <ItemBloqueado /> : null}
                </Link>
              </DropdownMenuItem>
              {PARENTES_DO_MENU.map((id) => (
                <DropdownMenuItem asChild key={id} className="pl-8">
                  <Link href={destinoBloqueado ?? hrefDoParente(id)}>
                    <Image
                      src={ILUSTRACAO_DO_VINCULO[id]}
                      alt=""
                      width={24}
                      height={24}
                      className="size-6 object-contain"
                    />
                    {NOMES_DOS_VINCULOS[id]}
                    {destinoBloqueado ? <ItemBloqueado /> : null}
                  </Link>
                </DropdownMenuItem>
              ))}
            </>
          ) : null}
        </DropdownMenuGroup>
        {Object.entries(grupos).map(([titulo, itens]) => (
          <DropdownMenuGroup key={titulo}>
            <DropdownMenuLabel className={styles.menuSecao}>
              {titulo}
            </DropdownMenuLabel>
            {itens.map((item) => (
              <DropdownMenuItem asChild key={item.href}>
                <Link
                  href={destinoDoItem(item.href)}
                  aria-current={atual(item.href)}
                >
                  <item.icon aria-hidden="true" />
                  {item.label}
                  {fechado(item.href) ? <ItemBloqueado /> : null}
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
