import { NextResponse } from 'next/server';

import { guardarCartaDeHoje, lerCartas } from '@/lib/cartas/servico';
import { respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';

const SEM_CACHE = { 'Cache-Control': 'private, no-store' } as const;

async function titular() {
  const session = await requireServerSession();
  await requireFeatureEnabled(session, 'vedic_insights');
  return session.user.id;
}

/** Carta do dia e coleção da própria pessoa (tarefa 261). */
export async function GET() {
  try {
    return NextResponse.json(await lerCartas(await titular()), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível abrir a carta do dia.');
  }
}

/** Guarda a carta de hoje; sem corpo, porque é o servidor que a escolhe. */
export async function POST() {
  try {
    return NextResponse.json(await guardarCartaDeHoje(await titular()), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível guardar a carta.');
  }
}
