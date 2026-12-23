'use client';
import Image from 'next/image';
import Link from 'next/link';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import gaveta from './GavetaDeConversas.module.css';
import { cn } from '@/lib/utils';
import { TOKENS_ESGOTADOS } from '@/lib/tokens/mensagens';
import { interromperLeituraDoChat } from '@/lib/voz/controlador';
import { AnexosDaConversa, type ControleDosAnexos } from './AnexosDaConversa';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';
import type { ImagemDoTurno } from '@/lib/chat/tipos';

import React, {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowDown,
  BookOpen,
  Brain,
  Calendar,
  HeartPulse,
  Info,
  KeyRound,
  LayoutDashboard,
  PanelLeft,
  Paperclip,
  Plus,
  SquarePen,
  Waves,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useConversaLyra } from '@/hooks/use-conversa-lyra';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { useLocalStorageValue } from '@/hooks/use-local-storage-value';
import { escalaTexto } from '@/lib/site-page-config/runtime';
import { MensagemDaConversa } from './MensagemDaConversa';
import type { ParteDoChat } from '@/lib/chat/partes';
import { sugestoesDoDia } from '@/lib/chat/sugestoes-do-dia';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import { MemoriaDaLyra } from './MemoriaDaLyra';
import { PesquisaDeConversas } from './PesquisaDeConversas';
import { useIsAdmin } from '@/hooks/use-is-admin';
import {
  AvaliacaoDaResposta,
  ControleDeTreinamento,
  useTreinamentoDoChat,
} from './TreinamentoDoChat';

/**
 * Chat com a Lyra: uma coluna que aproveita a área disponível do app, no
 * padrão das interfaces de conversa de 2026. Sem conversa, a tela mostra a
 * Lyra, a mensagem de boas-vindas e as perguntas prontas em cartões; com
 * conversa, só as mensagens e o campo de envio fixo embaixo. O que antes
 * ocupava a lateral (perguntas repetidas e a explicação das camadas) foi
 * para o botão de informações, junto da chave própria (BYOK). Todos os
 * textos continuam vindo da configuração publicada no page builder.
 */

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  turnoId?: string;
  anexos?: string[];
  imagem?: ImagemDoTurno | null;
  partes?: ParteDoChat[];
  emFluxo?: boolean;
  incompleta?: boolean;
  favorita?: boolean;
}

const WELCOME_MESSAGE_ID = 'boas-vindas';
const BYOK_STORAGE_KEY = 'lyra_byok_api_key';
// Mesmo limite da rota `ask-ai-assistant` (antes o campo aceitava 4000 e o
// servidor recusava a pergunta acima de 2000).
const LIMITE_DA_PERGUNTA = 2000;

type IntegrationItem = {
  icon: React.ElementType;
  title: string;
  description: string;
};

const integrations: IntegrationItem[] = [
  {
    icon: Brain,
    title: 'Seus dados de hoje',
    description:
      'Cada resposta cruza as suas métricas de hoje e de ontem, os seus objetivos e o céu do dia, calculados nos motores da Lyra.',
  },
  {
    icon: Calendar,
    title: 'O seu dia',
    description:
      'Pergunte "como vai ser o meu dia?": o chat responde com os períodos, focos e cuidados do coach diário.',
  },
  {
    icon: BookOpen,
    title: 'Perfil e objetivos',
    description:
      'O seu nome, os objetivos e o mapa de nascimento do perfil moldam a linguagem e a direção das orientações.',
  },
  {
    icon: HeartPulse,
    title: 'Sinais do corpo',
    description:
      'Sono, energia, estresse e as leituras dos seus dispositivos ajudam a priorizar respostas gentis e realistas.',
  },
  {
    icon: Waves,
    title: 'Privacidade',
    description:
      'No Modo Privacidade a conversa fica só com o motor da Lyra, sem enviar nada a modelos externos.',
  },
];

