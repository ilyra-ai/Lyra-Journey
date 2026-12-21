import { NextResponse } from 'next/server';

import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import {
  carregarPainelDeTokens,
  definirLimiteDoPlano,
  esquemaDoLimite,
} from '@/lib/tokens/servico';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const SEM_CACHE = { 'Cache-Control': 'private, no-store' };

/**
 * Gestão dos tokens da Lyra (tarefa 389): limites por plano, pacotes,
 * saldos comprados e compras com a origem (plano ou tokens).
 */
export async function GET() {
  try {
    await requireAdminSession();
    return NextResponse.json(await carregarPainelDeTokens(), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível ler a gestão de tokens.');
  }
}

/** `{ planoId, tokensMensais }`: `null` deixa o plano sem limite. */
export async function PATCH(request: Request) {
  try {
    await requireAdminSession();
    await definirLimiteDoPlano(await lerJson(request, esquemaDoLimite));
    return NextResponse.json(await carregarPainelDeTokens(), {
      headers: SEM_CACHE,
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível salvar o limite do plano.');
  }
}
