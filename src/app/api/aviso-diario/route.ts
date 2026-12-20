import { NextResponse } from 'next/server';

import { avisoSchema, lerAviso, salvarAviso } from '@/lib/aviso-diario/servico';
import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';

const SEM_CACHE = { 'Cache-Control': 'private, no-store' } as const;

/** Preferência do aviso diário da própria pessoa (tarefa 263). */
export async function GET() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    return NextResponse.json(
      { estado: await lerAviso(session.user.id) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível abrir o aviso diário.');
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireServerSession();
    const entrada = await lerJson(request, avisoSchema);
    // Desligar vale sempre, mesmo que o plano tenha mudado.
    if (entrada.ativo) await requireFeatureEnabled(session, 'vedic_insights');
    return NextResponse.json(
      { estado: await salvarAviso(session.user.id, entrada) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível salvar o aviso diário.');
  }
}
