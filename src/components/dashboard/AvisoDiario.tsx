'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import { toast } from 'sonner';

import { Switch } from '@/components/ui/switch';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import type { EstadoDoAviso } from '@/lib/aviso-diario/servico';
import { buscarJson } from '@/lib/http/transporte';

import styles from './AvisoDiario.module.css';
import carta from './CartaDoDia.module.css';

const ROTA = '/api/aviso-diario';
const ESCOPO = '/aviso-diario/';
const registrarErro = (erro: unknown) =>
  console.error('Falha ao abrir o aviso diário:', erro);

async function pedir(opcoes: RequestInit = {}) {
  const resposta = await buscarJson(ROTA, { cache: 'no-store', ...opcoes });
  if (!resposta.ok) throw new Error(resposta.falha.message);
  return (resposta.corpo as { estado: EstadoDoAviso | null }).estado;
}

const temPush = () =>
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

async function inscricaoDesteAparelho() {
  if (!temPush()) return null;
  const registro = await navigator.serviceWorker.getRegistration(ESCOPO);
  // Sem registro próprio, o navegador devolve o de escopo mais amplo.
  if (!registro?.scope.endsWith(ESCOPO)) return null;
  return registro.pushManager.getSubscription();
}

async function registroAtivo() {
  const registro = await navigator.serviceWorker.register('/aviso-sw.js', {
    scope: ESCOPO,
    updateViaCache: 'none',
  });
  const novo = registro.installing ?? registro.waiting;
  if (!registro.active && novo)
    await new Promise<void>((resolver, recusar) => {
      novo.addEventListener('statechange', () => {
        if (novo.state === 'activated') resolver();
        if (novo.state === 'redundant')
          recusar(new Error('Não foi possível preparar o aviso.'));
      });
    });
  return registro;
}

/** Pede a permissão e devolve o endereço de envio deste aparelho. */
async function inscrever(chavePublica: string) {
  if (!temPush())
    throw new Error(
      'Este navegador não recebe avisos. No iPhone, adicione a iLyra à Tela de Início e abra por lá.'
    );
  if ((await Notification.requestPermission()) !== 'granted')
    throw new Error(
      'Os avisos estão bloqueados neste navegador. Libere as notificações da iLyra e tente de novo.'
    );
  const registro = await registroAtivo();
  // Uma inscrição feita com outra chave impede a nova.
  await (await registro.pushManager.getSubscription())?.unsubscribe();
  try {
    const inscricao = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: chavePublica,
    });
    return inscricao.endpoint;
  } catch {
    throw new Error(
      'O serviço de avisos deste navegador não respondeu. Tente de novo ou use outro navegador.'
    );
  }
}

/**
 * Aviso diário opcional, desligado por padrão (tarefa 263). Fica no painel
 * do sino do cabeçalho (`embutido`, tarefa 315).
 */
export function AvisoDiario({
  data,
  embutido = false,
}: {
  data: string;
  embutido?: boolean;
}) {
  const carregar = useCallback(() => pedir(), []);
  const { data: lido } = useKeyedResource<EstadoDoAviso | null>(
    data,
    carregar,
    registrarErro,
    null
  );
  const [novo, setNovo] = useState<EstadoDoAviso | null>(null);
  const [horaEscolhida, setHoraEscolhida] = useState<string | null>(null);
  const [aqui, setAqui] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const id = useId();

  useEffect(() => {
    let ativo = true;
    inscricaoDesteAparelho().then(
      (inscricao) => {
        if (ativo) setAqui(inscricao !== null);
      },
      () => {
        if (ativo) setAqui(false);
      }
    );
    return () => {
      ativo = false;
    };
  }, []);

  const estado = novo ?? lido;
  if (!estado)
    return embutido ? (
      <p className={styles.esperando} role="status">
        Abrindo o aviso diário…
      </p>
    ) : null;
  const hora = horaEscolhida ?? estado.hora;

  const salvar = async (
    ativo: boolean,
    comEsteAparelho: boolean,
    mensagem: string
  ) => {
    setOcupado(true);
    try {
      const endereco = comEsteAparelho
        ? await inscrever(estado.chavePublica)
        : undefined;
      setNovo(
        await pedir({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ativo, hora, endereco }),
        })
      );
      setHoraEscolhida(null);
      if (comEsteAparelho) setAqui(true);
      if (!ativo) {
        // O servidor já esqueceu o aparelho; aqui só limpa o navegador.
        await (
          await inscricaoDesteAparelho().catch(() => null)
        )
          ?.unsubscribe()
          .catch(() => false);
        setAqui(false);
      }
      toast.success(mensagem);
    } catch (erro) {
      toast.error(
        erro instanceof Error ? erro.message : 'Não foi possível salvar.'
      );
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section
      className={embutido ? styles.embutido : styles.faixa}
      aria-labelledby={`${id}-titulo`}
    >
      <div className={styles.linha}>
        <div>
          <h3 id={`${id}-titulo`}>Aviso diário</h3>
          <p id={`${id}-ajuda`}>
            {estado.ativo && estado.proximo
              ? `Próximo aviso: ${estado.proximo === estado.hoje ? 'hoje' : 'amanhã'}, às ${estado.hora}.`
              : 'Um só por dia, na hora que você escolher. Se não abrir, a Lyra não insiste.'}
          </p>
        </div>
        <Switch
          aria-labelledby={`${id}-titulo`}
          aria-describedby={`${id}-ajuda`}
          checked={estado.ativo}
          disabled={ocupado}
          onCheckedChange={(ligado) =>
            void salvar(
              ligado,
              ligado,
              ligado ? 'Aviso diário ligado.' : 'Aviso diário desligado.'
            )
          }
        />
      </div>
      <form
        className={styles.acoes}
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar(true, false, 'Horário salvo.');
        }}
      >
        <label htmlFor={`${id}-hora`}>Horário</label>
        <input
          id={`${id}-hora`}
          type="time"
          required
          value={hora}
          disabled={ocupado}
          onChange={(evento) => setHoraEscolhida(evento.target.value)}
        />
        {estado.ativo && hora !== estado.hora ? (
          <button
            type="submit"
            className={carta.principal}
            disabled={ocupado || !hora}
          >
            Salvar horário
          </button>
        ) : null}
        {estado.ativo && aqui === false ? (
          <button
            type="button"
            className={carta.secundario}
            disabled={ocupado}
            onClick={() =>
              void salvar(true, true, 'Este aparelho também vai avisar.')
            }
          >
            Receber neste aparelho
          </button>
        ) : null}
      </form>
    </section>
  );
}
