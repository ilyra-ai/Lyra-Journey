'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, Orbit } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import identidade from '@/components/public/CelestialIdentity.module.css';
import {
  MAPAS_DO_MENU,
  hrefDoMapa,
} from '@/components/dashboard/navegacao-do-painel';
import { cn } from '@/lib/utils';

import styles from './CelestialNavigation.module.css';
import { ItemBloqueado } from './ItemBloqueado';

/**
 * "Mapas" no menu principal (tarefa 239): os quatro mapas, cada um com a
 * ilustração e uma frase, abrindo o painel na aba escolhida. Com `destinoBloqueado`, os itens
 * aparecem com cadeado e levam aos planos (tarefa 269).
 */
export function MenuDosMapas({
  destinoBloqueado,
}: {
  destinoBloqueado?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={styles.primaryLink}>
          <Orbit className={styles.navIcon} aria-hidden="true" />
          Mapas
          <ChevronDown className={styles.chevron} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={10}
        className={cn(identidade.theme, styles.mapasMenu)}
      >
        {MAPAS_DO_MENU.map((mapa) => (
          <DropdownMenuItem key={mapa.aba} asChild>
            <Link
              href={destinoBloqueado ?? hrefDoMapa(mapa.aba)}
              className={styles.mapaItem}
            >
              <Image src={mapa.arte} alt="" width={48} height={48} />
              <span>
                <strong>{mapa.nome}</strong>
                <small>{mapa.descricao}</small>
              </span>
              {destinoBloqueado ? <ItemBloqueado /> : null}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
