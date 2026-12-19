import type { AppSession } from '@/types/app-session';

/** O app em modo convidado, sem conta (tarefa 269). */
export const ROTA_DO_CONVIDADO = '/convidado';
// Rotas abertas a visitantes: a landing (`/`), o login/cadastro e o convidado.
export const ROTAS_PUBLICAS: ReadonlySet<string> = new Set([
  '/',
  '/login',
  ROTA_DO_CONVIDADO,
]);
export const ROTA_LOGIN = '/login';
export const ROTA_ONBOARDING = '/onboarding';
export const ROTA_INICIAL = '/';
// Política de privacidade e termos de uso: abertos a qualquer pessoa, a
// qualquer momento (inclusive durante o onboarding, que tem links para eles).
export const ROTAS_SEMPRE_LIBERADAS: ReadonlySet<string> = new Set([
  '/privacidade',
  '/termos',
  '/offline',
]);

/**
 * Decide para onde a sessão precisa ir a partir da rota aberta.
 * Devolve `null` quando a rota é permitida e o destino obrigatório quando não é.
 *
 * - Visitante: só a landing, o login e o modo convidado; o resto vai para o login.
 * - Conta sem onboarding concluído: só o onboarding, de qualquer rota e por
 *   qualquer caminho (link, endereço digitado ou botão "voltar").
 * - Conta com onboarding concluído: login, onboarding e modo convidado voltam
 *   ao painel.
 */
export function destinoObrigatorio(
  session: AppSession | null,
  pathname: string,
  /** Destino já validado pela lista de `retorno.ts` (tarefa 159). */
  retorno: string | null = null
): string | null {
  if (ROTAS_SEMPRE_LIBERADAS.has(pathname)) {
    return null;
  }

  if (!session) {
    return ROTAS_PUBLICAS.has(pathname) ? null : ROTA_LOGIN;
  }

  if (!session.user.onboarding_completed) {
    return pathname === ROTA_ONBOARDING ? null : ROTA_ONBOARDING;
  }

  if (pathname === ROTA_DO_CONVIDADO) {
    return ROTA_INICIAL;
  }

  if (pathname === ROTA_LOGIN || pathname === ROTA_ONBOARDING) {
    return retorno ?? ROTA_INICIAL;
  }

  return null;
}
