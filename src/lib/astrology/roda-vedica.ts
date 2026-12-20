/**
 * Geometria da roda védica do cartão do Painel (tarefa 307): o signo do
 * ascendente fica inteiro no alto, como nos softwares de Jyotish, e os signos
 * seguem no sentido anti-horário. Só organiza posições já calculadas.
 */

/** Folga, em graus, entre um astro e a divisa do signo. */
const FOLGA = 4;
/** Distância confortável entre dois astros do mesmo signo, em graus. */
const DISTANCIA = 9.5;

/**
 * Longitude que deve ficar à esquerda da roda (`ponto`, em
 * `roda-ocidental.ts`) para o meio do signo pedido ficar no alto.
 */
export function esquerdaDaRoda(signoNoAlto: number) {
  return (signoNoAlto * 30 + 105) % 360;
}

/** Abaixo disto, em graus, dois números lado a lado se encostam. */
const ESPACO_DO_NUMERO = 13;

/**
 * Separa os astros que ficariam um sobre o outro sem mudar a ordem nem tirar
 * ninguém do próprio signo. `baixo` alterna em duas alturas os graus escritos
 * de vizinhos próximos.
 */
export function acomodarNosSignos<T extends { longitude: number }>(
  astros: readonly T[]
): Array<T & { posicaoNoDesenho: number; baixo: boolean }> {
  const porSigno = new Map<number, T[]>();
  for (const astro of astros) {
    const signo = Math.floor(astro.longitude / 30) % 12;
    porSigno.set(signo, [...(porSigno.get(signo) ?? []), astro]);
  }
  const acomodados = [...porSigno].flatMap(([signo, grupo]) => {
    grupo.sort((a, b) => a.longitude - b.longitude);
    const maximo = 30 - FOLGA;
    const distancia = Math.min(
      DISTANCIA,
      (maximo - FOLGA) / Math.max(1, grupo.length - 1)
    );
    const lugares = grupo.map((astro) =>
      Math.min(maximo, Math.max(FOLGA, astro.longitude % 30))
    );
    for (let i = 1; i < lugares.length; i++) {
      lugares[i] = Math.max(lugares[i], lugares[i - 1] + distancia);
    }
    let teto = maximo;
    for (let i = lugares.length - 1; i >= 0; i--) {
      lugares[i] = Math.min(lugares[i], teto);
      teto = lugares[i] - distancia;
    }
    return grupo.map((astro, i) => ({
      ...astro,
      posicaoNoDesenho: signo * 30 + lugares[i],
      baixo: false,
    }));
  });
  acomodados.sort((a, b) => a.posicaoNoDesenho - b.posicaoNoDesenho);
  const total = acomodados.length;
  const folgaAntes = (i: number) =>
    (acomodados[i % total].posicaoNoDesenho -
      acomodados[(i - 1 + total) % total].posicaoNoDesenho +
      360) %
    360;
  // A alternância começa depois do maior vão, para fechar a volta sem choque.
  let inicio = 0;
  for (let i = 1; i < total; i++) {
    if (folgaAntes(i) > folgaAntes(inicio)) inicio = i;
  }
  for (let passo = 1; passo < total; passo++) {
    const i = (inicio + passo) % total;
    acomodados[i].baixo =
      folgaAntes(i) < ESPACO_DO_NUMERO &&
      !acomodados[(i - 1 + total) % total].baixo;
  }
  return acomodados;
}
