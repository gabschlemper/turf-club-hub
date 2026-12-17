import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { reportRange, typedReportDate, useFinanceReport } from './useFinanceReport';
import { csvFinanceExporter } from '@/lib/finance/financeReport';
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'admin-report' } }) }));
const summary = { totalIncome: 0, receivedIncome: 0, openIncome: 0, totalExpense: 150, paidExpense: 150, pendingExpense: 0, balance: -150 };
const entry = { id: '1', direction: 'expense' as const, title: 'Campo', description: 'Aluguel', amount: 150, referenceDate: '2026-02-28', paidAt: '2026-02-28T12:00:00Z', paidAmount: 150 };
const wrapper = ({ children }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
beforeEach(() => mocks.rpc.mockReset());
describe('Relatório por busca e período', () => {
  it('inclui o ano inteiro de janeiro a dezembro', () => expect(reportRange('year', 2026, 2, '', '')).toEqual({ start: '2026-01-01', end: '2026-12-31' }));
  it('calcula o último dia do mês inclusive em ano bissexto', () => expect(reportRange('month', 2024, 2, '', '')).toEqual({ start: '2024-02-01', end: '2024-02-29' }));
  it('aceita os limites iguais do intervalo', () => expect(reportRange('custom', 2026, 1, '28/02/2026', '28/02/2026')).toEqual({ start: '2026-02-28', end: '2026-02-28' }));
  it('rejeita datas impossíveis e intervalo invertido', () => {
    expect(typedReportDate('31/02/2026')).toBeNull();
    expect(reportRange('custom', 2026, 1, '02/01/2026', '01/01/2026')).toBeNull();
  });
  it('envia busca literal, período e somente saídas ao cálculo do relatório', async () => {
    mocks.rpc.mockResolvedValue({ data: { entries: [entry], summary }, error: null });
    const { result } = renderHook(() => useFinanceReport({ start: '2026-01-01', end: '2026-12-31', search: ' campo ', direction: 'expense' }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('finance_report', { p_start: '2026-01-01', p_end: '2026-12-31', p_search: 'campo', p_direction: 'expense' });
    expect(result.current.data.summary.paidExpense).toBe(150);
  });
  it('não oferece dados como sucesso quando a consulta falha', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('Consulta falhou') });
    const { result } = renderHook(() => useFinanceReport({ start: '2026-01-01', end: '2026-12-31', search: '', direction: 'all' }), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
  it('exporta os filtros, total e apenas os lançamentos fornecidos', async () => {
    const blob = csvFinanceExporter.build({ year: 2026, month: 2, clubName: 'Clube', entries: [entry], summary, periodLabel: '01/01/2026 a 31/12/2026', search: 'campo', typeLabel: 'Saídas' });
    const text = await new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.readAsText(blob); });
    expect(text).toContain('Período;01/01/2026 a 31/12/2026');
    expect(text).toContain('Busca;campo');
    expect(text).toContain('Tipo;Saídas');
    expect(text).toContain('Total Saídas (pago);150,00');
    expect(text).toContain('Saída;Campo;Aluguel;150,00');
    expect(text).not.toContain('Entrada;');
  });
});
