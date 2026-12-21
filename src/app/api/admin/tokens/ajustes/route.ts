import { NextResponse } from 'next/server';

import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import {
  ajustarSaldo,
  carregarPainelDeTokens,
  esquemaDoAjuste,
} from '@/lib/tokens/servico';

export const runtime = 'nodejs';

/** Crédito ou débito manual do saldo comprado de uma conta (tarefa 389). */
export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    const ajuste = await ajustarSaldo(
      await lerJson(request, esquemaDoAjuste),
      session.user.id
    );
    return NextResponse.json(
      { saldo: ajuste.saldo, painel: await carregarPainelDeTokens() },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível ajustar o saldo.');
  }
}
