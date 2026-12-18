'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';
import type { ParteDoChat } from '@/lib/chat/partes';
import type { ImagemDoTurno } from '@/lib/chat/tipos';
import { cn } from '@/lib/utils';
import { ChatBubble } from './ChatBubble';
import { ImagemDaConversa } from './ImagemDaConversa';

const PontoDoMapaNaConversa = dynamic(() =>
  import('./PontoDoMapaNaConversa').then(
    (modulo) => modulo.PontoDoMapaNaConversa
  )
);
const PeriodoAtualNaConversa = dynamic(() =>
  import('./PeriodoAtualNaConversa').then(
    (modulo) => modulo.PeriodoAtualNaConversa
  )
);
const LuaDeHojeNaConversa = dynamic(() =>
  import('./LuaDeHojeNaConversa').then((modulo) => modulo.LuaDeHojeNaConversa)
);
const ProximosDiasNaConversa = dynamic(() =>
  import('./ProximosDiasNaConversa').then(
    (modulo) => modulo.ProximosDiasNaConversa
  )
);
const PainelDaConversa = dynamic(
  () => import('./PainelDaConversa').then((modulo) => modulo.PainelDaConversa),
  { loading: () => <p role="status">Abrindo seus registros…</p> }
);

/**
 * `compacto`: o chat do painel (botão da Lyra), numa coluna de ~400 px.
 * `completo`: a página `/chat`. A informação é a mesma nas duas; muda só o
 * espaçamento.
 */
export type DensidadeDaConversa = 'compacto' | 'completo';

export interface MensagemDaConversaProps {
  texto: string;
  daPessoa: boolean;
  densidade: DensidadeDaConversa;
  emFluxo?: boolean;
  incompleta?: boolean;
  favorita?: boolean;
  partes?: ParteDoChat[];
  imagem?: ImagemDoTurno | null;
  aoFavoritar?: (favorita: boolean) => Promise<void>;
  aoRefazer?: () => void;
  /** Pergunta sobre um ponto do mapa citado na resposta (tarefa 187). */
  aoPerguntar: (texto: string) => void;
  /** Desliga as perguntas sobre pontos do mapa enquanto a Lyra responde. */
  ocupada: boolean;
  /** O que só uma das superfícies oferece (avaliação do treino, anexos). */
  children?: ReactNode;
}

/**
 * Núcleo de uma mensagem da conversa com a Lyra (tarefa 147.CHAT.01, item
 * 174 do programa do chat). Os dois chats mostram a mesma resposta: Markdown
 * seguro, painéis dos registros, pontos do mapa e imagem, com copiar, ouvir,
 * refazer e favoritar quando disponíveis.
 */
export function MensagemDaConversa({
  texto,
  daPessoa,
  densidade,
  emFluxo = false,
  incompleta = false,
  favorita = false,
  partes,
  imagem,
  aoFavoritar,
  aoRefazer,
  aoPerguntar,
  ocupada,
  children,
}: MensagemDaConversaProps) {
  return (
    <div
      data-densidade={densidade}
      className={cn(
        'flex min-w-0 flex-col',
        densidade === 'compacto' && 'text-[0.9375rem]'
      )}
    >
      <ChatBubble
        message={texto}
        isUser={daPessoa}
        emFluxo={emFluxo}
        incompleta={incompleta}
        favorita={favorita}
        aoFavoritar={aoFavoritar}
        onRegenerate={aoRefazer}
      />
      {children}
      {incompleta ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Resposta incompleta. Tente novamente para concluir.
        </p>
      ) : null}
      {partes?.map((parte, indice) =>
        parte.tipo === 'painel' ? (
          <PainelDaConversa key={indice} painel={parte} />
        ) : parte.tipo === 'proximos-dias' ? (
          <ProximosDiasNaConversa key={indice} parte={parte} />
        ) : parte.tipo === 'lua-de-hoje' ? (
          <LuaDeHojeNaConversa key={indice} parte={parte} />
        ) : parte.tipo === 'periodo-atual' ? (
          <PeriodoAtualNaConversa key={indice} parte={parte} />
        ) : (
          <PontoDoMapaNaConversa
            key={indice}
            ponto={parte}
            aoPerguntar={aoPerguntar}
            desabilitado={ocupada}
          />
        )
      )}
      {imagem ? (
        <PlanFeatureGate features={['chat_images']} ocultar>
          <ImagemDaConversa
            key={`${imagem.turnoId}:${imagem.estado}`}
            imagem={imagem}
          />
        </PlanFeatureGate>
      ) : null}
    </div>
  );
}
