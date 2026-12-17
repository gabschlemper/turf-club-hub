CREATE OR REPLACE FUNCTION public.finance_report(p_start date, p_end date, p_search text DEFAULT '', p_direction text DEFAULT 'all') RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'club_admin') OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Acesso restrito a administradores' USING ERRCODE='42501'; END IF;
IF p_start IS NULL OR p_end IS NULL OR p_end < p_start OR p_direction IS NULL OR p_direction NOT IN ('all','income','expense') THEN RAISE EXCEPTION 'Filtros inválidos' USING ERRCODE='22023'; END IF;
WITH entries AS (
 SELECT d.id, 'income'::text direction, coalesce(a.name,'—') title, d.description, d.amount, d.due_date reference_date, d.paid_at, d.paid_amount FROM public.debts d LEFT JOIN public.athletes a ON a.id=d.athlete_id WHERE d.deleted_at IS NULL AND d.due_date BETWEEN p_start AND p_end AND p_direction IN ('all','income')
 UNION ALL
 SELECT e.id,'expense',e.name,coalesce(e.description,''),e.amount,e.expense_date,e.paid_at,e.paid_amount FROM public.expenses e WHERE e.deleted_at IS NULL AND e.expense_date BETWEEN p_start AND p_end AND p_direction IN ('all','expense')
), filtered AS (
 SELECT * FROM entries WHERE strpos(lower(title),lower(trim(coalesce(p_search,''))))>0 OR strpos(lower(coalesce(description,'')),lower(trim(coalesce(p_search,''))))>0
), totals AS (
 SELECT coalesce(sum(amount) FILTER (WHERE direction='income'),0) ti, coalesce(sum(amount) FILTER (WHERE direction='expense'),0) te,
 coalesce(sum(coalesce(paid_amount,amount)) FILTER (WHERE direction='income' AND paid_at IS NOT NULL),0) ri,
 coalesce(sum(amount) FILTER (WHERE direction='income' AND paid_at IS NULL),0) oi,
 coalesce(sum(coalesce(paid_amount,amount)) FILTER (WHERE direction='expense' AND paid_at IS NOT NULL),0) pe,
 coalesce(sum(amount) FILTER (WHERE direction='expense' AND paid_at IS NULL),0) pending FROM filtered
)
SELECT jsonb_build_object('entries',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'direction',direction,'title',title,'description',coalesce(description,''),'amount',amount,'referenceDate',reference_date,'paidAt',paid_at,'paidAmount',paid_amount) ORDER BY reference_date,id) FROM filtered),'[]'::jsonb),'summary',jsonb_build_object('totalIncome',ti,'totalExpense',te,'receivedIncome',ri,'openIncome',oi,'paidExpense',pe,'pendingExpense',pending,'balance',ri-pe)) INTO result FROM totals;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.finance_report(date,date,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_report(date,date,text,text) TO authenticated;
CREATE INDEX IF NOT EXISTS expenses_report_date_idx ON public.expenses(club_id,expense_date,id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS debts_report_date_idx ON public.debts(club_id,due_date,id) WHERE deleted_at IS NULL;