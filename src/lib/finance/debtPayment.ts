import type { Debt, DebtUpdate } from '@/hooks/useDebts';

export function debtPaymentUpdate(status: 'paid' | 'open', debt: Pick<Debt, 'paid_at' | 'paid_amount'>, amount: number): DebtUpdate {
  if (status === 'open') return { paid_at: null, paid_amount: null };
  if (debt.paid_at) return {};
  return { paid_at: new Date().toISOString(), paid_amount: amount };
}