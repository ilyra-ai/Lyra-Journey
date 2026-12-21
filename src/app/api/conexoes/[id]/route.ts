import { NextResponse } from 'next/server';
import { z } from 'zod';

import { apagarComparacao, lerComparacao } from '@/lib/conexoes/guardadas';
import { lerConexao } from '@/lib/conexoes/leitura';
import { SEM_CACHE, erroSemCache } from '@/lib/conexoes/resposta';
import { HttpError } from '@/lib/http-error';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Contexto = { params: Promise<{ id: string }> };

/** Sempre da própria sessão: uma conta nunca abre a comparação de outra. */
async function abrir(c: Contexto) {
  const sessao = await requireServerSession();
  await requireFeatureEnabled(sessao, 'vedic_insights');
  const id = z.uuid().safeParse((await c.params).id);
  if (!id.success) throw new HttpError('Comparação não encontrada.', 404);
  return { userId: sessao.user.id, id: id.data };
}

/** Reabre a leitura de uma comparação guardada (tarefa 285). */
export async function GET(_request: Request, c: Contexto) {
  try {
    const { userId, id } = await abrir(c);
    const conteudo = await lerComparacao(userId, id);
    if (!conteudo) throw new HttpError('Comparação não encontrada.', 404);
    return NextResponse.json(
      { ...(await lerConexao(userId, conteudo)), id },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    return erroSemCache(erro, 'Não foi possível abrir esta comparação agora.');
  }
}

export async function DELETE(_request: Request, c: Contexto) {
  try {
    const { userId, id } = await abrir(c);
    await apagarComparacao(userId, id);
    return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
  } catch (erro) {
    return erroSemCache(erro, 'Não foi possível apagar esta comparação agora.');
  }
}
