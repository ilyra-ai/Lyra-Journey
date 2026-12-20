import { NextResponse } from 'next/server';

import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import {
  apagarNoite,
  lerPerguntaDaNoite,
  responderPergunta,
  respostaSchema,
} from '@/lib/pergunta-da-noite/servico';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';

const SEM_CACHE = { 'Cache-Control': 'private, no-store' } as const;

async function titular() {
  const session = await requireServerSession();
  await requireFeatureEnabled(session, 'vedic_insights');
  return session.user.id;
}

/** Pergunta de agora ou leitura da manhã, só da própria pessoa (tarefa 262). */
export async function GET() {
  try {
    return NextResponse.json(
      { estado: await lerPerguntaDaNoite(await titular()) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível abrir a pergunta da noite.');
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await titular();
    const entrada = await lerJson(request, respostaSchema);
    return NextResponse.json(
      { estado: await responderPergunta(userId, entrada) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível guardar a sua resposta.');
  }
}

/** Apaga uma noite da própria sessão (`?noite=AAAA-MM-DD`). */
export async function DELETE(request: Request) {
  try {
    const session = await requireServerSession();
    const noite = new URL(request.url).searchParams.get('noite');
    return NextResponse.json(
      { estado: await apagarNoite(session.user.id, noite) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível apagar a sua resposta.');
  }
}
