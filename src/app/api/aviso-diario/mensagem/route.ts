import { NextResponse } from 'next/server';

import { lerMensagemDoAviso } from '@/lib/aviso-diario/servico';
import { respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';

/** Texto do aviso, buscado pelo aparelho com a sessão da própria pessoa. */
export async function GET() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    return NextResponse.json(await lerMensagemDoAviso(session.user.id), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível montar o aviso.');
  }
}
