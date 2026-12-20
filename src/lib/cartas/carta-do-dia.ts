import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { NAKSHATRAS } from '@/lib/astrology/sideral';

import { BARALHO, type Carta } from './baralho';

const posicao = (nome: string) =>
  NAKSHATRAS.indexOf(nome as (typeof NAKSHATRAS)[number]);

/**
 * Carta do dia (tarefa 261), sem sorteio: a contagem da Lua do dia (ao nascer
 * do sol) a partir da estrela de nascimento, de 1 a 27, escolhe a carta. A
 * mesma pessoa vê a mesma carta o dia inteiro. Sem mapa pessoal, não há carta.
 */
export function cartaDoDia(
  painel: Pick<PainelCelestial, 'mapa' | 'dias'>
): { dia: string; carta: Carta } | null {
  const hoje = painel.dias[0];
  if (!hoje?.dia?.pessoal || !painel.mapa) return null;
  const natal = posicao(painel.mapa.lua.nakshatra);
  const doDia = posicao(hoje.dia.nakshatra.nome);
  if (natal < 0 || doDia < 0) return null;
  return { dia: hoje.data, carta: BARALHO[(doDia - natal + 27) % 27] };
}
