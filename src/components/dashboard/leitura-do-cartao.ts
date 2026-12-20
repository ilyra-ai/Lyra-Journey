import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { LeituraTropical } from '@/lib/lyra/leitura-tropical';

/**
 * Resumo do cartão "Meus mapas" (tarefa 252): duas ou três frases de cada
 * mapa, ao lado do desenho. São as primeiras frases da própria leitura do
 * motor, sem texto novo; a leitura inteira fica em "Saber mais".
 */
export type TipoDoCartao = 'vedico' | 'samadhi' | 'quantum';

/** Até o primeiro ponto seguido de espaço: "12.5" e "§3.4" não cortam. */
const primeiraFrase = (texto: string) => texto.trim().split(/(?<=[.!?])\s+/)[0];

const frases = (textos: ReadonlyArray<string | null | undefined>) => [
  ...new Set(
    textos
      .filter((texto): texto is string => Boolean(texto?.trim()))
      .map(primeiraFrase)
  ),
];

export function resumoDoMapa(
  leitura: LeituraDaLyra,
  tipo: TipoDoCartao
): string[] {
  if (tipo === 'vedico') {
    const { dasha, lua, lagna } = leitura.vedico;
    return frases([dasha, lua, lagna]);
  }
  // A síntese do Samādhi e o texto do Quântico já são curtos.
  return [tipo === 'samadhi' ? leitura.samadhi.sintese : leitura.quantum.texto];
}

/** Ocidental: Sol, ascendente e Lua. */
export function resumoDoOcidental(leitura: LeituraTropical): string[] {
  return frases([
    leitura.resumo,
    leitura.ascendente,
    leitura.planetas.find(({ planeta }) => planeta === 'lua')?.texto,
  ]);
}
