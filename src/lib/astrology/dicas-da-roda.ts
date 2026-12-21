import { CASAS_INFO, SIGNOS_INFO } from '@/lib/lyra/conhecimento/jyotish';
import { CASAS, PLANETAS } from '@/lib/lyra/conhecimento/mapa-ocidental';
import { SIGNOS_OCIDENTAIS } from '@/lib/lyra/conhecimento/signos-ocidentais';

/**
 * Dicas curtas das rodas (tarefa 310): ao passar o mouse, ou tocar, num
 * planeta, signo ou casa aparece o nome e uma frase breve. Os textos vêm do
 * conhecimento curado da Lyra, nunca de um modelo de IA.
 */
export interface Dica {
  titulo: string;
  texto: string;
}

const SIGNOS = Object.keys(SIGNOS_OCIDENTAIS);
const maiuscula = (frase: string) =>
  frase.charAt(0).toLocaleUpperCase('pt-BR') + frase.slice(1);

const ASTROS: Record<string, Dica> = {
  ...Object.fromEntries(
    Object.entries(PLANETAS).map(([id, { nome, tema }]) => [
      id,
      { titulo: nome, texto: `${maiuscula(tema)}.` },
    ])
  ),
  rahu: {
    titulo: 'Rahu ☊',
    texto: 'Nodo norte da Lua: desejo, novidade e para onde a vida puxa.',
  },
  ketu: {
    titulo: 'Ketu ☋',
    texto: 'Nodo sul da Lua: desapego, intuição e o que você já traz pronto.',
  },
  lagna: {
    titulo: 'Ascendente (Lagna)',
    texto: 'O seu jeito de começar, de se mostrar e de cuidar do corpo.',
  },
};

/** Nome e frase de um planeta, nodo ou do ascendente. */
export function dicaDoAstro(id: string, grau?: string): Dica | null {
  const dica = ASTROS[id];
  if (!dica) return null;
  if (!grau) return dica;
  // Grau e minuto bastam; os segundos dos planetas lentos só pesam.
  const curto = /^\d+°\s*\d+'/.exec(grau)?.[0] ?? grau;
  return { ...dica, titulo: `${dica.titulo} · ${curto}` };
}

/**
 * Signo pelo índice (0 = Áries). Com `casa`, a dica diz também a área da vida
 * que o signo ocupa no mapa védico (casa inteira a partir do ascendente).
 */
export function dicaDoSigno(indice: number, casa?: number): Dica {
  const signo = SIGNOS[indice]!;
  const info = SIGNOS_INFO[indice]!;
  const daCasa = casa ? CASAS_INFO[casa - 1] : undefined;
  return {
    titulo: daCasa ? `${signo} · casa ${casa}` : signo,
    texto: `${maiuscula(info.qualidades)}.${daCasa ? ` Casa ${casa}: ${daCasa.temas}.` : ''}`,
  };
}

/** Casa do mapa ocidental (1 a 12). */
export function dicaDaCasa(numero: number): Dica | null {
  const tema = CASAS[numero - 1];
  return tema
    ? { titulo: `Casa ${numero}`, texto: `${maiuscula(tema)}.` }
    : null;
}

/** Casa inteira de um signo, contada a partir do signo do ascendente. */
export const casaDoSigno = (indice: number, signoDoAscendente: number) =>
  ((indice - signoDoAscendente + 12) % 12) + 1;

/** Atributos que o balão (`DicaDaRoda`) lê no elemento sob o ponteiro. */
export const atributosDaDica = (dica: Dica | null) =>
  dica ? { 'data-dica': dica.titulo, 'data-dica-texto': dica.texto } : {};
