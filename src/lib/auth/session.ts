import { JWTPayload, SignJWT, decodeJwt, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

import { AppSession } from '@/types/app-session';

export const SESSION_COOKIE_NAME = 'lyra_metacare_session';

interface SessionPayload extends JWTPayload {
  sub: string;
  email: string;
  role: string;
  sessionVersion?: number;
}

// HS256 exige chave de pelo menos 256 bits (RFC 7518, seção 3.2).
export const AUTH_SECRET_MIN_BYTES = 32;

export function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('Variável de ambiente obrigatória ausente: AUTH_SECRET');
  }
  const encoded = new TextEncoder().encode(secret);
  if (encoded.byteLength < AUTH_SECRET_MIN_BYTES) {
    throw new Error(
      `AUTH_SECRET muito curto (${encoded.byteLength} bytes; mínimo ${AUTH_SECRET_MIN_BYTES}). Gere um novo com \`pnpm env:init\`.`
    );
  }
  return encoded;
}

// A sessão não termina sozinha (tarefa 281): vale 400 dias, o máximo que os
// navegadores aceitam para um cookie, e é renovada conforme a pessoa usa o
// app (`precisaRenovarSessao`). Ela acaba quando a pessoa sai, quando as
// sessões são encerradas no servidor (`session_version`) ou quando a conta é
// bloqueada ou excluída; isso é conferido no banco a cada requisição.
export const DURACAO_DA_SESSAO_S = 60 * 60 * 24 * 400;
// No máximo uma renovação por dia, para não gravar o cookie a cada tela.
const INTERVALO_DE_RENOVACAO_S = 60 * 60 * 24;

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DA_SESSAO_S}s`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  // Fora do try: erro de configuração (AUTH_SECRET ausente ou fraco) deve
  // aparecer, e não virar "sessão inválida" em silêncio.
  const secret = getSecret();
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      role: String(payload.role),
      sessionVersion:
        typeof payload.sessionVersion === 'number' ? payload.sessionVersion : 0,
    };
  } catch {
    return null;
  }
}

/**
 * Diz se um token (já verificado) deve ser trocado por um novo: emitido há
 * mais de um dia ou com a duração antiga (7 dias ou 12 horas), de antes da
 * tarefa 281.
 */
export function precisaRenovarSessao(
  token: string,
  agora: Date = new Date()
): boolean {
  const { iat, exp } = decodeJwt(token);
  if (typeof iat !== 'number' || typeof exp !== 'number') {
    return true;
  }
  return (
    exp - iat < DURACAO_DA_SESSAO_S ||
    agora.getTime() / 1000 - iat >= INTERVALO_DE_RENOVACAO_S
  );
}

export async function getServerSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_DA_SESSAO_S,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(0),
  });
}

/**
 * Sessão exposta ao cliente e às rotas. O JWT não faz parte dela: ele vive
 * só no cookie `httpOnly`, fora do alcance de JavaScript (antes ia também no
 * corpo de `/api/auth/session`, o que anulava a proteção do `httpOnly` diante
 * de um XSS).
 */
export function buildAppSession(
  payload: SessionPayload,
  profile: {
    first_name?: string | null;
    last_name?: string | null;
    // O MySQL devolve TINYINT(1) como número (0/1).
    onboarding_completed: boolean | number;
    tema_preferido?: string | null;
  }
): AppSession {
  const firstName = profile.first_name ?? null;
  const lastName = profile.last_name ?? null;
  const tema = profile.tema_preferido;

  return {
    user: {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      onboarding_completed: Boolean(profile.onboarding_completed),
      tema_preferido: tema === 'light' || tema === 'dark' ? tema : null,
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        full_name: [firstName, lastName].filter(Boolean).join(' ') || null,
      },
    },
  };
}
