import type { ResumoDaConversa } from '@/lib/chat/tipos';

/**
 * Lateral de conversas do chat (tarefa 237): as conversas, já na ordem da
 * API (mais recentes primeiro), agrupadas por quando foram atualizadas,
 * pelo calendário local de quem está usando.
 */
export type RotuloDoGrupo =
  'Hoje' | 'Ontem' | 'Esta semana' | 'Este mês' | 'Mais antigas';

export interface GrupoDeConversas {
  rotulo: RotuloDoGrupo;
  conversas: ResumoDaConversa[];
}

const DIA = 24 * 60 * 60 * 1000;

function inicioDoDia(data: Date): number {
  return new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate()
  ).getTime();
}

export function rotuloDaData(atualizadaEm: string, agora: Date): RotuloDoGrupo {
  const instante = new Date(atualizadaEm);
  if (Number.isNaN(instante.getTime())) return 'Mais antigas';
  const hoje = inicioDoDia(agora);
  const dia = inicioDoDia(instante);
  if (dia >= hoje) return 'Hoje';
  if (dia >= hoje - DIA) return 'Ontem';
  if (dia > hoje - 7 * DIA) return 'Esta semana';
  if (
    instante.getFullYear() === agora.getFullYear() &&
    instante.getMonth() === agora.getMonth()
  )
    return 'Este mês';
  return 'Mais antigas';
}

/** Mantém a ordem recebida; um grupo novo começa quando o rótulo muda. */
export function agruparConversas(
  conversas: readonly ResumoDaConversa[],
  agora: Date
): GrupoDeConversas[] {
  const grupos: GrupoDeConversas[] = [];
  for (const conversa of conversas) {
    const rotulo = rotuloDaData(conversa.atualizadaEm, agora);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.rotulo === rotulo) ultimo.conversas.push(conversa);
    else grupos.push({ rotulo, conversas: [conversa] });
  }
  return grupos;
}
