import { NextResponse } from 'next/server';
import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';
import { respostaDeErro } from '@/lib/http/api';
import { lerHoje } from '@/lib/painel/leitura-de-hoje';
import { montarLuaDaSemana } from '@/lib/painel/lua-da-semana';
import { lerPesosDosVinculos } from '@/lib/prevencao/servico';

export const runtime = 'nodejs';

/**
 * Adaptador privado dos cálculos existentes para o painel. Os próximos dias
 * saem só na Lua da semana, com a fase da Lua (tarefa 260).
 */
export async function GET() {
  try {
    const session = await requireServerSession();
    await requireFeatureEnabled(session, 'vedic_insights');
    const [painel, pesosDosVinculos] = await Promise.all([
      carregarPainelDoTitular(session.user.id),
      lerPesosDosVinculos(session.user.id),
    ]);
    // Fora do painel guardado: mudam a qualquer hora do dia. A leitura de
    // hoje é refeita a cada acesso (tarefa 258).
    return NextResponse.json(
      {
        hoje: painel.hoje,
        fuso: painel.fuso,
        faltando: painel.faltando,
        mapa: painel.mapa,
        leitura: painel.leitura,
        dias: painel.dias.slice(0, 1),
        pesosDosVinculos,
        leituraDeHoje: lerHoje(painel),
        luaDaSemana: montarLuaDaSemana(painel),
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível carregar suas leituras.');
  }
}
