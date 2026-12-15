'use client';

/**
 * "A Lyra está escrevendo": três pontos dourados no lugar da resposta, sem
 * avatar, como a própria resposta (tarefa 237).
 */
export function TypingIndicator() {
  return (
    <div className="flex h-8 items-center" role="status">
      <span className="sr-only">A Lyra está escrevendo</span>
      <span className="inline-flex items-center gap-1.5" aria-hidden="true">
        <span className="h-2 w-2 animate-pulse rounded-full bg-primary [animation-delay:-0.3s] motion-reduce:animate-none" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-primary [animation-delay:-0.15s] motion-reduce:animate-none" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
      </span>
    </div>
  );
}
