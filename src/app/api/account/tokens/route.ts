import { NextResponse } from 'next/server';

import { respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { listarPacotes, situacaoDosTokens } from '@/lib/tokens/servico';

export const runtime = 'nodejs';

/** Tokens da Lyra da própria conta e pacotes à venda (tarefa 389). */
export async function GET() {
  try {
    const session = await requireServerSession();
    const [situacao, pacotes] = await Promise.all([
      situacaoDosTokens(session.user.id, session.user.role),
      session.user.role === 'admin' ? Promise.resolve([]) : listarPacotes(true),
    ]);
    return NextResponse.json(
      { situacao, pacotes },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    return respostaDeErro(error, 'Falha ao consultar os seus tokens da Lyra.');
  }
}
