import { NextResponse } from 'next/server';

import { esquemaDoMes } from '@/lib/ai/uso-servico';
import { respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import { indicadoresDeTokens, mesAtual } from '@/lib/tokens/servico';

export const runtime = 'nodejs';

/** KPIs dos tokens da Lyra para o faturamento (tarefa 389). GET ?mes=AAAA-MM. */
export async function GET(request: Request) {
  try {
    await requireAdminSession();
    const mes = esquemaDoMes.parse(
      new URL(request.url).searchParams.get('mes') ?? mesAtual()
    );
    return NextResponse.json(await indicadoresDeTokens(mes), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (erro) {
    return respostaDeErro(
      erro,
      'Não foi possível ler os indicadores de tokens.'
    );
  }
}
