import { NextResponse } from 'next/server';

import {
  getServerSessionToken,
  precisaRenovarSessao,
  setSessionCookie,
  signSessionToken,
  verifySessionToken,
} from '@/lib/auth/session';
import { getServerSession } from '@/lib/mysql/server-auth';
import { registrarErroInterno } from '@/lib/observability/log-seguro';
import type { AppSession } from '@/types/app-session';

export const runtime = 'nodejs';

/**
 * Sessão atual. Uma falha do banco responde 503 com corpo JSON (tarefa 58):
 * antes virava 500 sem corpo, e o app tratava a pessoa logada como
 * visitante, mostrando a landing.
 *
 * O app chama esta rota ao abrir, então é aqui que a sessão se renova
 * (tarefa 281), depois de conferir a conta no banco: sessão encerrada, conta
 * bloqueada ou excluída nunca ganha um cookie novo.
 */
export async function GET() {
  try {
    const session = await getServerSession();
    if (session) await renovarSessao(session);
    return NextResponse.json({ session });
  } catch (error) {
    registrarErroInterno('auth/session', error);
    return NextResponse.json(
      {
        error:
          'Não foi possível confirmar a sessão agora. Tente de novo em instantes.',
      },
      { status: 503, headers: { 'Retry-After': '5' } }
    );
  }
}

async function renovarSessao(session: AppSession) {
  const token = await getServerSessionToken();
  if (!token || !precisaRenovarSessao(token)) return;
  const atual = await verifySessionToken(token);
  if (!atual) return;
  await setSessionCookie(
    await signSessionToken({
      sub: session.user.id,
      email: session.user.email,
      role: session.user.role,
      // A versão é a do token conferido: se as sessões forem encerradas neste
      // instante, o novo cookie também deixa de valer.
      sessionVersion: atual.sessionVersion,
    })
  );
}
