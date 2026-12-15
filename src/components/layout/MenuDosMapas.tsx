'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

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

/**
 * "Mapas" no menu principal (tarefa 239): os quatro mapas, cada um com a
 * ilustração e uma frase, abrindo o painel na aba escolhida.
 */
export function MenuDosMapas() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={styles.primaryLink}>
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
            <Link href={hrefDoMapa(mapa.aba)} className={styles.mapaItem}>
              <Image src={mapa.arte} alt="" width={48} height={48} />
              <span>
                <strong>{mapa.nome}</strong>
                <small>{mapa.descricao}</small>
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