function SobreOChat({
  titulo,
  descricao,
  rotulo,
  explicacao,
  chave,
  aoMudarChave,
  privacidade,
  variante = 'botao',
}: {
  titulo: string;
  descricao: string;
  rotulo: string;
  explicacao: string;
  chave: string;
  aoMudarChave: (valor: string) => void;
  privacidade: boolean;
  /** "linha": item do rodapé da lateral de conversas (tarefa 237). */
  variante?: 'botao' | 'linha';
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        {variante === 'linha' ? (
          <Button
            variant="ghost"
            className="w-full justify-start gap-2.5 px-2 font-normal"
          >
            <Info aria-hidden="true" />
            {rotulo}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" className="gap-1.5">
            <Info aria-hidden="true" />
            <span className="hidden sm:inline">{rotulo}</span>
            <span className="sr-only sm:hidden">{rotulo}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side={variante === 'linha' ? 'top' : undefined}
        aria-label={titulo}
        className="w-[min(24rem,calc(100vw-2rem))] border-border bg-popover p-0"
      >
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-semibold tracking-tight text-foreground">
            {titulo}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {descricao}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {explicacao}
          </p>
        </div>
        {/* Rolável em telas baixas: focável para quem usa o teclado. */}
        <ul
          tabIndex={0}
          aria-label={titulo}
          className="max-h-[40dvh] space-y-3 overflow-y-auto px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
        >
          {integrations.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cosmic-light text-cosmic-strong">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {item.title}
                  </span>
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {item.description}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-border bg-background px-5 py-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            Sua própria chave do Gemini (opcional)
          </p>
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            Fica salva só neste navegador e acompanha cada pergunta até o
            servidor da Lyra, que a repassa ao Gemini sem gravá-la.
          </p>
          <Input
            type="password"
            placeholder="AIza..."
            aria-label="Chave da API do Gemini (opcional)"
            autoComplete="off"
            value={chave}
            onChange={(e) => aoMudarChave(e.target.value)}
            className="h-9 bg-card text-xs"
          />
          <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
            {chave
              ? privacidade
                ? 'Chave salva neste navegador, mas não enviada: o Modo Privacidade está ativo.'
                : 'Chave salva neste navegador.'
              : 'Nenhuma chave salva: a Lyra responde com o modelo da plataforma.'}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ChatAssistantContent({
  conversaId = null,
  aoAbrirConversa,
  salvarHistorico = true,
  mensagemId = null,
  conversas = null,
  gavetaAberta = false,
  aoMudarGaveta,
  rascunho = null,
  pontoDoMapa = null,
  perguntaAutomatica = null,
}: {
  /** Pergunta enviada sozinha ao abrir, como a da Carta do dia (tarefa 343). */
  perguntaAutomatica?: string | null;
  /** Pergunta pronta para revisar antes de enviar (tarefa 187). */
  rascunho?: string | null;
  /** Ponto do mapa de onde veio a pergunta, para voltar a ele. */
  pontoDoMapa?: { graha: string; nome: string } | null;
  salvarHistorico?: boolean;
  conversaId?: string | null;
  mensagemId?: string | null;
  aoAbrirConversa?: (id: string | null) => void;
  /**
   * Lateral de conversas (tarefas 231 a 233 e 237): coluna no desktop e
   * gaveta no celular e no tablet. Recebe a busca e o rodapé da lateral.
   */
  conversas?:
    | ((pecas: {
        acoes: React.ReactNode;
        rodape: React.ReactNode;
      }) => React.ReactNode)
    | null;
  gavetaAberta?: boolean;
  aoMudarGaveta?: (aberta: boolean) => void;
} = {}) {
  const administrador = useIsAdmin();
  const treino = useTreinamentoDoChat(administrador);
  const [anexos, setAnexos] = useState<string[]>([]);
  const [consentimentoAnexos, setConsentimentoAnexos] = useState(false);
  const controleDosAnexos = useRef<ControleDosAnexos>(null);
  const historico = useConversaLyra(
    conversaId,
    aoAbrirConversa,
    salvarHistorico,
    mensagemId
  );
  const { config: appConfig } = usePublicSitePageConfig('app');
  const { privacyMode } = usePrivacyMode();
  const chatConfig = appConfig.chat;

  // A saudação é publicada no construtor; as mensagens vêm do histórico real.
  const messages = useMemo<Message[]>(
    () => [
      { id: WELCOME_MESSAGE_ID, text: chatConfig.welcomeMessage, sender: 'ai' },
      ...historico.turnos.flatMap<Message>((turno) => [
        {
          id: `${turno.id}:pergunta`,
          text: turno.pergunta,
          sender: 'user',
          anexos: turno.anexos,
          turnoId: turno.id,
        },
        ...(turno.resposta
          ? [
              {
                id: `${turno.id}:resposta`,
                text: turno.resposta,
                sender: 'ai' as const,
                turnoId: turno.id,
                imagem: turno.imagem,
                partes: turno.partes,
                emFluxo: turno.estado === 'processando',
                incompleta: turno.estado === 'erro',
                favorita: turno.favorita,
              },
            ]
          : []),
      ]),
    ],
    [chatConfig.welcomeMessage, historico.turnos]
  );
  const semConversa = historico.turnos.length === 0;
  const isTyping = historico.enviando;
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [storedApiKey, setStoredApiKey] =
    useLocalStorageValue(BYOK_STORAGE_KEY);
  const userApiKey = storedApiKey ?? '';
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const posicaoAnterior = useRef<{ altura: number; topo: number } | null>(null);
  const alvoEncontrado = useRef(false);

  const [abertura] = useState(() => new Date());
  const quickReplies = useMemo(
    () => sugestoesDoDia(chatConfig.quickReplies, abertura),
    [chatConfig.quickReplies, abertura]
  );

  // Rola só a lista de mensagens (a janela fica parada).
  const scrollToBottom = (smooth = true) => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  useEffect(() => {
    if (mensagemId && !alvoEncontrado.current) return;
    if (isNearBottom) {
      scrollToBottom();
    }
  }, [mensagemId, isNearBottom, isTyping, messages]);

  useEffect(() => {
    if (!mensagemId || alvoEncontrado.current || historico.carregando) return;
    const elemento =
      document.getElementById(`resposta-${mensagemId}`) ??
      document.getElementById(`pergunta-${mensagemId}`);
    if (elemento) {
      alvoEncontrado.current = true;
      elemento.scrollIntoView({ block: 'center', behavior: 'instant' });
      elemento.focus({ preventScroll: true });
    }
  }, [mensagemId, messages, historico.carregando]);

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    const posicao = posicaoAnterior.current;
    if (container && posicao && !historico.carregando) {
      container.scrollTop =
        posicao.topo + container.scrollHeight - posicao.altura;
      posicaoAnterior.current = null;
    }
  }, [messages, historico.carregando]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

      setShowScrollButton(distanceFromBottom > 100);
      setIsNearBottom(distanceFromBottom < 50);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const pontoEnviado = useRef(false);
  const handleSendMessage = async (text: string) => {
    setIsNearBottom(true);
    // Só a primeira pergunta vinda do mapa leva o ponto (tarefa 180).
    const ponto =
      pontoDoMapa && !pontoEnviado.current ? pontoDoMapa.graha : undefined;
    if (ponto) pontoEnviado.current = true;
    const concluido = await historico.enviar(
      text,
      privacyMode ? '' : userApiKey,
      undefined,
      false,
      anexos,
      consentimentoAnexos,
      ponto
    );
    setConsentimentoAnexos(false);
    if (concluido) setAnexos([]);
  };

  // Envia a pergunta pronta uma vez só e tira-a da URL, para recarregar a
  // página não perguntar de novo.
  const perguntaEnviada = useRef(false);
  // Conversa nova, sem anexos: a pergunta vai direto ao histórico da Lyra.
  const enviarPerguntaPronta = useEffectEvent((texto: string) => {
    void historico.enviar(
      texto,
      privacyMode ? '' : userApiKey,
      undefined,
      false,
      [],
      false
    );
  });
  useEffect(() => {
    if (!perguntaAutomatica || perguntaEnviada.current) return;
    if (historico.carregando) return;
    // Agendado com limpeza: se o componente for desmontado antes (como no
    // ensaio de montagem do Strict Mode), o envio não sai nem é cancelado
    // no meio pela limpeza da conversa.
    const envio = window.setTimeout(() => {
      perguntaEnviada.current = true;
      const url = new URL(window.location.href);
      url.searchParams.delete('origem');
      url.searchParams.delete('pergunta');
      window.history.replaceState(
        window.history.state,
        '',
        url.pathname + url.search + url.hash
      );
      enviarPerguntaPronta(perguntaAutomatica);
    }, 0);
    return () => window.clearTimeout(envio);
  }, [perguntaAutomatica, historico.carregando]);

  const handleRegenerate = async (turnoId?: string) => {
    const turno = historico.turnos.find((item) => item.id === turnoId);
    if (turno)
      await historico.enviar(
        turno.pergunta,
        privacyMode ? '' : userApiKey,
        turno,
        false,
        anexos,
        consentimentoAnexos
      );
    setConsentimentoAnexos(false);
    setAnexos([]);
  };

  const novaConversa = () => {
    interromperLeituraDoChat();
    historico.novaConversa();
    setAnexos([]);
    setConsentimentoAnexos(false);
    setIsNearBottom(true);
  };

  const verMeusDados = () => {
    setIsNearBottom(true);
    void historico.enviar(
      'Mostre meu painel com os registros recentes.',
      privacyMode ? '' : userApiKey,
      undefined,
      true
    );
  };
  const ocupado = isTyping || historico.carregando || historico.depois !== null;
  // Onde a gaveta de conversas é montada (tarefa 329).
  const [areaDoChat, setAreaDoChat] = React.useState<HTMLDivElement | null>(
    null
  );

  // Busca e rodapé da lateral (tarefa 237): na coluna do desktop e na
  // gaveta do celular.
  const pecasDaLateral = () => ({
    acoes: salvarHistorico ? (
      <PesquisaDeConversas
        variante="linha"
        aoAlterarFavorito={historico.atualizar}
      />
    ) : null,
    rodape: (
      <>
        <PlanFeatureGate features={['lyra_memory']} ocultar>
          <MemoriaDaLyra variante="linha" />
        </PlanFeatureGate>
        {chatConfig.showIntegrations ? (
          <SobreOChat
            variante="linha"
            titulo={chatConfig.integrationsTitle}
            descricao={chatConfig.pageDescription}
            rotulo={chatConfig.integrationsButtonLabel}
            explicacao={chatConfig.integrationsDescription}
            chave={userApiKey}
            aoMudarChave={(valor) =>
              setStoredApiKey(valor.length > 0 ? valor : null)
            }
            privacidade={privacyMode}
          />
        ) : null}
      </>
    ),
  });

  // "+" do campo (tarefa 237): substitui a barra de Anexos e o botão "Ver
  // meus dados no chat", que continuam com as mesmas regras de bloqueio.
  const menuMais = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          aria-label="Adicionar anexos ou dados à conversa"
        >
          <Plus className="size-5" aria-hidden="true" />
          {anexos.length ? (
            <span className="sr-only">
              , {anexos.length} anexo(s) selecionado(s)
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-64">
        {salvarHistorico ? (
          <DropdownMenuItem
            disabled={ocupado || privacyMode}
            onSelect={() => {
              // Depois de o menu fechar, para o foco ir ao diálogo.
              window.requestAnimationFrame(() =>
                controleDosAnexos.current?.abrir()
              );
            }}
          >
            <Paperclip aria-hidden="true" />
            Anexos privados{anexos.length ? ` (${anexos.length})` : ''}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem disabled={ocupado} onSelect={verMeusDados}>
          <LayoutDashboard aria-hidden="true" />
          Ver meus dados no chat
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const coluna = (
    <section
      aria-labelledby="titulo-do-chat"
      className="flex min-h-0 w-full min-w-0 flex-1 flex-col"
    >
      {/* Topo mínimo (tarefa 237): só "Lyra" na fonte de título e o
          contexto discreto; no celular, menu e nova conversa nas pontas. */}
      <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 pb-1 lg:flex lg:items-center lg:justify-between">
        {/* Tarefa 331: no celular e no tablet, "Nova conversa" fica logo
            abaixo do botão de abrir e recolher as conversas, à esquerda.
            Tarefa 358: os dois menores (36 px), com área de toque de 44 px
            pela margem invisível do ::after. O min-h-0!/min-w-0! anula o
            mínimo global de toque do globals.css (fora de @layer, vence
            utilitários comuns), que aqui já está garantido pelo ::after. */}
        <div className="flex flex-col items-start gap-1 justify-self-start lg:hidden">
          {conversas ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative size-9 min-h-0! min-w-0! rounded-full after:absolute after:-inset-1 after:content-['']"
              aria-label="Abrir conversas"
              aria-expanded={gavetaAberta}
              onClick={() => aoMudarGaveta?.(true)}
            >
              <PanelLeft className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative size-9 min-h-0! min-w-0! rounded-full after:absolute after:-inset-1 after:content-['']"
            onClick={novaConversa}
            disabled={isTyping}
            aria-label="Nova conversa"
          >
            <SquarePen className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {/* h2: o h1 da página é o título do cabeçalho do app. */}
        <h2
          id="titulo-do-chat"
          className="truncate pt-1 text-center font-display text-3xl leading-tight text-foreground lg:pt-0 lg:text-left"
        >
          {chatConfig.assistantTitle}
        </h2>
        <div className="flex min-w-0 items-center justify-end gap-1">
          <p className="hidden text-xs text-muted-foreground lg:block">
            Mapa védico · Lahiri
          </p>
          {conversas ? null : (
            <div className="hidden items-center gap-1 lg:flex">
              {pecasDaLateral().rodape}
            </div>
          )}
          {administrador ? <ControleDeTreinamento treino={treino} /> : null}
        </div>
      </header>
      {!salvarHistorico ? (
        <p className="shrink-0 pt-1 text-center text-xs leading-5 text-muted-foreground lg:text-left">
          Esta conversa fica apenas nesta página. Seu plano não inclui salvar o
          histórico.
        </p>
      ) : null}

      <div
        ref={messagesContainerRef}
        tabIndex={0}
        role="region"
        aria-label="Mensagens da conversa"
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain py-5 pr-1 focus-visible:outline-2 focus-visible:outline-ring"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'hsl(var(--control)) transparent',
        }}
      >
        {historico.antes !== null ? (
          <Button
            variant="outline"
            size="sm"
            disabled={historico.carregando}
            onClick={() => {
              const container = messagesContainerRef.current;
              if (container)
                posicaoAnterior.current = {
                  altura: container.scrollHeight,
                  topo: container.scrollTop,
                };
              setIsNearBottom(false);
              void historico.carregarAnteriores();
            }}
          >
            Carregar mensagens anteriores
          </Button>
        ) : null}
        {historico.carregando ? (
          <p role="status" className="py-4 text-sm text-muted-foreground">
            Carregando conversa…
          </p>
        ) : null}
        {historico.indisponivel ? (
          // Conversa apagada ou de outra conta (tarefa 147.CHAT.02): a
          // próxima mensagem começa uma conversa nova.
          <p
            role="status"
            className="mx-auto mb-4 max-w-[760px] rounded-2xl bg-foreground/[0.05] px-4 py-3 text-sm text-muted-foreground"
          >
            Essa conversa não está mais disponível. A sua próxima mensagem
            começa uma conversa nova.
          </p>
        ) : null}
        {historico.erro ? (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{historico.erro}</AlertDescription>
            {historico.erro === TOKENS_ESGOTADOS ? (
              // Tokens do plano esgotados (tarefa 389): repetir não adianta,
              // o caminho é comprar um pacote.
              <Button asChild variant="outline" size="sm">
                <Link href="/planos#seus-tokens">💰 Comprar tokens</Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={isTyping || historico.carregando}
                onClick={() => {
                  const falhou = historico.turnos.findLast(
                    (turno) => turno.estado === 'erro'
                  );
                  if (falhou) void handleRegenerate(falhou.id);
                  else historico.atualizar();
                }}
              >
                Tentar novamente
              </Button>
            )}
          </Alert>
        ) : null}
        {!isTyping &&
        historico.turnos.some((turno) => turno.estado === 'processando') ? (
          <Alert className="mb-4">
            <AlertDescription>
              Uma resposta ainda está sendo preparada. Atualize a conversa em
              instantes.
            </AlertDescription>
            <Button variant="ghost" size="sm" onClick={historico.atualizar}>
              Atualizar conversa
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const pendente = historico.turnos.find(
                  (turno) => turno.estado === 'processando'
                );
                if (pendente) void handleRegenerate(pendente.id);
              }}
            >
              Tentar concluir resposta
            </Button>
          </Alert>
        ) : null}
        {semConversa && !historico.carregando && !historico.erro ? (
          // Começo da conversa (tarefa 237): só o convite; as sugestões
          // ficam logo acima do campo.
          <div className="flex min-h-full flex-col items-center justify-center gap-3 px-2 text-center">
            <h3
              className="max-w-xl font-[family-name:var(--font-celestial-editorial)] text-4xl font-normal leading-tight text-foreground sm:text-4xl"
              style={{
                fontSize: escalaTexto('pagina', appConfig.typography.pageTitle),
              }}
            >
              {chatConfig.pageTitle}
            </h3>
            <p className="hidden max-w-lg text-sm leading-relaxed text-muted-foreground sm:block">
              {chatConfig.welcomeMessage}
            </p>
          </div>
        ) : (
          <div
            // Coluna de leitura de 760 px (tarefas 230 e 237): a conversa não
            // se espalha nem fica presa à esquerda em telas largas.
            className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-1"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-labelledby="titulo-do-chat"
          >
            {messages.map((msg, index) => (
              <div
                key={msg.id}
                id={
                  msg.turnoId
                    ? `${msg.sender === 'ai' ? 'resposta' : 'pergunta'}-${msg.turnoId}`
                    : undefined
                }
                tabIndex={msg.turnoId === mensagemId ? -1 : undefined}
                className="animate-in fade-in-50 slide-in-from-bottom-2 motion-reduce:animate-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-ring"
              >
                <MensagemDaConversa
                  densidade="completo"
                  texto={msg.text}
                  daPessoa={msg.sender === 'user'}
                  emFluxo={msg.emFluxo}
                  incompleta={msg.incompleta}
                  favorita={msg.favorita}
                  partes={msg.partes}
                  imagem={msg.imagem}
                  aoPerguntar={(texto) => void handleSendMessage(texto)}
                  ocupada={isTyping || historico.carregando}
                  aoFavoritar={
                    salvarHistorico &&
                    msg.sender === 'ai' &&
                    msg.turnoId &&
                    !msg.emFluxo &&
                    !msg.incompleta
                      ? (valor) =>
                          historico.definirFavorita(msg.turnoId!, valor)
                      : undefined
                  }
                  aoRefazer={
                    msg.sender === 'ai' &&
                    index > 0 &&
                    !isTyping &&
                    !historico.carregando
                      ? () => void handleRegenerate(msg.turnoId)
                      : undefined
                  }
                >
                  {treino.ativo &&
                  msg.sender === 'ai' &&
                  msg.turnoId &&
                  !msg.emFluxo &&
                  !msg.incompleta ? (
                    <AvaliacaoDaResposta
                      turnoId={msg.turnoId}
                      treino={treino}
                    />
                  ) : null}
                  {msg.anexos?.length ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2 self-start"
                      disabled={isTyping}
                      onClick={() => {
                        setAnexos(msg.anexos ?? []);
                        setConsentimentoAnexos(false);
                      }}
                    >
                      Selecionar os {msg.anexos.length} anexos deste envio
                    </Button>
                  ) : null}
                </MensagemDaConversa>
              </div>
            ))}

            {isTyping ? <TypingIndicator /> : null}
          </div>
        )}
      </div>

      <div className="relative shrink-0 pt-2">
        {/* Mesma coluna da conversa; o campo tem até 820 px (tarefa 237). */}
        <div className="mx-auto flex w-full max-w-[820px] flex-col gap-2">
          {historico.depois !== null ? (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <p className="text-sm text-muted-foreground">
                Você abriu um trecho antigo da conversa.
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={historico.carregando}
                onClick={() => {
                  setIsNearBottom(false);
                  void historico.carregarSeguintes();
                }}
              >
                Carregar mensagens seguintes
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={historico.carregando}
                onClick={() => {
                  historico.irParaRecentes();
                  setIsNearBottom(true);
                }}
              >
                Ir às mais recentes
              </Button>
            </div>
          ) : null}
          {showScrollButton ? (
            <button
              onClick={() => {
                scrollToBottom();
                setIsNearBottom(true);
              }}
              type="button"
              className="absolute -top-14 left-1/2 z-20 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-colors hover:bg-muted"
              aria-label="Voltar para o final da conversa"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
          {semConversa &&
          !historico.carregando &&
          chatConfig.showQuickReplies &&
          quickReplies.length > 0 ? (
            <section aria-labelledby="sugestoes-do-chat">
              <h3 id="sugestoes-do-chat" className="sr-only">
                {chatConfig.quickRepliesTitle}
              </h3>
              {/* Pílulas de uma linha: carrossel no celular, centralizadas no
                  desktop (tarefa 265). */}
              <ul className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] md:flex-wrap md:justify-center md:overflow-visible">
                {quickReplies.map((reply) => (
                  <li key={reply} className="shrink-0 snap-start">
                    <button
                      type="button"
                      onClick={() => void handleSendMessage(reply)}
                      disabled={isTyping}
                      className="flex min-h-9 items-center whitespace-nowrap rounded-full border border-border/70 bg-card/70 px-3.5 py-1.5 text-caption text-foreground transition-colors hover:border-primary/50 hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                    >
                      {reply}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {isTyping ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={historico.interromper}
              >
                Interromper resposta
              </Button>
            </div>
          ) : null}
          {salvarHistorico ? (
            <AnexosDaConversa
              controle={controleDosAnexos}
              obterConversa={historico.obterConversa}
              conversaAtual={historico.conversaAtual}
              desabilitado={ocupado || privacyMode}
              selecionados={anexos}
              aoSelecionar={setAnexos}
              consentimento={consentimentoAnexos}
              aoConsentir={setConsentimentoAnexos}
            />
          ) : null}
          {anexos.length ? (
            <div className="flex flex-wrap items-center gap-x-2 px-2 text-xs text-muted-foreground">
              <p>
                {anexos.length} arquivo(s) selecionado(s).{' '}
                {consentimentoAnexos
                  ? 'Leitura autorizada para esta pergunta.'
                  : 'Abra Anexos privados no "+" e autorize a leitura antes de enviar.'}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAnexos([]);
                  setConsentimentoAnexos(false);
                }}
              >
                Limpar seleção de anexos
              </Button>
            </div>
          ) : null}
          {pontoDoMapa ? (
            <p className="px-2 text-xs text-muted-foreground">
              Pergunta sobre {pontoDoMapa.nome} no seu mapa.{' '}
              <Link
                href={`/?ponto=${pontoDoMapa.graha}`}
                className="underline underline-offset-2"
              >
                Voltar ao ponto no mapa
              </Link>
            </p>
          ) : null}
          <ChatInput
            onSendMessage={handleSendMessage}
            textoInicial={rascunho ?? ''}
            inicio={menuMais}
            contexto={
              <span
                className="rounded-full px-2.5 py-1 text-xs text-muted-foreground"
                title="A Lyra responde com o seu mapa e os seus dados de hoje"
              >
                Mapa e dia
                <span className="sr-only">
                  : a Lyra responde com o seu mapa e os seus dados de hoje
                </span>
              </span>
            }
            disabled={
              isTyping ||
              historico.carregando ||
              historico.depois !== null ||
              (anexos.length > 0 && (!consentimentoAnexos || privacyMode)) ||
              Boolean(historico.erro && semConversa)
            }
            maxLength={LIMITE_DA_PERGUNTA}
            placeholder={chatConfig.inputPlaceholder}
          />
          <p className="text-center text-micro leading-4 text-muted-foreground">
            {chatConfig.emptyStateHint}
          </p>
        </div>
      </div>
    </section>
  );

  if (!conversas) return coluna;
  return (
    <div
      ref={setAreaDoChat}
      className="relative flex min-h-0 w-full min-w-0 flex-1 gap-6"
    >
      {/* Lateral de conversas no desktop (tarefa 237): fundo levemente
          diferenciado, sem borda. */}
      <aside className="hidden w-[264px] shrink-0 flex-col rounded-[22px] bg-foreground/[0.035] p-2.5 lg:flex">
        {conversas(pecasDaLateral())}
      </aside>
      <Sheet open={gavetaAberta} onOpenChange={aoMudarGaveta}>
        {/* Tarefa 329: a gaveta abre dentro da área do chat, abaixo do
            cabeçalho do app, e não por cima da página inteira. */}
        <SheetContent
          side="left"
          container={areaDoChat}
          className={cn('flex w-80 max-w-[88vw] flex-col', gaveta.gaveta)}
        >
          {/* Tarefa 329: cabeçalho com a esfera da Lyra, como os diálogos do
              chat, e um só recuo para título, ações e conversas. */}
          <SheetHeader className={gaveta.cabecalho}>
            <Image
              src={esfera}
              alt=""
              sizes="44px"
              className={gaveta.selo}
              priority
            />
            <div className="min-w-0">
              <SheetTitle className={gaveta.titulo}>Conversas</SheetTitle>
              <SheetDescription className={gaveta.descricao}>
                Suas conversas com a Lyra
              </SheetDescription>
            </div>
          </SheetHeader>
          <hr className={gaveta.divisa} />
          <div className={gaveta.lista}>{conversas(pecasDaLateral())}</div>
        </SheetContent>
      </Sheet>
      {coluna}
    </div>
  );
}
