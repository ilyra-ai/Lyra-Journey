import { faseDaLua, type FaseDaLua } from '@/lib/astrology/fase-da-lua';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';

/**
 * Lua da semana (tarefa 260): o calendário de domingo a sábado da semana de
 * hoje, no fuso do perfil. Os dias que já passaram e o de hoje vêm com a
 * leitura. O futuro fica na neblina: só a data e a fase da Lua saem do
 * servidor, para a surpresa não estar escondida apenas na tela.
 */
export type DiaDoPainel = PainelCelestial['dias'][number];

interface LuaDoDia {
  data: string;
  fase: FaseDaLua | null;
  /** Dia lunar de 0 (começo da crescente) a 29 (Lua nova), para o desenho. */
  diaLunar: number | null;
}
export type DiaDaLua =
  | (LuaDoDia & { momento: 'passado' | 'hoje'; dia: DiaDoPainel })
  | (LuaDoDia & { momento: 'futuro' });

export interface LuaDaSemana {
  /** No hemisfério sul, o lado iluminado da Lua aparece invertido. */
  sul: boolean;
  dias: DiaDaLua[];
}

function luaDoDia({ data, dia }: DiaDoPainel): LuaDoDia {
  return {
    data,
    fase: dia ? faseDaLua(dia.tithi) : null,
    diaLunar: dia ? dia.tithi.indice : null,
  };
}

export function montarLuaDaSemana(
  painel: Pick<PainelCelestial, 'hoje' | 'sul' | 'dias' | 'diasAnteriores'>
): LuaDaSemana | null {
  const [hoje, ...proximos] = painel.dias;
  if (!painel.hoje || !hoje) return null;
  const faltam = 6 - painel.diasAnteriores.length;
  return {
    sul: painel.sul,
    dias: [
      ...painel.diasAnteriores.map((dia): DiaDaLua => ({
        ...luaDoDia(dia),
        momento: 'passado',
        dia,
      })),
      { ...luaDoDia(hoje), momento: 'hoje', dia: hoje },
      ...proximos
        .slice(0, faltam)
        .map((dia): DiaDaLua => ({ ...luaDoDia(dia), momento: 'futuro' })),
    ],
  };
}
