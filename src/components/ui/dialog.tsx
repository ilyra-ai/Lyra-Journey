'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import {
  CabecalhoDoPopup,
  type CabecalhoDoPopupProps,
} from '@/components/ui/cabecalho-do-popup';
import { cn } from '@/lib/utils';
import tema from './TemaDoPopup.module.css';

/**
 * Visual dos pop-ups (tarefa 254, referência do usuário): canto de 24 px,
 * brilho dourado suave nos cantos, borda leve, sombra em camadas e fundo
 * desfocado. Compartilhado com o
 * AlertDialog para todos os pop-ups do app terem o mesmo desenho.
 */
export const CLASSE_DO_FUNDO_DO_POPUP = 'bg-overlay/45 backdrop-blur-[3px]';
export const CLASSE_DO_POPUP =
  'rounded-[24px] border border-border/60 bg-card bg-[radial-gradient(110%_55%_at_0%_0%,hsl(var(--primary)/0.10),transparent_65%),radial-gradient(90%_50%_at_100%_100%,hsl(var(--primary)/0.06),transparent_60%)] p-6 shadow-[0_30px_80px_-24px_hsl(var(--foreground)/0.38),0_2px_6px_hsl(var(--foreground)/0.06)] sm:p-7';

/**
 * No celular (abaixo de 640 px) o pop-up vira folha inferior: largura total,
 * preso ao rodapé da tela e entrando de baixo (tarefa 247). Vem depois de
 * CLASSE_DO_POPUP no `cn` para o canto inferior reto vencer o arredondado.
 */
export const CLASSE_DA_FOLHA_NO_CELULAR =
  'max-sm:top-auto max-sm:bottom-0 max-sm:w-full max-sm:max-w-none max-sm:translate-y-0 max-sm:max-h-[92dvh] max-sm:rounded-b-none max-sm:border-b-0 max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=open]:slide-in-from-bottom-10 max-sm:data-[state=closed]:slide-out-to-bottom-10';

/**
 * Rodapé dos pop-ups: fica preso embaixo enquanto o corpo rola, com os
 * botões em largura total no celular (ação principal em cima) e à direita
 * nas telas maiores (Cancelar à esquerda da ação). As margens negativas
 * alinham a faixa às bordas do pop-up (padding p-6 / sm:p-7).
 */
export const CLASSE_DO_RODAPE_DO_POPUP =
  'sticky -bottom-6 z-10 -mx-6 -mb-6 flex flex-col-reverse gap-3 border-t border-border/50 bg-card/95 px-6 py-4 backdrop-blur-sm sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:flex-row sm:justify-end sm:px-7 sm:py-5 [&>*]:w-full sm:[&>*]:w-auto';

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      // Entrada e saída animadas (antes só a entrada: o modal sumia seco).
      'fixed inset-0 z-50 duration-(--duracao-media) data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      CLASSE_DO_FUNDO_DO_POPUP,
      className
    )}
    {...props}
  />
));

DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed left-1/2 top-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[720px] -translate-x-1/2 -translate-y-1/2 gap-6 overflow-y-auto duration-(--duracao-media) data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
        tema.tema,
        CLASSE_DO_POPUP,
        CLASSE_DA_FOLHA_NO_CELULAR,
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full border border-border/70 bg-background/80 text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        <X aria-hidden="true" className="size-[17px]" strokeWidth={1.8} />
        <span className="sr-only">Fechar modal</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
));

DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = (props: CabecalhoDoPopupProps) => (
  <CabecalhoDoPopup {...props} />
);

DialogHeader.displayName = 'DialogHeader';

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(CLASSE_DO_RODAPE_DO_POPUP, className)} {...props} />
);

DialogFooter.displayName = 'DialogFooter';

const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'pr-10 font-display outline-hidden text-[1.75rem] leading-tight text-foreground sm:text-[2rem]',
      className
    )}
    {...props}
  />
));

DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-[0.95rem] leading-6 text-muted-foreground', className)}
    {...props}
  />
));

DialogDescription.displayName = DialogPrimitive.Description.displayName;

/** Selo em pílula ao lado do título (ex.: "Mapa védico · leitura simbólica"). */
const DialogSelo = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-sans text-[0.7rem] font-medium uppercase leading-none tracking-[0.08em] text-primary',
      className
    )}
    {...props}
  />
);

DialogSelo.displayName = 'DialogSelo';

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogSelo,
};
