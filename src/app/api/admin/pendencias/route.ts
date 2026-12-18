import { NextResponse } from 'next/server';
import { respostaDeErro } from '@/lib/http/api';
import { requireAdminSession } from '@/lib/mysql/server-auth';
import { lerPendenciasDoAdmin } from '@/lib/admin/pendencias';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store' };

/** Contagens do que espera ação do administrador, por área (tarefa 142). */
export async function GET() {
  try {
    await requireAdminSession();
    return NextResponse.json(await lerPendenciasDoAdmin(), { headers });
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível carregar as pendências.');
  }
}
