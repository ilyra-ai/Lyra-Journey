import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * Peças do padrão de leitura facilitada (tarefa 246), o mesmo do painel
 * védico: um guia ilustrado com passos curtos e o bloco "Como ler esta
 * parte", recolhido por padrão para não pesar a tela.
 */

export interface PassoDaTela {
  emoji: string;
  titulo: string;
  texto: string;
}

/**
 * Faixa ilustrada com até três passos. A imagem é decorativa (fundo
 * transparente); o texto dos passos carrega todo o sentido.
 */
export function GuiaDaTela({
  imagem,
  rotulo,
  passos,
  className,
}: {
  imagem: StaticImageData;
  rotulo: string;
  passos: readonly PassoDaTela[];
  className?: string;
}) {
  return (
    <section
      aria-label={rotulo}
      className={cn(
        'grid min-w-0 items-center gap-4 rounded-2xl border border-golden/25 bg-golden-light/30 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-5',
        className
      )}
    >
      <Image
        src={imagem}
        alt=""
        sizes="96px"
        className="mx-auto size-20 object-contain drop-shadow-sm sm:size-24"
      />
      <ol className="grid min-w-0 gap-3 lg:grid-cols-3">
        {passos.map((passo, indice) => (
          <li
            key={passo.titulo}
            className="flex min-w-0 items-start gap-3 rounded-xl bg-background/70 p-3"
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              {passo.emoji}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                <span className="sr-only">Passo {indice + 1}: </span>
                {passo.titulo}
              </span>
              <span className="block text-sm leading-5 text-muted-foreground">
                {passo.texto}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Explicação em linguagem simples, recolhida até a pessoa abrir. */
export function ComoLer({
  children,
  titulo = 'Como ler esta parte',
}: {
  children: ReactNode;
  titulo?: string;
}) {
  return (
    <details className="group rounded-lg border border-border bg-secondary/40 px-3 py-2 text-sm leading-6">
      <summary className="cursor-pointer font-medium text-foreground marker:text-muted-foreground">
        {titulo}
      </summary>
      <div className="mt-2 space-y-2 text-muted-foreground">{children}</div>
    </details>
  );
}

/** Estado vazio com ilustração e frases curtas, no lugar de um aviso seco. */
export function VazioIlustrado({
  imagem,
  titulo,
  children,
}: {
  imagem: StaticImageData;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
      <Image
        src={imagem}
        alt=""
        sizes="112px"
        className="size-24 object-contain opacity-90 sm:size-28"
      />
      <p className="text-base font-semibold text-foreground">{titulo}</p>
      <div className="max-w-md space-y-1 text-sm leading-6 text-muted-foreground">
        {children}
      </div>
    </div>
  );
}
