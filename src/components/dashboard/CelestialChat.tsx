'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ChevronRight,
  Maximize2,
  Paperclip,
  Send,
  Sparkles,
  SquarePen,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  entregarRascunho,
  guardarConversaAtiva,
  lerConversaAtiva,
} from '@/lib/chat/conversa-ativa';
import { usePlanFeatureAccess } from '@/hooks/use-plan-feature-access';
import { useConversaLyra } from '@/hooks/use-conversa-lyra';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { useLocalStorageValue } from '@/hooks/use-local-storage-value';
import { isPlanFeatureEnabled } from '@/lib/plans/access';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogPortal,
} from '@/components/ui/dialog';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { SimboloILyra } from '@/components/marca/ilyra/SimboloILyra';
import { cn } from '@/lib/utils';
import { MensagemDaConversa } from '@/components/chat/MensagemDaConversa';
import styles from './CelestialDashboard.module.css';

const ChatCompleto = dynamic(
  () =>
    import('@/components/chat/ChatAssistantContent').then(
      (m) => m.ChatAssistantContent
    ),
  {
    loading: () => <p role="status">Abrindo conversa…</p>,
  }
);

/**
 * Conversa com a Lyra no painel. Fechada, é o botão flutuante dourado do
 * canto inferior direito (pedido do titular em 14/12/2026, tarefa 240: "o
 * card converse com Lyra transformar ele em um botao ... e quando clicar ai
 * abre o chat"); aberta, é um painel no canto (tela cheia no celular) com as
 * sugestões, as mensagens e o campo de texto, com o mesmo transporte,
 * privacidade e histórico do chat.
 */
export function CelestialChat({ nome }: { nome?: string | null }) {
  const { session } = useAuth();
  const usuario = session?.user.id ?? null;
  // A chave recria o chat ao trocar de conta: nada da conversa de uma conta
  // passa para a outra (tarefa 147.CHAT.02).
  return (
    <ChatDoPainel key={usuario ?? 'sem-conta'} nome={nome} usuario={usuario} />
  );
}

