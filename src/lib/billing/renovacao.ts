import type Stripe from 'stripe';

/**
 * Diz se a renovação de uma assinatura da Stripe está desligada, isto é, se
 * ela já tem data para terminar.
 *
 * A Stripe agenda o fim de duas formas: `cancel_at_period_end = true` (usada
 * pela operação do admin) ou `cancel_at` com uma data. O portal do cliente,
 * na API atual, cancela "no fim do período" preenchendo só `cancel_at` e
 * deixa `cancel_at_period_end = false`; ler apenas o booleano fazia o app
 * tratar como renovável uma assinatura já cancelada pela pessoa (tarefa 171).
 */
export function renovacaoDesligada(
  assinatura: Pick<Stripe.Subscription, 'cancel_at_period_end' | 'cancel_at'>
): boolean {
  return assinatura.cancel_at_period_end || assinatura.cancel_at != null;
}
