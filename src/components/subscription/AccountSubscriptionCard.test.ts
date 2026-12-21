import { describe, expect, it } from 'vitest';

import { statusDaAssinatura } from './AccountSubscriptionCard';

describe('status da assinatura em pt-BR (tarefa 351)', () => {
  it('traduz os status da Stripe e não mostra o código em inglês', () => {
    expect(statusDaAssinatura('active')).toBe('Ativa');
    expect(statusDaAssinatura('past_due')).toBe('Pagamento atrasado');
    expect(statusDaAssinatura('canceled')).toBe('Cancelada');
    expect(statusDaAssinatura('desconhecido')).toBe('Em atualização');
  });
});
