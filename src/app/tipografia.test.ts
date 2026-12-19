import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

function arquivos(extensao: string): string[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((nome) => nome.endsWith(extensao) && !nome.includes('.test.'))
    .map((nome) => join(SRC, nome));
}

/** A frase de abertura pública e a tela de abertura têm tamanho próprio. */
function ehAbertura(arquivo: string, valor: string): boolean {
  return /hero/.test(valor) || arquivo.endsWith('SplashScreen.module.css');
}

describe('escala única de texto (tarefa 249)', () => {
  it('nenhuma folha de estilo usa tamanho de fonte fora da escala', () => {
    const soltos: string[] = [];
    for (const arquivo of arquivos('.css')) {
      const css = readFileSync(arquivo, 'utf8');
      for (const [, valor] of css.matchAll(/(?<!-)font-size:\s*([^;]+);/g)) {
        if (/var\(--texto-/.test(valor) || valor.trim() === 'inherit') continue;
        if (ehAbertura(arquivo, valor)) continue;
        soltos.push(`${relative(SRC, arquivo)}: ${valor.trim()}`);
      }
    }
    expect(soltos).toEqual([]);
  });

  it('nenhum componente usa tamanho arbitrário do Tailwind', () => {
    const soltos: string[] = [];
    for (const arquivo of arquivos('.tsx')) {
      const codigo = readFileSync(arquivo, 'utf8');
      for (const [classe] of codigo.matchAll(/text-\[[\d.]+(?:rem|px|em)\]/g)) {
        soltos.push(`${relative(SRC, arquivo)}: ${classe}`);
      }
    }
    expect(soltos).toEqual([]);
  });

  it('a escala tem seis tamanhos e nenhum abaixo de 12 px', () => {
    const css = readFileSync(join(SRC, 'app', 'globals.css'), 'utf8');
    const tamanhos = [...css.matchAll(/--texto-([a-z]+):\s*([^;]+);/g)];
    expect(tamanhos.map(([, nome]) => nome)).toEqual([
      'legenda',
      'apoio',
      'corpo',
      'cartao',
      'secao',
      'pagina',
    ]);
    for (const [, , valor] of tamanhos) {
      const menor = Number(/([\d.]+)rem/.exec(valor)?.[1]);
      expect(menor * 16).toBeGreaterThanOrEqual(12);
    }
  });
});
