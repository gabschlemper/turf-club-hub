import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DatePickerInput } from '@/components/ui/date-picker-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAthletes } from '@/hooks/useAthletes';
import type { DebtWithAthlete, Debt } from '@/hooks/useDebts';

const debtFormSchema = z.object({
  athlete_id: z.string().min(1, 'Selecione um atleta'),
  description: z.string().min(1, 'Descrição é obrigatória').max(200, 'Máximo 200 caracteres'),
  amount: z.string().refine((val) => {
    const num = parseFloat(val.replace(',', '.'));
    return !isNaN(num) && num > 0;
  }, 'Valor deve ser maior que zero'),
  due_date: z.date({ required_error: 'Data de vencimento é obrigatória' }),
  payment_status: z.enum(['paid', 'open']),
});

type DebtFormData = z.infer<typeof debtFormSchema>;

interface DebtFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt?: DebtWithAthlete | Debt | null;
  onSubmit: (data: { athlete_id: string; description: string; amount: number; due_date: string; payment_status: 'paid' | 'open' }) => void;
  isLoading?: boolean;
}

export function DebtFormDialog({
  open,
  onOpenChange,
  debt,
  onSubmit,
  isLoading,
}: DebtFormDialogProps) {
  const { athletes } = useAthletes();
  const isEditing = !!debt;

  const form = useForm<DebtFormData>({
    resolver: zodResolver(debtFormSchema),
    defaultValues: {
      athlete_id: '',
      description: '',
      amount: '',
      due_date: undefined,
      payment_status: 'open',
    },
  });

  useEffect(() => {
    if (debt) {
      form.reset({
        athlete_id: debt.athlete_id,
        description: debt.description,
        amount: String(debt.amount).replace('.', ','),
        due_date: new Date(debt.due_date + 'T12:00:00'),
        payment_status: debt.paid_at ? 'paid' : 'open',
      });
    } else {
      form.reset({
        athlete_id: '',
        description: '',
        amount: '',
        due_date: undefined,
        payment_status: 'open',
      });
    }
  }, [debt, form]);

  const handleSubmit = (data: DebtFormData) => {
    onSubmit({
      athlete_id: data.athlete_id,
      description: data.description.trim(),
      amount: parseFloat(data.amount.replace(',', '.')),
      due_date: format(data.due_date, 'yyyy-MM-dd'),
      payment_status: data.payment_status,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Editar Dívida' : 'Nova Dívida'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="athlete_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Atleta</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value}
                    disabled={isEditing}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um atleta" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {athletes.map((athlete) => (
                        <SelectItem key={athlete.id} value={athlete.id}>
                          {athlete.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Ex: Mensalidade Janeiro/2026" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Valor (R$)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="0,00" 
                      {...field}
                      onChange={(e) => {
                        // Allow only numbers and comma
                        const value = e.target.value.replace(/[^0-9,]/g, '');
                        field.onChange(value);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="due_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Data de Vencimento</FormLabel>
                  <FormControl>
                    <DatePickerInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="DD/MM/AAAA"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isEditing && (
              <FormField control={form.control} name="payment_status" render={({ field }) => (
                <FormItem>
                  <FormLabel>Situação do pagamento</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="paid">Pago</SelectItem>
                      <SelectItem value="open">Não paga (em aberto / vencida)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Ao selecionar Não paga, o pagamento será desfeito. Se a data de vencimento já passou, a dívida aparecerá como Vencida; caso contrário, Em aberto.</p>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading} className="flex-1">
                {isLoading ? 'Salvando...' : isEditing ? 'Salvar' : 'Criar'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
