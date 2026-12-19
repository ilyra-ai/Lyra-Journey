import Image, { type StaticImageData } from 'next/image';
import * as React from 'react';

import { cn } from '@/lib/utils';

/** Ornamento do cabeçalho: mandala celeste em traço dourado, sem imagem. */
export function OrnamentoDoPopup({ className }: { className?: string }) {
  const petalas = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg
      viewBox="0 0 84 84"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <circle cx="42" cy="42" r="38" opacity="0.35" />
      <circle cx="42" cy="42" r="27" opacity="0.55" />
      <ellipse
        cx="42"
        cy="42"
        rx="38"
        ry="13"
        transform="rotate(-28 42 42)"
        opacity="0.45"
      />
      <ellipse
        cx="42"
        cy="42"
        rx="38"
        ry="13"
        transform="rotate(32 42 42)"
        opacity="0.3"
      />
      {petalas.map((angulo) => (
        <ellipse
          key={angulo}
          cx="42"
          cy="31"
          rx="4"
          ry="9"
          transform={`rotate(${angulo} 42 42)`}
          opacity="0.75"
        />
      ))}
      <circle cx="42" cy="42" r="5" fill="currentColor" fillOpacity="0.25" />
      {[
        [42, 4],
        [76, 26],
        [70, 66],
        [14, 66],
        [8, 26],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="currentColor" />
      ))}
    </svg>
  );
}

export interface CabecalhoDoPopupProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Ilustração decorativa ao lado do título. Sem ela entra o ornamento
   * dourado; `null` mantém o cabeçalho simples, para quem monta o próprio.
   */
  imagem?: StaticImageData | null;
}

/**
 * Cabeçalho dos pop-ups (tarefa 254): arte à esquerda, título e descrição à
 * direita. No celular a arte fica só na linha do título e a descrição usa a
 * largura toda, para o texto não virar uma coluna estreita.
 */
export function CabecalhoDoPopup({
  imagem,
  className,
  children,
  ...props
}: CabecalhoDoPopupProps) {
  if (imagem === null) {
    return (
      <div
        className={cn('flex flex-col gap-2 text-left', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      className={cn(
        'flex items-center gap-x-4 gap-y-3 text-left max-sm:flex-wrap sm:gap-x-5',
        className
      )}
      {...props}
    >
      {imagem ? (
        <Image
          src={imagem}
          alt=""
          sizes="88px"
          className="size-14 shrink-0 object-contain drop-shadow-sm sm:size-[88px]"
        />
      ) : (
        <OrnamentoDoPopup className="size-12 shrink-0 text-primary sm:size-16" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2 max-sm:contents max-sm:[&>*]:basis-full max-sm:[&>h2]:min-w-0 max-sm:[&>h2]:flex-1 max-sm:[&>h2]:basis-0">
        {children}
      </div>
    </div>
  );
}
