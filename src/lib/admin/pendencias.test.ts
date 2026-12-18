import { describe, expect, it } from 'vitest';
import { montarPendencias } from './pendencias';

const zero = {
  verbetes: 0,
  exames: 0,
  webhooks: 0,
  conciliacao: 0,
  atraso: 0,
  rascunhos: 0,
};
const agora = new Date('2026-12-18T12:00:00Z');

describe('montarPendencias', () => {
  it('sem nada pendente, devolve lista e áreas vazias', () => {
    expect(montarPendencias(zero, agora)).toEqual({
      pendencias: [],
      porArea: {},
      consultadoEm: '2026-12-18T12:00:00.000Z',
    });
  });

  it('soma por área e escreve singular e plural', () => {
    const r = montarPendencias(
      { ...zero, verbetes: '1', exames: 12, webhooks: 2, atraso: 1 },
      agora
    );
    expect(r.porArea).toEqual({ financeiro: 3, 'inteligencia-artificial': 13 });
    expect(r.pendencias.map((p) => p.titulo)).toEqual([
      '2 avisos da Stripe falharam ao processar',
      '1 assinatura com pagamento em atraso',
      '1 verbete da Lyra espera aprovação',
      '12 propostas de exames esperam revisão',
    ]);
  });
});
