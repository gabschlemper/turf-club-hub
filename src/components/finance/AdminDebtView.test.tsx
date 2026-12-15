import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDebtView } from './AdminDebtView';

const state = vi.hoisted(() => ({ debts: [] as any[], mutateAsync: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'admin', clubId: 'club' } }) }));
vi.mock('@/hooks/useDebts', () => ({ useDebts: () => ({
  debts: state.debts, isLoading: false,
  updateDebt: { mutateAsync: state.mutateAsync, isPending: false },
  createDebt: {}, createBulkDebts: {}, deleteDebt: {},
}) }));
vi.mock('./DebtFormDialog', () => ({ DebtFormDialog: () => null }));
vi.mock('./BulkDebtDialog', () => ({ BulkDebtDialog: () => null }));

function setup(paid: boolean) {
  state.debts = [{ id: 'debt', description: 'Mensalidade teste', amount: 570,
    due_date: '2020-02-15', paid_at: paid ? '2026-01-01T12:00:00Z' : null,
    paid_amount: paid ? 570 : null, athletes: { name: 'Atleta teste' } }];
  render(<AdminDebtView />);
  return screen.getByRole('switch', { name: 'Pagamento de Mensalidade teste — Atleta teste' });
}

describe('Alternância direta do pagamento de entradas', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('reabre com um toque, limpando os dois campos de pagamento', async () => {
    state.mutateAsync.mockResolvedValue({});
    fireEvent.click(setup(true));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({ id: 'debt', paid_at: null, paid_amount: null }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
  it('marca como paga pelo valor integral com um toque', async () => {
    state.mutateAsync.mockResolvedValue({});
    fireEvent.click(setup(false));
    await waitFor(() => expect(state.mutateAsync).toHaveBeenCalledWith({ id: 'debt', paid_at: expect.any(String), paid_amount: 570 }));
  });
  it('bloqueia cliques repetidos enquanto salva', async () => {
    let finish!: () => void;
    state.mutateAsync.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    const toggle = setup(true);
    fireEvent.click(toggle);
    expect(toggle).toBeDisabled();
    fireEvent.click(toggle);
    expect(state.mutateAsync).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(toggle).not.toBeDisabled());
  });
  it('mantém o estado salvo se a alteração falhar e permite tentar novamente', async () => {
    state.mutateAsync.mockRejectedValue(new Error('Falha de conexão'));
    const toggle = setup(true);
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeDisabled());
    expect(toggle).toBeChecked();
  });
});
