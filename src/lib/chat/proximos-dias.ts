import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { contaTemRecurso } from '@/lib/plans/service';
import {
  proximosDiasSchema,
  type ParteDoChat,
  type ProximosDiasNoChat,
} from './partes';

/**
 * Pergunta sobre os próximos dias (tarefa 147.CHAT.03): "próximos dias",
 * "próxima semana", "esta semana", "semana que vem" ou "amanhã". Inclui a
 * sugestão "Próximos dias" do chat do painel. As bordas usam \p{L} porque
 * `\b` não reconhece "ã" como letra.
 */
const PEDIDO =
  /(?<!\p{L})(pr[oó]xim[oa]s?\s+(dias|semana)|(esta|essa|nesta|nessa)\s+semana|semana\s+que\s+vem|amanh[ãa])(?!\p{L})/iu;

export function pedeProximosDias(pergunta: string) {
  return PEDIDO.test(pergunta.normalize('NFC'));
}

const NOMES = {
  vedico: 'Védico',
  samadhi: 'Lyra DM Samādhi',
  quantum: 'Quântico',
} as const;

/** Corta no limite do contrato sem quebrar uma palavra no meio. */
function cortar(texto: string | null | undefined, maximo: number) {
  const limpo = texto?.trim();
  if (!limpo) return null;
  if (limpo.length <= maximo) return limpo;
  const corte = limpo.slice(0, maximo - 1);
  const espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > maximo / 2 ? espaco : corte.length)}…`;
}

/**
 * Converte os sete dias do painel no bloco do chat. É o mesmo cálculo da
 * linha temporal do painel e do pop-up de cada data: nenhum texto é escrito
 * aqui, só escolhido e cortado no limite do contrato.
 */
export function proximosDiasDoPainel(
  painel: PainelCelestial,
  agora = new Date()
): ProximosDiasNoChat {
  return proximosDiasSchema.parse({
    tipo: 'proximos-dias',
    versao: 1,
    geradoEm: agora.toISOString(),
    fuso: cortar(painel.fuso, 64),
    indisponivel: painel.dias.length ? null : 'sem-local',
    faltaNascimento: painel.dias.some((dia) => !dia.leitura),
    dias: painel.dias.map((item) => {
      const pessoal = item.dia?.pessoal;
      const leitura = item.leitura;
      return {
        data: item.data,
        tema: cortar(pessoal?.tara.tema ?? item.dia?.yoga.nome, 80),
        lua: item.dia
          ? cortar(
              `Lua em ${item.dia.signoDaLua} · ${item.dia.tithi.nome} · ${item.dia.tithi.paksha}`,
              160
            )
          : null,
        sentido: cortar(pessoal?.tara.sentido, 500),
        conselho: cortar(pessoal?.tara.conselho, 300),
        mapas: leitura
          ? (
              [
                ['vedico', leitura.vedico.dasha ?? leitura.vedico.lua],
                ['samadhi', leitura.samadhi.sintese],
                ['quantum', leitura.quantum.texto],
              ] as const
            ).flatMap(([id, resumo]) => {
              const texto = cortar(resumo, 1500);
              return texto ? [{ id, nome: NOMES[id], resumo: texto }] : [];
            })
          : [],
        erro: cortar(item.erro, 300),
      };
    }),
  });
}

/** Sem o recurso de mapas no plano, o bloco diz isso em vez de sumir. */
export async function montarProximosDiasDoChat(
  usuario: string,
  agora = new Date()
): Promise<ParteDoChat[]> {
  if (!(await contaTemRecurso(usuario, 'vedic_insights')))
    return [
      proximosDiasSchema.parse({
        tipo: 'proximos-dias',
        versao: 1,
        geradoEm: agora.toISOString(),
        fuso: null,
        indisponivel: 'plano',
        faltaNascimento: false,
        dias: [],
      }),
    ];
  return [
    proximosDiasDoPainel(await carregarPainelDoTitular(usuario, agora), agora),
  ];
}
