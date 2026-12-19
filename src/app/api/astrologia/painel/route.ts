import { NextResponse } from 'next/server';
import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';
import { respostaDeErro } from '@/lib/http/api';
import { lerPesosDosVinculos } from '@/lib/prevencao/servico';

export const runtime = 'nodejs';

/** Adaptador privado dos cálculos existentes para os sete dias do painel. */
export async function GET() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    const [painel, pesosDosVinculos] = await Promise.all([
      carregarPainelDoTitular(session.user.id),
      lerPesosDosVinculos(session.user.id),
    ]);
    // Fora do painel guardado: a resposta muda a qualquer hora do dia.
    return NextResponse.json(
      { ...painel, pesosDosVinculos },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível carregar suas leituras.');
  }
}
