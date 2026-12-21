import { NextResponse } from 'next/server';
import { z } from 'zod';

import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import {
  apagarPacote,
  carregarPainelDeTokens,
  esquemaDoPacote,
  salvarPacote,
} from '@/lib/tokens/servico';

export const runtime = 'nodejs';
const SEM_CACHE = { 'Cache-Control': 'private, no-store' };
type Contexto = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Contexto) {
  try {
    await requireAdminSession();
    const id = z.uuid().parse((await params).id);
    await salvarPacote(await lerJson(request, esquemaDoPacote), id);
    return NextResponse.json(await carregarPainelDeTokens(), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível salvar o pacote.');
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    await requireAdminSession();
    await apagarPacote(z.uuid().parse((await params).id));
    return NextResponse.json(await carregarPainelDeTokens(), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível apagar o pacote.');
  }
}
