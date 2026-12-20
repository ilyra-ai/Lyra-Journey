import { somarDias } from '@/lib/acontecimentos/analise';
import { dataLocal } from '@/lib/astrology/tempo';
import { horarioDoLembrete } from '@/lib/lembretes/horarios';

/** Depois disso o aviso do dia é perdido: melhor calar do que chegar tarde. */
export const ATRASO_MAXIMO_MS = 2 * 60 * 60_000;

export interface AgendaDoAviso {
  hora: string;
  /** Quando a pessoa ligou ou mudou a hora: nada anterior a isso é enviado. */
  definidaEm: Date;
  /** Último dia civil já avisado. */
  ultimoDia: string | null;
}

/** Dia a avisar agora, ou `null` quando não é hora. */
export function diaDoAviso(agenda: AgendaDoAviso, fuso: string, agora: Date) {
  const hoje = dataLocal(agora, fuso);
  if (agenda.ultimoDia !== null && agenda.ultimoDia >= hoje) return null;
  const instante = horarioDoLembrete(hoje, agenda.hora, fuso);
  return instante >= agenda.definidaEm &&
    instante <= agora &&
    agora.getTime() - instante.getTime() <= ATRASO_MAXIMO_MS
    ? hoje
    : null;
}

/** Dia do próximo aviso, para a pessoa saber quando esperar. */
export function proximoAviso(agenda: AgendaDoAviso, fuso: string, agora: Date) {
  const hoje = dataLocal(agora, fuso);
  const aindaHoje =
    (agenda.ultimoDia === null || agenda.ultimoDia < hoje) &&
    horarioDoLembrete(hoje, agenda.hora, fuso) >= agora;
  return aindaHoje || diaDoAviso(agenda, fuso, agora)
    ? hoje
    : somarDias(hoje, 1);
}
