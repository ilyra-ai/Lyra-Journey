import { NextResponse } from 'next/server';

import { cartaPorId } from '@/lib/cartas/baralho';
import { listarCartas, retirarCarta } from '@/lib/cartas/servico';
import { respostaDeErro } from '@/lib/http/api';
import { HttpError } from '@/lib/http-error';
import { requireServerSession } from '@/lib/mysql/server-auth';

export const runtime = 'nodejs';

/** Retira uma carta da coleção da própria sessão (tarefa 261). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ carta: string }> }
) {
  try {
    const session = await requireServerSession();
    const carta = cartaPorId((await params).carta);
    if (!carta) throw new HttpError('Carta não encontrada.', 404);
    await retirarCarta(session.user.id, carta.id);
    return NextResponse.json(
      { colecao: await listarCartas(session.user.id) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível retirar a carta.');
  }
}
