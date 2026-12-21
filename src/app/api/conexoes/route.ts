import { NextResponse } from 'next/server';

import { guardarComparacao, listarComparacoes } from '@/lib/conexoes/guardadas';
import { lerConexao } from '@/lib/conexoes/leitura';
import { esquemaDaConexao } from '@/lib/conexoes/sinastria';
import { SEM_CACHE, erroSemCache } from '@/lib/conexoes/resposta';
import { lerJson } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';
import { exigirDentroDoLimite } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Uma pessoa explora várias combinações; o teto evita uso automatizado. */
const LIMITE = {
  escopo: 'conexoes-da-alma',
  limite: 40,
  janelaSegundos: 3600,
} as const;

/** Comparações guardadas pela própria pessoa (tarefa 285). */
export async function GET() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    return NextResponse.json(
      { guardadas: await listarComparacoes(session.user.id) },
      { headers: SEM_CACHE }
    );
  } catch (error) {
    return erroSemCache(
      error,
      'Não foi possível abrir as suas comparações agora.'
    );
  }
}

/**
 * Alma Gêmea (tarefa 166), aberta a todos os planos desde a tarefa 375
 * (antes só do administrador, tarefa 268). O plano é
 * conferido antes de ler qualquer dado. Desde a tarefa 285 a comparação fica
 * guardada na conta, cifrada, para rever sem digitar de novo; os dados da
 * outra pessoa não vão para log, para memória nem para modelo de IA.
 */
export async function POST(request: Request) {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    await exigirDentroDoLimite(LIMITE, session.user.id);
    const pedido = await lerJson(request, esquemaDaConexao);
    const conteudo = { outra: pedido.outra, titular: pedido.titular ?? null };
    // Primeiro a leitura: dados que o motor recusa não são guardados.
    const leitura = await lerConexao(session.user.id, conteudo);
    const id = await guardarComparacao(session.user.id, conteudo, pedido.id);
    return NextResponse.json({ ...leitura, id }, { headers: SEM_CACHE });
  } catch (error) {
    return erroSemCache(
      error,
      'Não foi possível montar a leitura da Alma Gêmea agora.'
    );
  }
}
