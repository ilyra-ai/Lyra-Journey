import { somarDias } from '@/lib/acontecimentos/analise';

/**
 * Sequência de dias com a Lyra (tarefa 259). Conta os dias em que a pessoa
 * abriu a leitura do dia. Um dia sem abrir vira pausa e não quebra a
 * sequência, no máximo uma vez a cada 7 dias; a pausa não soma na conta.
 */
export type EstadoDoDia = 'aberto' | 'pausa' | 'vazio';

export interface SequenciaDeDias {
  /** Dias abertos na sequência atual, com hoje. */
  dias: number;
  /** A pausa destes 7 dias já foi usada. */
  pausaUsada: boolean;
  /** Os últimos 7 dias, do mais antigo até hoje. */
  semana: Array<{ data: string; estado: EstadoDoDia }>;
}

export const DIAS_ENTRE_PAUSAS = 7;

export function calcularSequencia(
  abertos: Iterable<string>,
  hoje: string
): SequenciaDeDias {
  const datas = new Set(abertos);
  const pausas = new Set<string>();
  let dias = 0;
  let ultimaPausa: string | null = null;
  // Hoje ainda pode ser aberto: enquanto não for, a conta parte de ontem.
  let data = datas.has(hoje) ? hoje : somarDias(hoje, -1);
  for (;;) {
    if (datas.has(data)) {
      dias += 1;
    } else {
      const anterior = somarDias(data, -1);
      const podePausar =
        ultimaPausa === null ||
        data <= somarDias(ultimaPausa, -DIAS_ENTRE_PAUSAS);
      // Só é pausa quando há um dia aberto antes dela.
      if (!podePausar || !datas.has(anterior)) break;
      pausas.add(data);
      ultimaPausa = data;
    }
    data = somarDias(data, -1);
  }
  const semana = Array.from({ length: 7 }, (_, indice) => {
    const dia = somarDias(hoje, indice - 6);
    const estado: EstadoDoDia = datas.has(dia)
      ? 'aberto'
      : pausas.has(dia)
        ? 'pausa'
        : 'vazio';
    return { data: dia, estado };
  });
  return {
    dias,
    pausaUsada: semana.some((dia) => dia.estado === 'pausa'),
    semana,
  };
}
