'use client';

import { useState, useRef } from 'react';
import { LeituraDaResposta } from './LeituraDaResposta';
import { Check, Copy, RotateCw, Star } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';
import { RespostaMarkdown } from './RespostaMarkdown';

interface ChatBubbleProps {
  message: string;
  isUser: boolean;
  emFluxo?: boolean;
  incompleta?: boolean;
  onRegenerate?: () => void;
  favorita?: boolean;
  aoFavoritar?: (favorita: boolean) => Promise<void>;
}

/**
 * Mensagem do chat (tarefas 52 e 237): a pergunta da pessoa num balão suave
 * à direita; a resposta da Lyra como texto corrido na largura da coluna,
 * sem avatar nem caixa. Copiar, ouvir, refazer e favoritar são ícones que
 * aparecem no hover, no foco do teclado e sempre nas telas de toque.
 */
export function ChatBubble({
  message,
  isUser,
  onRegenerate,
  emFluxo = false,
  incompleta = false,
  favorita = false,
  aoFavoritar,
}: ChatBubbleProps) {
  const conteudoRef = useRef<HTMLDivElement>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [salvandoFavorita, setSalvandoFavorita] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar a mensagem.');
    }
  };

  const actionClassName =
    // Tarefa 237: ícones sem moldura; o texto do botão fica só para o
    // leitor de tela. Alvo de 40 px no toque e 32 px com mouse.
    'inline-flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 md:size-8 [&>span]:sr-only [&_svg]:size-4';

  const acoes = !emFluxo ? (
    <div className="-ml-2 flex flex-wrap items-center gap-0.5 opacity-0 focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className={actionClassName}
      >
        {isCopied ? (
          <>
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            <span>Copiado</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Copiar
              {/* Nome único por mensagem para o leitor de tela. */}
              <span className="sr-only">
                {isUser ? ' a sua mensagem' : ' a resposta da Lyra'}
              </span>
            </span>
          </>
        )}
      </button>
      {!isUser && !incompleta ? (
        <LeituraDaResposta conteudo={conteudoRef} className={actionClassName} />
      ) : null}
      {!isUser && onRegenerate ? (
        <button
          type="button"
          onClick={onRegenerate}
          className={actionClassName}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Refazer<span className="sr-only"> a resposta da Lyra</span>
          </span>
        </button>
      ) : null}
      {!isUser && aoFavoritar ? (
        <button
          type="button"
          className={actionClassName}
          aria-pressed={favorita}
          aria-label={
            favorita
              ? 'Remover resposta da Lyra dos favoritos'
              : 'Favoritar resposta da Lyra'
          }
          disabled={salvandoFavorita}
          aria-busy={salvandoFavorita}
          onClick={() => {
            setSalvandoFavorita(true);
            void aoFavoritar(!favorita)
              .catch((e) =>
                toast.error(
                  e instanceof Error
                    ? e.message
                    : 'Não foi possível salvar a resposta.'
                )
              )
              .finally(() => setSalvandoFavorita(false));
          }}
        >
          <Star
            className={cn('h-3.5 w-3.5', favorita && 'fill-current')}
            aria-hidden="true"
          />
          <span>
            {salvandoFavorita
              ? 'Salvando…'
              : favorita
                ? 'Favorita'
                : 'Favoritar'}
          </span>
        </button>
      ) : null}
    </div>
  ) : null;

  if (isUser) {
    return (
      <div className="group ml-auto flex min-w-0 max-w-[min(36rem,85%)] flex-col items-end gap-1">
        <p className="sr-only">Você disse:</p>
        {/* Balão suave, sem borda, raio de 24 px (tarefa 237). */}
        <div className="min-w-0 max-w-full rounded-[24px] bg-foreground/[0.06] px-5 py-3 text-foreground">
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[0.96875rem] leading-relaxed">
            {message}
          </p>
        </div>
        {acoes}
      </div>
    );
  }

  return (
    // Resposta na largura da coluna, sem avatar (tarefa 237).
    <div className="group flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 flex-col gap-1">
        {/* Leitor de tela (tarefa 62): a revelação aos poucos ficava dentro
            da região ao vivo e era anunciada em pedaços. O texto animado fica
            oculto para a tecnologia assistiva e a resposta inteira entra uma
            vez só, ao terminar, como acréscimo do registro da conversa. */}
        <div
          ref={conteudoRef}
          key={emFluxo ? 'revelando' : 'resposta-completa'}
          aria-hidden={emFluxo || undefined}
        >
          {emFluxo ? null : <p className="sr-only">A Lyra disse:</p>}
          <RespostaMarkdown texto={message} emFluxo={emFluxo} />
          {emFluxo ? (
            <span
              className="ml-0.5 inline-block h-4 w-1 animate-pulse motion-reduce:animate-none rounded-full bg-primary align-middle"
              aria-hidden="true"
            />
          ) : null}
        </div>
        {acoes}
      </div>
    </div>
  );
}
