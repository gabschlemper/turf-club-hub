import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useExpenses } from './useExpenses';
const mocks = vi.hoisted(() => ({ insert: vi.fn(), update: vi.fn(), single: vi.fn(), toast: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'admin', clubId: 'club' } }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const chain = { select: () => chain, is: () => chain, eq: () => chain, order: async () => ({ data: [], error: null }), single: mocks.single };
  return { ...chain, insert: (payload: unknown) => { mocks.insert(payload); return chain; }, update: (payload: unknown) => { mocks.update(payload); return chain; } };
} } }));
const values = { name: 'Quadra', amount: 150, expense_date: '2020-02-15' };
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useExpenses(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
}
describe('Saídas pagas automaticamente', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.single.mockResolvedValue({ data: { id: 'expense' }, error: null }); });
  it('registra uma nova saída com pagamento integral na mesma gravação, inclusive para datas antigas', async () => {
    const { result } = setup();
    await act(async () => { await result.current.createExpense.mutateAsync(values); });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ amount: 150, paid_amount: 150, expense_date: '2020-02-15', paid_at: expect.any(String) }));
    expect(Number.isNaN(Date.parse(mocks.insert.mock.calls[0][0].paid_at))).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('sincroniza o valor pago ao editar o valor da saída sem substituir a data do pagamento', async () => {
    const { result } = setup();
    await act(async () => { await result.current.updateExpense.mutateAsync({ ...values, id: 'expense', amount: 220 }); });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ amount: 220, paid_amount: 220 }));
    expect(mocks.update.mock.calls[0][0]).not.toHaveProperty('paid_at');
  });
  it('não anuncia sucesso se o registro da saída falhar', async () => {
    mocks.single.mockResolvedValue({ data: null, error: new Error('Falhou') });
    const { result } = setup();
    await act(async () => { await expect(result.current.createExpense.mutateAsync(values)).rejects.toThrow('Falhou'); });
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive' }));
    expect(mocks.toast).not.toHaveBeenCalledWith(expect.objectContaining({ title: 'Saída registrada' }));
  });
});
