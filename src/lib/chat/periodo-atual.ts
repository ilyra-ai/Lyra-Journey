import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { contaTemRecurso } from '@/lib/plans/service';
import {
  periodoAtualSchema,
  type ParteDoChat,
  type PeriodoAtualNoChat,
} from './partes';

/**
 * Pergunta sobre o período de vida (tarefa 147.CHAT.03): dasha, mahadasha,
 * antardasha, subperíodo, "período atual", "meu período", "período de vida".
 */
const PEDIDO =
  /(?<!\p{L})((maha|antar)?dashas?|subper[ií]odos?|per[ií]odo\s+(atual|vigente|de\s+vida)|meu\s+per[ií]odo)(?!\p{L})/iu;

export function pedePeriodoAtual(pergunta: string) {
  return PEDIDO.test(pergunta.normalize('NFC'));
}

/** O mesmo mapa do card "Seu período atual" do painel. */
export function periodoAtualDoPainel(
  painel: PainelCelestial,
  agora = new Date()
): PeriodoAtualNoChat {
  const mapa = painel.mapa;
  const comDatas = mapa?.precisaoDaHora === 'informada';
  const dasha = mapa?.dasha;
  const periodo = (p: { nome: string; inicio: string; fim?: string } | null) =>
    p
      ? {
          nome: p.nome,
          inicio: comDatas ? p.inicio : null,
          fim: comDatas && p.fim ? p.fim : null,
        }
      : null;
  const leitura = painel.leitura?.vedico.dasha?.trim() || null;
  return periodoAtualSchema.parse({
    tipo: 'periodo-atual',
    versao: 1,
    geradoEm: agora.toISOString(),
    indisponivel: mapa ? null : 'sem-nascimento',
    fuso: painel.fuso,
    precisaoDaHora: mapa?.precisaoDaHora ?? null,
    mahadasha: periodo(dasha?.mahadasha ?? null),
    antardasha: periodo(dasha?.antardasha ?? null),
    proxima: periodo(dasha?.proximaAntardasha ?? null),
    possiveis: dasha ? [] : (mapa?.possibilidades?.mahadashas ?? []),
    leitura:
      leitura && leitura.length > 1500 ? `${leitura.slice(0, 1499)}…` : leitura,
  });
}

/** Sem o recurso de mapas no plano, o bloco diz isso em vez de sumir. */
export async function montarPeriodoAtualDoChat(
  usuario: string,
  agora = new Date()
): Promise<ParteDoChat[]> {
  if (!(await contaTemRecurso(usuario, 'vedic_insights')))
    return [
      periodoAtualSchema.parse({
        tipo: 'periodo-atual',
        versao: 1,
        geradoEm: agora.toISOString(),
        indisponivel: 'plano',
        fuso: null,
        precisaoDaHora: null,
        mahadasha: null,
        antardasha: null,
        proxima: null,
        possiveis: [],
        leitura: null,
      }),
    ];
  return [
    periodoAtualDoPainel(await carregarPainelDoTitular(usuario, agora), agora),
  ];
}
