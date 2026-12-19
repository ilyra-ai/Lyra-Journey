import { respostaDeErro } from '@/lib/http/api';

/** Dados de nascimento de duas pessoas: nada destas respostas vai para cache. */
export const SEM_CACHE = { 'Cache-Control': 'no-store, private' } as const;

export function erroSemCache(erro: unknown, mensagem: string) {
  const resposta = respostaDeErro(erro, mensagem);
  resposta.headers.set('Cache-Control', SEM_CACHE['Cache-Control']);
  return resposta;
}
