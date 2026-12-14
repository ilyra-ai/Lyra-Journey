import { describe, expect, it } from 'vitest';

import { renovacaoDesligada } from './renovacao';

describe('renovacaoDesligada', () => {
  it('renova quando nenhum fim está agendado', () => {
    expect(
      renovacaoDesligada({ cancel_at_period_end: false, cancel_at: null })
    ).toBe(false);
  });

  it('não renova quando o admin pediu o fim no período', () => {
    // A Stripe também preenche cancel_at nesse caso; o booleano basta.
    expect(
      renovacaoDesligada({ cancel_at_period_end: true, cancel_at: 1798139191 })
    ).toBe(true);
  });

  it('não renova quando o portal agendou o fim só por cancel_at', () => {
    // Formato real do evento customer.subscription.updated enviado pelo
    // portal da Stripe em 27/11/2026 (API 2026-11-18).
    expect(
      renovacaoDesligada({ cancel_at_period_end: false, cancel_at: 1798139191 })
    ).toBe(true);
  });
});
