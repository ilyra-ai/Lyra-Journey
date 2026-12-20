import { NextResponse } from 'next/server';

import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { respostaDeErro } from '@/lib/http/api';
import { HttpError } from '@/lib/http-error';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';
import { registrarDiaComALyra } from '@/lib/presenca/servico';

export const runtime = 'nodejs';

/**
 * A pessoa abriu a leitura do dia (tarefa 259). A data é a do servidor, no
 * fuso do perfil: o navegador não escolhe o dia nem o titular.
 */
export async function POST() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    const painel = await carregarPainelDoTitular(session.user.id);
    if (!painel.hoje || !painel.dias[0]?.dia)
      throw new HttpError('Ainda não há leitura do dia para abrir.', 409);
    return NextResponse.json(
      await registrarDiaComALyra(session.user.id, painel.hoje),
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível contar o dia de hoje.');
  }
}
