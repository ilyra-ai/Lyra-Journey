'use client';

import { Suspense, useEffect, useState } from 'react';
import { ConversasDoChat } from '@/components/chat/ConversasDoChat';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { SplashScreen } from '@/components/SplashScreen';
import { ChatAssistantContent } from '@/components/chat/ChatAssistantContent';
import { usePlanFeatureAccess } from '@/hooks/use-plan-feature-access';
import { isPlanFeatureEnabled } from '@/lib/plans/access';
import { useAccountSubscription } from '@/hooks/use-account-subscription';
import { PlanUpgradeNotice } from '@/components/subscription/PlanUpgradeNotice';
import { perguntaDaBusca, pontoDaBusca } from '@/lib/astrology/ponto-do-mapa';
import { PLANO_DE_BASE } from '@/types/subscription';
import {
  descartarRascunho,
  guardarConversaAtiva,
  lerRascunho,
} from '@/lib/chat/conversa-ativa';

function ConversaSelecionada() {
  const { session } = useAuth();
  const busca = useSearchParams();
  const router = useRouter();
  const { data: subscription, loading } = useAccountSubscription();
  const salvarHistorico = isPlanFeatureEnabled(subscription, 'chat_history');
  const id = salvarHistorico ? busca.get('conversa') : null;
  const mensagem = salvarHistorico ? busca.get('mensagem') : null;
  // Pergunta vinda de um ponto do mapa (tarefa 187): só o texto da pergunta
  // e o identificador do planeta, nunca dados de nascimento.
  const ponto = pontoDaBusca(busca.get('ponto'));
  const usuario = session?.user.id ?? null;
  // Rascunho trazido do chat do painel ao ampliar (tarefa 147.CHAT.02).
  const [rascunhoDoPainel] = useState(() =>
    usuario ? lerRascunho(usuario) : null
  );
  useEffect(() => {
    if (usuario) descartarRascunho(usuario);
  }, [usuario]);
  const rascunho = ponto
    ? perguntaDaBusca(busca.get('pergunta'))
    : rascunhoDoPainel;
  // Pergunta da Carta do dia (tarefa 343): vai direto para a Lyra.
  const perguntaDaCarta =
    !ponto && busca.get('origem') === 'carta'
      ? perguntaDaBusca(busca.get('pergunta'))
      : null;
  // A conversa aberta aqui é a mesma que o painel retoma.
  const lembrar = (conversa: string | null) => {
    if (usuario && salvarHistorico) guardarConversaAtiva(usuario, conversa);
  };
  const [gavetaAberta, setGavetaAberta] = useState(false);
  if (loading) return <p role="status">Carregando conversa…</p>;
  // Histórico dentro do próprio chat (tarefas 231 a 233): coluna no desktop
  // e gaveta no celular e no tablet. Abrir ou começar uma conversa troca a
  // URL, e a chave do chat recria a conversa certa.
  const abrir = (conversa: string) => {
    setGavetaAberta(false);
    lembrar(conversa);
    router.push(`/chat?conversa=${encodeURIComponent(conversa)}`, {
      scroll: false,
    });
  };
  const nova = () => {
    setGavetaAberta(false);
    lembrar(null);
    router.push('/chat', { scroll: false });
  };
  return (
    <ChatAssistantContent
      key={`${session?.user.id ?? 'visitante'}:${id ?? 'nova'}:${mensagem ?? ''}:${salvarHistorico}`}
      salvarHistorico={salvarHistorico}
      conversaId={id}
      mensagemId={mensagem}
      rascunho={rascunho}
      pontoDoMapa={ponto}
      perguntaAutomatica={perguntaDaCarta}
      conversas={
        salvarHistorico
          ? ({ acoes, rodape }) => (
              <ConversasDoChat
                conversaAtual={id}
                aoAbrir={abrir}
                aoNovaConversa={nova}
                acoes={acoes}
                rodape={rodape}
                className="h-full"
              />
            )
          : null
      }
      gavetaAberta={gavetaAberta}
      aoMudarGaveta={setGavetaAberta}
      aoAbrirConversa={(conversa) => {
        lembrar(conversa);
        if (conversa !== id || mensagem)
          router.replace(
            conversa
              ? `/chat?conversa=${encodeURIComponent(conversa)}`
              : '/chat',
            { scroll: false }
          );
      }}
    />
  );
}

export default function ChatPage() {
  const { session } = useAuth();
  const {
    subscription,
    enabled: chatEnabled,
    loading: subscriptionLoading,
  } = usePlanFeatureAccess('ai_chat_messages');

  if (session === undefined || subscriptionLoading) {
    return <SplashScreen />;
  }

  if (!session) {
    return null;
  }

  return (
    // Sem o convite de apresentação no chat (tarefa 237): a conversa
    // ocupa o topo; o convite segue nas demais páginas.
    <AppShell
      ajustarAoViewport={chatEnabled}
      mostrarApresentacao={!chatEnabled}
      contentClassName="py-3 md:py-4"
    >
      {chatEnabled ? (
        <Suspense fallback={<p role="status">Carregando conversa…</p>}>
          <ConversaSelecionada />
        </Suspense>
      ) : (
        <PlanUpgradeNotice
          currentPlanKey={subscription?.plan.key ?? PLANO_DE_BASE}
          title="Assistente IA indisponível"
          description="As conversas com a Lyra não fazem parte do seu plano atual. Conheça os planos que incluem este recurso."
        />
      )}
    </AppShell>
  );
}
