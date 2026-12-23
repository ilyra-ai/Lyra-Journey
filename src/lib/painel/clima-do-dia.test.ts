import { describe, expect, it } from 'vitest';

import { climaDoDia } from './clima-do-dia';

const dia = (
  nome: string,
  qualidade: 'favoravel' | 'neutro' | 'desfavoravel',
  lua: 'favoravel' | 'neutro' | 'desfavoravel' = 'neutro',
  chandrashtama = false
) => ({
  tara: { nome, qualidade },
  chandra: { qualidade: lua, chandrashtama },
});

describe('climaDoDia', () => {
  it('Chandrashtama é sempre o dia mais delicado, mesmo com Tara favorável', () => {
    expect(
      climaDoDia(dia('Parama Mitra', 'favoravel', 'desfavoravel', true))
    ).toBe('pessimo');
  });
  it('Naidhana (desgaste) vira tempestade', () => {
    expect(climaDoDia(dia('Naidhana', 'desfavoravel', 'favoravel'))).toBe(
      'pessimo'
    );
  });
  it('outros Taras desfavoráveis viram chuva', () => {
    expect(climaDoDia(dia('Vipat', 'desfavoravel', 'favoravel'))).toBe('ruim');
    expect(climaDoDia(dia('Pratyari', 'desfavoravel'))).toBe('ruim');
  });
  it('Parama Mitra, ou Tara e Lua favoráveis juntos, é dia maravilhoso', () => {
    expect(climaDoDia(dia('Parama Mitra', 'favoravel'))).toBe('maravilhoso');
    expect(climaDoDia(dia('Sampat', 'favoravel', 'favoravel'))).toBe(
      'maravilhoso'
    );
  });
  it('Tara favorável com a Lua neutra é dia bom', () => {
    expect(climaDoDia(dia('Kshema', 'favoravel'))).toBe('bom');
  });
  it('Tara neutro depende da Lua do dia', () => {
    expect(climaDoDia(dia('Janma', 'neutro'))).toBe('bom');
    expect(climaDoDia(dia('Janma', 'neutro', 'desfavoravel'))).toBe('ruim');
  });
});
