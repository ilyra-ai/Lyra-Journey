import { NextResponse } from 'next/server';

import { criarHistoria, lerHistorias } from '@/lib/futuros/servico';
import { esquemaDoTeatro } from '@/lib/futuros/teatro';
import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';

/** As premissas são da pessoa: nada desta resposta vai para cache. */
const SEM_CACHE = { 'Cache-Control': 'no-store, private' } as const;

async function titular() {
  const session = await requireServerSession();
  await requireFeatureEnabled(session, 'vedic_insights');
  return session.user.id;
}

function semCache(resposta: NextResponse) {
  for (const [chave, valor] of Object.entries(SEM_CACHE))
    resposta.headers.set(chave, valor);
  return resposta;
}

/**
 * Meu Futuro (tarefas 189 e 326): as histórias da própria pessoa e quando
 * cada horizonte aceita uma nova. A dúvida e os caminhos não vão para log nem
 * modelo de IA; ficam cifrados no banco, só para a própria pessoa.
 */
export async function GET() {
  try {
    return NextResponse.json(await lerHistorias(await titular()), {
      headers: SEM_CACHE,
    });
  } catch (error) {
    return semCache(
      respostaDeErro(error, 'Não foi possível abrir as suas histórias.')
    );
  }
}

/** Cria e guarda a história do horizonte escolhido, uma por horizonte. */
export async function POST(request: Request) {
  try {
    const userId = await titular();
    const premissas = await lerJson(request, esquemaDoTeatro);
    return NextResponse.json(await criarHistoria(userId, premissas), {
      status: 201,
      headers: SEM_CACHE,
    });
  } catch (error) {
    return semCache(
      respostaDeErro(error, 'Não foi possível montar o seu futuro agora.')
    );
  }
}
