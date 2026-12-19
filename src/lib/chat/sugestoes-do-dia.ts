/** Quantas perguntas prontas aparecem por dia quando a lista é longa. */
export const SUGESTOES_POR_DIA = 4;
/** Listas até este tamanho aparecem inteiras, como sempre foi. */
const LISTA_CURTA = 6;

/**
 * Perguntas prontas do dia (tarefa 265). Uma lista longa vira rodízio: cada
 * dia mostra as quatro seguintes, na ordem em que foram escritas, para a
 * pessoa encontrar perguntas novas quando volta. O dia é o do aparelho.
 */
export function sugestoesDoDia(lista: readonly string[], agora: Date) {
  const perguntas = lista.filter((item) => item.trim().length > 0);
  if (perguntas.length <= LISTA_CURTA) return perguntas;
  const dia = Math.floor(
    Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()) /
      86_400_000
  );
  const inicio = (dia * SUGESTOES_POR_DIA) % perguntas.length;
  return Array.from(
    { length: SUGESTOES_POR_DIA },
    (_, i) => perguntas[(inicio + i) % perguntas.length]
  );
}
