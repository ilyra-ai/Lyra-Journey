import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { faseDaLua } from '@/lib/astrology/fase-da-lua';
import { dataLocal } from '@/lib/astrology/tempo';
import { contaTemRecurso } from '@/lib/plans/service';
import {
  luaDeHojeSchema,
  type LuaDeHojeNoChat,
  type ParteDoChat,
} from './partes';

/**
 * Pergunta sobre a Lua de agora (tarefa 147.CHAT.03): "Lua de hoje", "fase
 * da Lua", "Lua atual", "como está a Lua". "Lua natal" e "minha Lua" ficam
 * de fora: falam do mapa de nascimento.
 */
const PEDIDO =
  /(?<!\p{L})(lua\s+(de\s+hoje|hoje|agora|atual|do\s+dia|de\s+agora)|fases?\s+da\s+lua|como\s+(est[aá]|anda|fica)\s+a\s+lua)(?!\p{L})/iu;

export function pedeLuaDeHoje(pergunta: string) {
  return PEDIDO.test(pergunta.normalize('NFC'));
}

/** "14:32" no mesmo dia; "amanhã, 03:10" quando passa da meia-noite. */
function ate(hora: string, instante: string, data: string, fuso: string) {
  const dia = dataLocal(new Date(instante), fuso);
  if (dia === data) return hora;
  const seguinte = new Date(`${data}T12:00:00Z`);
  seguinte.setUTCDate(seguinte.getUTCDate() + 1);
  return dia === seguinte.toISOString().slice(0, 10)
    ? `amanhã, ${hora}`
    : `${dia.slice(8, 10)}/${dia.slice(5, 7)}, ${hora}`;
}

/** O primeiro dia do painel, o mesmo do card "Lua de hoje". */
export function luaDeHojeDoPainel(
  painel: PainelCelestial,
  agora = new Date()
): LuaDeHojeNoChat {
  const hoje = painel.dias[0]?.dia;
  const pessoal = hoje?.pessoal;
  return luaDeHojeSchema.parse({
    tipo: 'lua-de-hoje',
    versao: 1,
    geradoEm: agora.toISOString(),
    indisponivel: hoje ? null : 'sem-local',
    dia: hoje
      ? {
          data: hoje.data,
          local: hoje.local.rotulo.slice(0, 120),
          fuso: hoje.local.fuso,
          fase: faseDaLua(hoje.tithi),
          signo: hoje.signoDaLua,
          paksha: hoje.tithi.paksha,
          tithi: {
            nome: hoje.tithi.nome,
            ate: ate(
              hoje.tithi.termina,
              hoje.tithi.terminaEm,
              hoje.data,
              hoje.local.fuso
            ),
          },
          nakshatra: {
            nome: hoje.nakshatra.nome,
            ate: ate(
              hoje.nakshatra.termina,
              hoje.nakshatra.terminaEm,
              hoje.data,
              hoje.local.fuso
            ),
          },
          nascerDoSol: hoje.nascerDoSol,
          porDoSol: hoje.porDoSol,
          pessoal: pessoal
            ? {
                casa: pessoal.chandra.casa,
                chandrashtama: pessoal.chandra.chandrashtama,
                tema: pessoal.tara.tema || null,
                sentido: pessoal.tara.sentido || null,
                conselho: pessoal.tara.conselho || null,
              }
            : null,
          faltaHora: hoje.pessoalIndisponivel === 'hora-de-nascimento',
        }
      : null,
  });
}

/** Sem o recurso de mapas no plano, o bloco diz isso em vez de sumir. */
export async function montarLuaDeHojeDoChat(
  usuario: string,
  agora = new Date()
): Promise<ParteDoChat[]> {
  if (!(await contaTemRecurso(usuario, 'vedic_insights')))
    return [
      luaDeHojeSchema.parse({
        tipo: 'lua-de-hoje',
        versao: 1,
        geradoEm: agora.toISOString(),
        indisponivel: 'plano',
        dia: null,
      }),
    ];
  return [
    luaDeHojeDoPainel(await carregarPainelDoTitular(usuario, agora), agora),
  ];
}
