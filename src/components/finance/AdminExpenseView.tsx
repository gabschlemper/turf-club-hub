import { useState, useMemo } from 'react';
import { Plus, Search, Wallet, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ExpenseCard } from './ExpenseCard';
import { ExpenseFormDialog } from './ExpenseFormDialog';
import { useExpenses, type Expense } from '@/hooks/useExpenses';

export function AdminExpenseView() {
  const { expenses, isLoading, createExpense, updateExpense, deleteExpense } = useExpenses();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return expenses.filter((e) =>
      e.name.toLowerCase().includes(q) || (e.description ?? '').toLowerCase().includes(q)
    );
  }, [expenses, search]);

  const stats = useMemo(() => ({
    totalPaid: expenses.reduce((sum, e) => sum + Number(e.paid_amount ?? e.amount), 0),
    paidCount: expenses.length,
  }), [expenses]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4"><Skeleton className="h-24" /></div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><TrendingDown className="w-4 h-4" />Total Pago</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">R$ {stats.totalPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <p className="text-xs text-muted-foreground mt-1">{stats.paidCount} {stats.paidCount === 1 ? 'pagamento' : 'pagamentos'}</p>
          </CardContent>
        </Card>

      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="gap-2"><Plus className="w-4 h-4" />Nova Saída</Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome ou descrição..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card><CardContent className="py-8 text-center">
            <Wallet className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">{search ? 'Nenhuma saída encontrada' : 'Nenhuma saída registrada'}</p>
          </CardContent></Card>
        ) : (
          filtered.map((e) => (
            <ExpenseCard key={e.id} expense={e}
              onEdit={(x) => { setEditing(x); setFormOpen(true); }}
              onDelete={(id) => setDeleteId(id)} />
          ))
        )}
      </div>

      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditing(null); }}
        expense={editing}
        onSubmit={async (values) => {
          if (editing) await updateExpense.mutateAsync({ id: editing.id, ...values });
          else await createExpense.mutateAsync(values);
          setFormOpen(false); setEditing(null);
        }}
        isLoading={createExpense.isPending || updateExpense.isPending}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir saída</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { if (deleteId) { await deleteExpense.mutateAsync(deleteId); setDeleteId(null); } }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


    </div>
  );
}
