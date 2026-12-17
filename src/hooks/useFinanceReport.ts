import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { parseLocalDate } from '@/lib/dateUtils';
import type { FinanceEntry, FinanceSummary } from '@/lib/finance/financeTypes';

export interface ReportFilters { start: string; end: string; search: string; direction: 'all' | 'income' | 'expense' }
export interface ReportData { entries: FinanceEntry[]; summary: FinanceSummary }

export function typedReportDate(text: string): string | null {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return null;
  const [d, m, y] = text.split('/');
  const iso = `${y}-${m}-${d}`;
  const date = parseLocalDate(iso);
  return Number(y) >= 1900 && Number(y) <= 2200 && date.getFullYear() === Number(y) && date.getMonth() + 1 === Number(m) && date.getDate() === Number(d) ? iso : null;
}
export function reportRange(period: string, year: number, month: number, from: string, to: string): { start: string; end: string } | null {
  if (period === 'custom') {
    const start = typedReportDate(from), end = typedReportDate(to);
    return start && end && start <= end ? { start, end } : null;
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2200 || !Number.isInteger(month) || month < 1 || month > 12) return null;
  if (period === 'year') return { start: `${year}-01-01`, end: `${year}-12-31` };
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return { start: `${prefix}-01`, end: `${prefix}-${new Date(year, month, 0).getDate()}` };
}
export function useFinanceReport(filters: ReportFilters | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['finance-report', user?.id, filters],
    enabled: !!user && !!filters,
    queryFn: async () => {
      if (!filters) throw new Error('Período inválido');
      const { data, error } = await supabase.rpc('finance_report', {
        p_start: filters.start, p_end: filters.end, p_search: filters.search.trim(), p_direction: filters.direction,
      });
      if (error) throw error;
      if (!data) throw new Error('O relatório não foi recebido');
      return data as unknown as ReportData;
    },
  });
}
