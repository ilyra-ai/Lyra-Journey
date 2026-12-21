import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';

import { confirmarSenhaAtual } from '@/lib/auth/confirmar-senha';
import { hashPassword } from '@/lib/auth/password';
import { setSessionCookie, signSessionToken } from '@/lib/auth/session';
import { HttpError } from '@/lib/http-error';
import { lerJson, respostaDeErro } from '@/lib/http/api';
import { withTransaction } from '@/lib/mysql/pool';
import { requireServerSession } from '@/lib/mysql/server-auth';

export const runtime = 'nodejs';

// Mesma regra de senha do cadastro (8 a 200 caracteres, sem espaços nas
// pontas).
const trocaDeSenhaSchema = z.object({
  currentPassword: z
    .string()
    .trim()
    .min(1, 'Informe a senha atual para confirmar a troca.')
    .max(200),
  newPassword: z
    .string()
    .trim()
    .min(8, 'A nova senha precisa ter pelo menos 8 caracteres.')
    .max(200, 'A nova senha pode ter no máximo 200 caracteres.'),
});

/**
 * Troca a senha da própria conta (tarefa 350).
 *
 * - Exige a senha atual (falhas contam no limite do login da conta).
 * - Grava o novo hash e sobe `session_version`: as sessões abertas em
 *   outros aparelhos deixam de valer. Esta sessão é reemitida com a versão
 *   nova, então a pessoa continua aqui.
 */
export async function PATCH(request: Request) {
  try {
    const session = await requireServerSession();
    const payload = await lerJson(request, trocaDeSenhaSchema);

    if (payload.newPassword === payload.currentPassword) {
      throw new HttpError('A nova senha precisa ser diferente da atual.', 400);
    }

    await confirmarSenhaAtual({
      userId: session.user.id,
      email: session.user.email,
      senha: payload.currentPassword,
    });

    const hash = await hashPassword(payload.newPassword);
    const versao = await withTransaction(async (connection) => {
      await connection.execute(
        'UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?',
        [hash, session.user.id]
      );
      const [linhas] = await connection.query<RowDataPacket[]>(
        'SELECT session_version FROM users WHERE id = ?',
        [session.user.id]
      );
      return Number(linhas[0]?.session_version ?? 0);
    });

    await setSessionCookie(
      await signSessionToken({
        sub: session.user.id,
        email: session.user.email,
        role: session.user.role,
        sessionVersion: versao,
      })
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return respostaDeErro(error, 'Falha ao trocar a senha da conta.');
  }
}
