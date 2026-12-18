import { describe, expect, it } from 'vitest';
import {
  descartarRascunho,
  entregarRascunho,
  guardarConversaAtiva,
  lerConversaAtiva,
  lerRascunho,
} from './conversa-ativa';

function memoria() {
  const dados = new Map<string, string>();
  return {
    getItem: (chave: string) => dados.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void dados.set(chave, valor),
    removeItem: (chave: string) => void dados.delete(chave),
    dados,
  };
}

const CONVERSA = '3f0c8e1a-5b7d-4c2e-9a41-0d6b2f8e7c15';

describe('conversa ativa entre o painel e o /chat (tarefa 147.CHAT.02)', () => {
  it('guarda e devolve a conversa só para a mesma conta', () => {
    const sessao = memoria();
    guardarConversaAtiva('conta-a', CONVERSA, sessao);
    expect(lerConversaAtiva('conta-a', sessao)).toBe(CONVERSA);
    expect(lerConversaAtiva('conta-b', sessao)).toBeNull();
  });

  it('esquece a conversa ao começar outra e recusa valores que não são id', () => {
    const sessao = memoria();
    guardarConversaAtiva('conta-a', CONVERSA, sessao);
    guardarConversaAtiva('conta-a', null, sessao);
    expect(lerConversaAtiva('conta-a', sessao)).toBeNull();
    guardarConversaAtiva('conta-a', '../outra?x=1', sessao);
    expect(sessao.dados.size).toBe(0);
    sessao.setItem('lyra:chat:conversa:conta-a', 'javascript:alert(1)');
    expect(lerConversaAtiva('conta-a', sessao)).toBeNull();
  });

  it('entrega o rascunho até ser descartado, à mesma conta e dentro do limite', () => {
    const sessao = memoria();
    entregarRascunho('conta-a', 'x'.repeat(2500), sessao);
    expect(lerRascunho('conta-b', sessao)).toBeNull();
    expect(lerRascunho('conta-a', sessao)).toHaveLength(2000);
    descartarRascunho('conta-a', sessao);
    expect(lerRascunho('conta-a', sessao)).toBeNull();
    entregarRascunho('conta-a', '   ', sessao);
    expect(sessao.dados.size).toBe(0);
  });

  it('segue sem lembrar quando o navegador não oferece armazenamento', () => {
    expect(lerConversaAtiva('conta-a', null)).toBeNull();
    expect(lerRascunho('conta-a', null)).toBeNull();
    expect(() => guardarConversaAtiva('conta-a', CONVERSA, null)).not.toThrow();
  });
});
