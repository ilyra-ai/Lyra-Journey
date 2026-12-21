import { NextResponse } from 'next/server';

import { respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { recalcularNivelDeAtividade } from '@/lib/perfil/nivel-de-atividade';

export const runtime = 'nodejs';

/**
 * Nível de atividade do titular (tarefa 348), recalculado pelo uso a cada
 * leitura. Só o próprio titular; ninguém escolhe o valor.
 */
export async function GET() {
  try {
    const session = await requireServerSession();
    const nivel = await recalcularNivelDeAtividade(session.user.id);
    return NextResponse.json(
      { nivel },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(
      erro,
      'Não foi possível calcular o nível de atividade.'
    );
  }
}
