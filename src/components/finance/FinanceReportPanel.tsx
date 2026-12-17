import { useSearchParams } from 'react-router-dom';
import { CalendarIcon, Download, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { reportRange, typedReportDate, useFinanceReport, type ReportFilters } from '@/hooks/useFinanceReport';
import { csvFinanceExporter, downloadReport } from '@/lib/finance/financeReport';
import { parseLocalDate } from '@/lib/dateUtils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const fmt = (n: number) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const brDate = (iso: string) => parseLocalDate(iso).toLocaleDateString('pt-BR');
const mask = (text: string) => text.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');

export function FinanceReportPanel() {
  const [params, setParams] = useSearchParams();
  const now = new Date();
  const period = params.get('reportPeriod') ?? 'month';
  const year = Number(params.get('reportYear') ?? now.getFullYear());
  const month = Number(params.get('reportMonth') ?? now.getMonth() + 1);
  const search = params.get('reportSearch') ?? '';
  const direction = (params.get('reportType') ?? 'all') as ReportFilters['direction'];
  const from = params.get('reportFrom') ?? '';
  const to = params.get('reportTo') ?? '';
  const change = (key: string, value: string) => setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; }, { replace: true });
  const dateField = (id: string, label: string, value: string, key: string) => {
    const iso = typedReportDate(value);
    const date = iso ? parseLocalDate(iso) : undefined;
    return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><div className="flex gap-1"><Input id={id} inputMode="numeric" placeholder="DD/MM/AAAA" value={value} onChange={e => change(key, mask(e.target.value))} /><Popover><PopoverTrigger asChild><Button variant="outline" size="icon" aria-label={`Calendário: ${label}`}><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" locale={ptBR} selected={date} defaultMonth={date} onSelect={d => change(key, d ? format(d, 'dd/MM/yyyy') : '')} /></PopoverContent></Popover></div></div>;
  };
  const range = reportRange(period, year, month, from, to);
  const filters = range && ['all', 'income', 'expense'].includes(direction) ? { ...range, search, direction } : null;
  const { data, isFetching, error, refetch } = useFinanceReport(filters);
  const ready = !!filters && !!data && !isFetching && !error;
  const entries = ready ? data.entries : [];
  const periodLabel = range ? `${brDate(range.start)} a ${brDate(range.end)}` : '';
  const typeLabel = direction === 'income' ? 'Entradas' : direction === 'expense' ? 'Saídas' : 'Entradas e saídas';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Relatório financeiro</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="report-search">Buscar por nome ou descrição</Label>
            <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="report-search" placeholder="Ex.: campo" value={search} onChange={e => change('reportSearch', e.target.value)} className="pl-9" /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2"><Label>Período</Label><Select value={period} onValueChange={v => change('reportPeriod', v)}><SelectTrigger aria-label="Período do relatório"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="month">Mês</SelectItem><SelectItem value="year">Ano inteiro</SelectItem><SelectItem value="custom">Intervalo de datas</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Tipo</Label><Select value={direction} onValueChange={v => change('reportType', v)}><SelectTrigger aria-label="Tipo de lançamento"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Entradas e saídas</SelectItem><SelectItem value="income">Entradas</SelectItem><SelectItem value="expense">Saídas</SelectItem></SelectContent></Select></div>
            {period !== 'custom' && <div className="space-y-2"><Label htmlFor="report-year">Ano</Label><Input id="report-year" type="number" min={1900} max={2200} value={params.get('reportYear') ?? now.getFullYear()} onChange={e => change('reportYear', e.target.value)} /></div>}
            {period === 'month' && <div className="space-y-2"><Label>Mês</Label><Select value={String(month)} onValueChange={v => change('reportMonth', v)}><SelectTrigger aria-label="Mês do relatório"><SelectValue /></SelectTrigger><SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent></Select></div>}
            {period === 'custom' && <>{dateField('report-from', 'Data inicial', from, 'reportFrom')}{dateField('report-to', 'Data final', to, 'reportTo')}</>}
          </div>
          <p className="text-xs text-muted-foreground">Saídas usam a data da despesa; entradas usam o vencimento. A busca considera nome e descrição.</p>
          {!filters && <p role="alert" className="text-sm text-destructive">Informe um período válido. Use DD/MM/AAAA e uma data final igual ou posterior à inicial.</p>}
          {isFetching && <p role="status">Carregando relatório...</p>}
          {error && <div role="alert" className="text-sm text-destructive">Não foi possível carregar o relatório. Nenhum arquivo será gerado com dados incompletos. <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div>}
          <Button disabled={!ready || !entries.length} className="gap-2 w-full sm:w-auto" onClick={() => { if (ready && range) downloadReport(csvFinanceExporter, { year, month, clubName: 'Clube', entries, summary: data.summary, periodLabel, search, typeLabel, filenamePeriod: `${range.start}_${range.end}` }, 'relatorio_financeiro'); }}><Download className="h-4 w-4" />Exportar CSV</Button>
        </CardContent>
      </Card>
      {ready && <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Entradas (recebido)</p><p className="text-xl font-bold">{fmt(data.summary.receivedIncome)}</p><p className="text-xs text-muted-foreground">Lançado: {fmt(data.summary.totalIncome)}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Saídas (pago)</p><p className="text-xl font-bold">{fmt(data.summary.paidExpense)}</p><p className="text-xs text-muted-foreground">Lançado: {fmt(data.summary.totalExpense)}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Saldo realizado</p><p className="text-xl font-bold">{fmt(data.summary.balance)}</p><p className="text-xs text-muted-foreground">Recebido − Pago</p></CardContent></Card>
        </div>
        <Card><CardHeader><CardTitle className="text-base">Lançamentos encontrados ({entries.length})</CardTitle><p className="text-xs text-muted-foreground">{periodLabel} · {typeLabel}{search.trim() ? ` · Busca: ${search.trim()}` : ''}</p></CardHeader><CardContent className="space-y-2">
          {!entries.length && <p className="text-sm text-muted-foreground">Nenhum lançamento encontrado para esses filtros.</p>}
          {entries.map(e => <div key={`${e.direction}-${e.id}`} className="flex justify-between gap-3 border-b pb-2 text-sm"><div className="min-w-0"><p className="font-medium break-words">{e.title}</p><p className="text-muted-foreground break-words">{e.description}</p><p className="text-xs text-muted-foreground">{brDate(e.referenceDate)} · {e.direction === 'income' ? 'Entrada' : 'Saída'}</p></div><p className="shrink-0 font-medium">{fmt(e.amount)}</p></div>)}
        </CardContent></Card>
      </>}
    </div>
  );
}
