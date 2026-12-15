import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { LeituraTropical } from '@/lib/lyra/leitura-tropical';

/**
 * Parágrafos do cartão "Meus mapas" (tarefa 240): antes só uma frase de
 * cada mapa, cortada em 5 linhas; agora a leitura de cada perspectiva com
 * os trechos já calculados pelo motor, na ordem em que fazem sentido. O
 * cartão rola por dentro e "Explorar meu mapa" continua abrindo o mapa
 * completo. Nada aqui é inventado: só textos da leitura.
 */
export type TipoDoCartao = 'vedico' | 'samadhi' | 'quantum';

const semVazios = (itens: ReadonlyArray<string | null | undefined>) =>
  itens
    .map((item) => item?.trim())
    .filter((item): item is string => Boolean(item))
    // O mesmo texto pode vir em dois campos (ex.: período e Lua sem hora).
    .filter((item, indice, todos) => todos.indexOf(item) === indice);

export function paragrafosDoMapa(
  leitura: LeituraDaLyra,
  tipo: TipoDoCartao
): string[] {
  if (tipo === 'vedico') {
    return semVazios([
      leitura.vedico.dasha ?? leitura.vedico.lua,
      leitura.vedico.lua,
      leitura.vedico.sol,
      leitura.vedico.lagna,
      leitura.vedico.dosha.texto,
    ]);
  }
  if (tipo === 'samadhi') {
    return semVazios([
      leitura.samadhi.sintese,
      leitura.samadhi.terrestre,
      leitura.samadhi.sutil,
      leitura.samadhi.celestial,
    ]);
  }
  return semVazios([leitura.quantum.texto, ...leitura.quantum.indisponivel]);
}

/** Leitura ocidental: resumo, ascendente e os três primeiros planetas. */
export function paragrafosDoOcidental(leitura: LeituraTropical): string[] {
  return semVazios([
    leitura.resumo,
    leitura.ascendente,
    ...leitura.planetas
      .filter(({ planeta }) => planeta !== 'sol')
      .slice(0, 3)
      .map(({ texto }) => texto),
  ]);
}
