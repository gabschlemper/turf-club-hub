import { describe, expect, it } from 'vitest';
import { debtPaymentUpdate } from './debtPayment';

describe('Edição do pagamento de entradas', () => {
  it('limpa data e valor do pagamento ao reabrir uma dívida paga', () => {
    expect(debtPaymentUpdate('open', { paid_at: '2026-01-01T12:00:00Z', paid_amount: 570 }, 570))
      .toEqual({ paid_at: null, paid_amount: null });
  });
  it('preserva o pagamento existente quando a dívida continua paga', () => {
    expect(debtPaymentUpdate('paid', { paid_at: '2026-01-01T12:00:00Z', paid_amount: 570 }, 600)).toEqual({});
  });
  it('registra o pagamento integral ao mudar uma dívida em aberto para paga', () => {
    const update = debtPaymentUpdate('paid', { paid_at: null, paid_amount: null }, 570);
    expect(update.paid_amount).toBe(570);
    expect(Number.isNaN(Date.parse(update.paid_at!))).toBe(false);
  });
});