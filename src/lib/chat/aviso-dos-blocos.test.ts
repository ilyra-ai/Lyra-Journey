import { describe, expect, it } from 'vitest';
import { avisoDosBlocos } from './aviso-dos-blocos';
import { painelDoChatSchema, type ParteDoChat } from './partes';

const painel = (dias: number) =>
  painelDoChatSchema.parse({
    tipo: 'painel',
    versao: 1,
    titulo: 'Seus registros recentes',
    geradoEm: '2026-12-18T20:00:00.000Z',
    indisponivel: dias ? null : 'sem-dados',
    dias: Array.from({ length: dias }, (_, i) => ({
      data: `2026-12-1${2 + i}`,
      passos: 7000 + i,
      sono: null,
      vfc: 40,
      prontidao: null,
    })),
  });

describe('aviso ao modelo sobre os blocos da resposta (tarefa 147.CHAT.03)', () => {
  it('sem blocos, nada é acrescentado às instruções', () => {
    expect(avisoDosBlocos([])).toBeNull();
  });

  it('diz que o painel sem registros já está na tela e proíbe negar', () => {
    const aviso = avisoDosBlocos([painel(0)])!;
    expect(aviso).toContain('não há registros');
    expect(aviso).toContain('Não diga que não pode mostrar');
  });

  it('descreve o período real do painel e dos outros blocos', () => {
    const lua: ParteDoChat = {
      tipo: 'lua-de-hoje',
      versao: 1,
      geradoEm: '2026-12-18T20:00:00.000Z',
      indisponivel: null,
      dia: {
        data: '2026-12-18',
        local: 'São Paulo',
        fuso: 'America/Sao_Paulo',
        fase: 'Crescente',
        signo: 'Peixes',
        paksha: 'Shukla Paksha',
        tithi: { nome: 'Navami', ate: '14:44' },
        nakshatra: { nome: 'Revati', ate: '07:39' },
        nascerDoSol: '05:15',
        porDoSol: '18:50',
        pessoal: null,
        faltaHora: true,
      },
    };
    const aviso = avisoDosBlocos([painel(3), lua])!;
    expect(aviso).toContain('3 dia(s) com registros entre 12/12 e 14/12');
    expect(aviso).toContain('Lua crescente em Peixes');
    // Os valores das métricas de saúde não vão ao modelo.
    expect(aviso).not.toContain('7000');
    expect(aviso).toContain('não avalie a saúde');
    expect(
      aviso.split('\n').filter((linha) => linha.startsWith('- '))
    ).toHaveLength(2);
  });
});