function ChatDoPainel({
  nome,
  usuario,
}: {
  nome?: string | null;
  usuario: string | null;
}) {
  const { enabled, loading, subscription } =
    usePlanFeatureAccess('ai_chat_messages');
  const salvar = isPlanFeatureEnabled(subscription, 'chat_history');
  const { privacyMode } = usePrivacyMode();
  const [chave] = useLocalStorageValue('lyra_byok_api_key');
  const [texto, setTexto] = useState('');
  const [anexosAberto, setAnexosAberto] = useState(false);
  const [ampliado, setAmpliado] = useState(false);
  const saudacao = nome?.trim()
    ? `Oi, ${nome.trim()}. Como posso te ajudar hoje?`
    : 'Oi! Como posso te ajudar hoje?';
  const campo = useRef<HTMLTextAreaElement>(null);
  // Conversa ativa desta aba (tarefa 147.CHAT.02): a mesma no painel, na
  // janela de anexos e no /chat, e retomada ao recarregar a página.
  const [ativa, setAtiva] = useState(() =>
    usuario ? lerConversaAtiva(usuario) : null
  );
  const enviouNaJanela = useRef(false);
  const lembrar = (id: string | null) => {
    setAtiva(id);
    if (usuario) guardarConversaAtiva(usuario, id);
  };
  const conversa = useConversaLyra(ativa, lembrar, salvar);
  const conversaAtiva = conversa.indisponivel ? null : ativa;
  useEffect(() => {
    // Apagada em outra aba ou já não é desta conta: a próxima mensagem
    // começa outra conversa.
    if (conversa.indisponivel && usuario) guardarConversaAtiva(usuario, null);
  }, [conversa.indisponivel, usuario]);
  useLayoutEffect(() => {
    const elemento = campo.current;
    if (!elemento) return;
    const ajustar = () => {
      elemento.style.height = 'auto';
      elemento.style.height = `${elemento.scrollHeight}px`;
    };
    ajustar();
    let larguraAnterior = elemento.parentElement?.clientWidth;
    const observador = new ResizeObserver(() => {
      const largura = elemento.parentElement?.clientWidth;
      if (largura === larguraAnterior) return;
      larguraAnterior = largura;
      ajustar();
    });
    if (elemento.parentElement) observador.observe(elemento.parentElement);
    return () => observador.disconnect();
  }, [texto, ampliado]);
  const chaveDoEnvio = privacyMode ? '' : (chave ?? '');
  const ocupada = conversa.enviando || conversa.carregando;
  const perguntar = (pergunta: string) =>
    void conversa.enviar(pergunta, chaveDoEnvio);
  const sugerir = (pergunta: string) => {
    setTexto(pergunta);
    campo.current?.focus();
  };
  const conteudo = (
    <>
      <div className={styles.chatHeading}>
        <DialogTitle>Converse com a Lyra</DialogTitle>
        <span className={styles.chatAcoes}>
          {conversa.turnos.length > 0 ? (
            <button
              type="button"
              className={styles.expandChat}
              onClick={() => {
                conversa.novaConversa();
                campo.current?.focus();
              }}
              disabled={ocupada}
              aria-label="Começar uma nova conversa"
              title="Começar uma nova conversa"
            >
              <SquarePen aria-hidden="true" />
            </button>
          ) : null}
          {conversa.enviando ? (
            // Sair agora interromperia a resposta que está chegando.
            <button
              type="button"
              className={styles.expandChat}
              disabled
              aria-label="Abrir a conversa em tela cheia (espere a Lyra terminar de responder)"
              title="Espere a Lyra terminar de responder"
            >
              <Maximize2 aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={
                salvar && conversaAtiva
                  ? `/chat?conversa=${encodeURIComponent(conversaAtiva)}`
                  : '/chat'
              }
              className={styles.expandChat}
              onClick={() => {
                if (usuario) entregarRascunho(usuario, texto);
              }}
              aria-label="Abrir a conversa em tela cheia"
              title="Abrir a conversa em tela cheia"
            >
              <Maximize2 aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            className={styles.expandChat}
            onClick={() => setAmpliado(false)}
            aria-label="Fechar conversa"
            title="Fechar conversa"
          >
            <X aria-hidden="true" />
          </button>
        </span>
      </div>
      <DialogDescription className="sr-only">
        Conversa com a Lyra. Use Fechar conversa ou Esc para voltar ao painel.
      </DialogDescription>
      {loading ? (
        <p role="status">Conferindo seu acesso…</p>
      ) : !enabled ? (
        <Link href="/planos" className={styles.outlineButton}>
          Conhecer os planos <ChevronRight aria-hidden="true" />
        </Link>
      ) : (
        <>
          {conversa.turnos.length === 0 ? (
            <p className={styles.chatSaudacao}>{saudacao}</p>
          ) : null}
          {conversa.indisponivel ? (
            <p role="status" className={styles.chatAviso}>
              A conversa anterior não está mais disponível. A sua próxima
              mensagem começa uma nova.
            </p>
          ) : null}
          <div className={styles.chatShortcuts}>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Ajude-me a entender meu mapa védico e suas principais leituras.'
                )
              }
            >
              <Sparkles aria-hidden="true" />
              Entender meu mapa
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Como posso compreender as leituras dos meus mapas para os próximos dias?'
                )
              }
            >
              Próximos dias
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Que ponto cego posso explorar a partir dos meus mapas? Use apenas os dados disponíveis, diferencie leitura simbólica de fatos e faça uma pergunta que me ajude a reconhecer esse padrão na minha vida.'
                )
              }
            >
              Meu ponto cego
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Que padrões de relacionamento meus mapas convidam a observar? Não presuma minha situação amorosa. Relacione a leitura disponível com reciprocidade, limites e uma pergunta de reflexão.'
                )
              }
            >
              Padrões no amor
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Há algum talento que eu possa estar deixando em segundo plano? Explore as indicações simbólicas dos meus mapas disponíveis, sem afirmar que conhece minha história, e sugira uma experiência pequena para eu descobrir.'
                )
              }
            >
              Talento esquecido
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'O que meu período atual pode me convidar a encerrar ou começar? Use os ciclos e datas realmente disponíveis nos meus mapas, explique os limites da interpretação e proponha um próximo passo possível, sem prever acontecimentos como certos.'
                )
              }
            >
              Virada de ciclo
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'Como posso encontrar coragem para uma mudança que faça sentido para mim? Relacione meus mapas disponíveis a possibilidades de reflexão, pergunte qual mudança estou considerando e ajude a explorar um primeiro passo reversível.'
                )
              }
            >
              Coragem de mudar
            </button>
            <button
              type="button"
              className={styles.outlineButton}
              onClick={() =>
                sugerir(
                  'O que o meu mapa diz sobre os meus vínculos familiares? Use só a leitura simbólica disponível, sem diagnóstico e sem relacionar conflitos a doenças, e me faça uma pergunta de reflexão.'
                )
              }
            >
              Meus vínculos
            </button>
          </div>
          <div
            className={styles.chatMessages}
            role="log"
            aria-label="Mensagens da conversa"
            aria-live="polite"
          >
            {conversa.turnos.map((turno) => (
              <article key={turno.id} aria-label="Pergunta e resposta">
                <MensagemDaConversa
                  densidade="compacto"
                  texto={turno.pergunta}
                  daPessoa
                  aoPerguntar={perguntar}
                  ocupada={ocupada}
                />
                {turno.resposta ? (
                  <MensagemDaConversa
                    densidade="compacto"
                    texto={turno.resposta}
                    daPessoa={false}
                    emFluxo={turno.estado === 'processando'}
                    incompleta={turno.estado === 'erro'}
                    favorita={turno.favorita}
                    partes={turno.partes}
                    imagem={turno.imagem}
                    aoPerguntar={perguntar}
                    ocupada={ocupada}
                    aoFavoritar={
                      salvar && turno.estado === 'concluido'
                        ? (valor) => conversa.definirFavorita(turno.id, valor)
                        : undefined
                    }
                    aoRefazer={
                      ocupada
                        ? undefined
                        : () =>
                            void conversa.enviar(
                              turno.pergunta,
                              chaveDoEnvio,
                              turno
                            )
                    }
                  />
                ) : null}
              </article>
            ))}
          </div>
          <form
            className={styles.composer}
            onSubmit={(evento) => {
              evento.preventDefault();
              if (!texto.trim() || conversa.enviando) return;
              void conversa.enviar(texto, chaveDoEnvio).then((sucesso) => {
                if (sucesso) setTexto('');
              });
            }}
          >
            <button
              type="button"
              aria-label="Abrir conversa com anexos"
              onClick={() => setAnexosAberto(true)}
            >
              <Paperclip aria-hidden="true" />
            </button>
            <label className="sr-only" htmlFor="mensagem-lyra-painel">
              Mensagem para a Lyra
            </label>
            <textarea
              id="mensagem-lyra-painel"
              ref={campo}
              rows={1}
              placeholder="Escreva sua mensagem…"
              value={texto}
              maxLength={2000}
              onChange={(evento) => setTexto(evento.target.value)}
              disabled={conversa.enviando}
              required
            />
            <button
              type="submit"
              aria-label="Enviar mensagem para a Lyra"
              disabled={conversa.enviando || !texto.trim()}
            >
              <Send aria-hidden="true" />
            </button>
          </form>
          {conversa.enviando ? (
            <div role="status">
              <p>A Lyra está respondendo…</p>
              <button
                className={styles.textLink}
                type="button"
                onClick={conversa.interromper}
              >
                Interromper resposta
              </button>
            </div>
          ) : null}
          {conversa.erro ? (
            <p role="alert" className={styles.error}>
              {conversa.erro}
            </p>
          ) : null}
        </>
      )}
      <Dialog
        open={anexosAberto}
        onOpenChange={(aberto) => {
          setAnexosAberto(aberto);
          if (aberto) {
            enviouNaJanela.current = false;
            return;
          }
          // O que foi enviado na janela entra na conversa do painel, e o
          // rascunho que foi junto não fica repetido no campo.
          if (enviouNaJanela.current) {
            setTexto('');
            const id = usuario ? lerConversaAtiva(usuario) : null;
            if (id) conversa.abrir(id);
          }
        }}
      >
        <DialogContent className={cn(identidade.theme, styles.dialog)}>
          <DialogTitle>Converse com a Lyra</DialogTitle>
          <DialogDescription>
            Use Anexos na conversa para selecionar arquivos e autorizar a
            leitura.
          </DialogDescription>
          <ChatCompleto
            salvarHistorico={salvar}
            conversaId={salvar ? conversaAtiva : null}
            rascunho={texto || null}
            aoAbrirConversa={(id) => {
              if (!id) return;
              enviouNaJanela.current = true;
              lembrar(id);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
  return (
    <Dialog open={ampliado} onOpenChange={setAmpliado}>
      {ampliado ? (
        <DialogPortal>
          <DialogPrimitive.Content
            className={cn(
              identidade.theme,
              styles.chatExpanded,
              styles.chatFlutuante,
              styles.chatCard
            )}
            onPointerDownOutside={(evento) => evento.preventDefault()}
            onOpenAutoFocus={(evento) => {
              evento.preventDefault();
              campo.current?.focus();
            }}
          >
            {conteudo}
          </DialogPrimitive.Content>
        </DialogPortal>
      ) : null}
      {/* O botão continua no lugar (escondido) com o painel aberto, para o
          foco voltar a ele ao fechar. */}
      <button
        type="button"
        className={styles.fab}
        onClick={() => setAmpliado(true)}
        aria-haspopup="dialog"
        aria-expanded={ampliado}
        aria-label="Converse com a Lyra"
        hidden={ampliado}
      >
        <span className={styles.fabIcone} aria-hidden="true">
          <SimboloILyra detalhe="simples" />
        </span>
        <span className={styles.fabTexto}>Converse com a Lyra</span>
      </button>
    </Dialog>
  );
}
