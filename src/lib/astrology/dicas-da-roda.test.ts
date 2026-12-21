import { describe, expect, it } from 'vitest';

import {
  atributosDaDica,
  casaDoSigno,
  dicaDaCasa,
  dicaDoAstro,
  dicaDoSigno,
} from './dicas-da-roda';

describe('dicas das rodas (tarefa 310)', () => {
  it('dá nome e uma frase curta a todos os astros desenhados', () => {
    const ids = [
      'lagna',
      'sol',
      'lua',
      'marte',
      'mercurio',
      'jupiter',
      'venus',
      'saturno',
      'rahu',
      'ketu',
      'urano',
      'netuno',
      'plutao',
    ];
    for (const id of ids) {
      const dica = dicaDoAstro(id);
      expect(dica?.titulo).toBeTruthy();
      expect(dica!.texto.length).toBeLessThanOrEqual(80);
    }
    expect(dicaDoAstro('lua', "12°30'")?.titulo).toBe("Lua · 12°30'");
    expect(dicaDoAstro('netuno', `19°17'19"`)?.titulo).toBe("Netuno · 19°17'");
    expect(dicaDoAstro('desconhecido')).toBeNull();
  });

  it('conta as casas inteiras a partir do signo do ascendente', () => {
    expect(casaDoSigno(9, 9)).toBe(1);
    expect(casaDoSigno(1, 9)).toBe(5);
    expect(casaDoSigno(8, 9)).toBe(12);
  });

  it('junta signo e casa numa dica breve', () => {
    const dica = dicaDoSigno(1, 5);
    expect(dica.titulo).toBe('Touro · casa 5');
    expect(dica.texto).toMatch(/^Estabilidade.*Casa 5: /);
    expect(dicaDoSigno(0).titulo).toBe('Áries');
    expect(dicaDaCasa(10)?.texto).toMatch(/^Atuação pública/);
    expect(dicaDaCasa(13)).toBeNull();
  });

  it('vira atributos só quando há dica', () => {
    expect(atributosDaDica(null)).toEqual({});
    expect(atributosDaDica({ titulo: 'Sol', texto: 'Brilho.' })).toEqual({
      'data-dica': 'Sol',
      'data-dica-texto': 'Brilho.',
    });
  });
});
