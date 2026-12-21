import { NextResponse } from 'next/server';

import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import {
  carregarPainelDeTokens,
  esquemaDoPacote,
  salvarPacote,
} from '@/lib/tokens/servico';

export const runtime = 'nodejs';

/** Cadastra um pacote de tokens à venda (tarefa 389). */
export async function POST(request: Request) {
  try {
    await requireAdminSession();
    await salvarPacote(await lerJson(request, esquemaDoPacote));
    return NextResponse.json(await carregarPainelDeTokens(), {
      status: 201,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível cadastrar o pacote.');
  }
}
