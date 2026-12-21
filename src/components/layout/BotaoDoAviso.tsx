'use client';

import { Bell } from 'lucide-react';

import { AvisoDiario } from '@/components/dashboard/AvisoDiario';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

import styles from './BotaoDoAviso.module.css';

/**
 * Aviso diário no cabeçalho, ao lado do tema (tarefa 315): o sino abre o
 * painel para ligar o aviso e escolher o horário. O conteúdo só existe com o
 * painel aberto, então cada abertura lê o estado atual.
 */
export function BotaoDoAviso({ className }: { className?: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={className}
          aria-label="Aviso diário"
        >
          <Bell aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        className={styles.painel}
      >
        <AvisoDiario data="cabecalho" embutido />
      </PopoverContent>
    </Popover>
  );
}
