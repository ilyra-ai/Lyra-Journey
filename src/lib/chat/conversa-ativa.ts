/**
 * Conversa ativa com a Lyra nesta aba (tarefa 147.CHAT.02, item 175 do
 * programa do chat). O chat do painel, a janela de anexos e a página /chat
 * continuam na mesma conversa, e o rascunho passa do painel para o /chat.
 *
 * Fica no `sessionStorage`: some ao fechar a aba e não vai para o servidor.
 * Cada chave leva o id da conta, para uma conta nunca abrir a conversa de
 * outra no mesmo navegador. Só o identificador da conversa é guardado; as
 * mensagens continuam vindo da API, que confere o dono a cada leitura.
 * O rascunho é descartado assim que o /chat o recebe.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITE_DO_RASCUNHO = 2000;

type Armazenamento = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function sessao(): Armazenamento | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    // Navegação privada ou armazenamento bloqueado: o chat segue sem lembrar.
    return null;
  }
}

const chaveDaConversa = (usuario: string) => `lyra:chat:conversa:${usuario}`;
const chaveDoRascunho = (usuario: string) => `lyra:chat:rascunho:${usuario}`;

export function lerConversaAtiva(
  usuario: string,
  armazenamento = sessao()
): string | null {
  const valor = armazenamento?.getItem(chaveDaConversa(usuario)) ?? null;
  return valor && UUID.test(valor) ? valor : null;
}

export function guardarConversaAtiva(
  usuario: string,
  conversa: string | null,
  armazenamento = sessao()
) {
  if (!armazenamento) return;
  if (conversa && UUID.test(conversa))
    armazenamento.setItem(chaveDaConversa(usuario), conversa);
  else armazenamento.removeItem(chaveDaConversa(usuario));
}

export function entregarRascunho(
  usuario: string,
  texto: string,
  armazenamento = sessao()
) {
  if (!armazenamento) return;
  const limpo = texto.slice(0, LIMITE_DO_RASCUNHO);
  if (limpo.trim()) armazenamento.setItem(chaveDoRascunho(usuario), limpo);
  else armazenamento.removeItem(chaveDoRascunho(usuario));
}

/**
 * Lê sem apagar: o /chat lê ao montar e descarta num efeito, para o modo
 * estrito do React (que chama o inicializador duas vezes) não perder o texto.
 */
export function lerRascunho(
  usuario: string,
  armazenamento = sessao()
): string | null {
  const valor = armazenamento?.getItem(chaveDoRascunho(usuario)) ?? null;
  return valor?.trim() ? valor.slice(0, LIMITE_DO_RASCUNHO) : null;
}

/** O mesmo rascunho não reaparece numa segunda visita ao /chat. */
export function descartarRascunho(usuario: string, armazenamento = sessao()) {
  armazenamento?.removeItem(chaveDoRascunho(usuario));
}
