'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, Users, UsersRound } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import identidade from '@/components/public/CelestialIdentity.module.css';
import {
  HREF_DO_PARENTESCO,
  hrefDoParente,
} from '@/components/dashboard/navegacao-do-painel';
import {
  ILUSTRACAO_DO_VINCULO,
  JEITO_DO_VINCULO,
  PARENTES_DO_MENU,
} from '@/components/dashboard/parentes';
import { NOMES_DOS_VINCULOS } from '@/lib/lyra/vinculos-familiares';
import { cn } from '@/lib/utils';

import styles from './CelestialNavigation.module.css';
import { ItemBloqueado } from './ItemBloqueado';

/**
 * "Parentesco" no menu principal (tarefa 275): "Todos" primeiro e depois
 * cada parente, que abre direto a leitura completa dele.
 * Com `destinoBloqueado`, os itens aparecem com cadeado e levam aos planos
 * (tarefa 269).
 */
export function MenuDoParentesco({
  destinoBloqueado,
}: {
  destinoBloqueado?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={styles.primaryLink}>
          <UsersRound className={styles.navIcon} aria-hidden="true" />
          Parentesco
          <ChevronDown className={styles.chevron} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={10}
        className={cn(
          identidade.theme,
          styles.mapasMenu,
          styles.parentescoMenu
        )}
      >
        <DropdownMenuItem asChild>
          <Link
            href={destinoBloqueado ?? HREF_DO_PARENTESCO}
            className={cn(styles.mapaItem, styles.todosOsParentes)}
          >
            <Users aria-hidden="true" />
            <span>
              <strong>Todos</strong>
              <small>Os seus 12 vínculos numa tela só</small>
            </span>
            {destinoBloqueado ? <ItemBloqueado /> : null}
          </Link>
        </DropdownMenuItem>
        {PARENTES_DO_MENU.map((id) => (
          <DropdownMenuItem key={id} asChild>
            <Link
              href={destinoBloqueado ?? hrefDoParente(id)}
              className={styles.mapaItem}
            >
              <Image
                src={ILUSTRACAO_DO_VINCULO[id]}
                alt=""
                width={48}
                height={48}
              />
              <span>
                <strong>{NOMES_DOS_VINCULOS[id]}</strong>
                <small>{JEITO_DO_VINCULO[id].palavra}</small>
              </span>
              {destinoBloqueado ? <ItemBloqueado /> : null}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
