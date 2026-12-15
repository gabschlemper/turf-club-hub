CREATE OR REPLACE FUNCTION public.soft_delete(p_table_name text, p_record_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'club_admin'::public.app_role)
    OR public.is_super_admin(auth.uid())
  ) THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  CASE p_table_name
    WHEN 'athletes' THEN
      UPDATE public.athletes SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    WHEN 'events' THEN
      UPDATE public.events SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    WHEN 'rotation_duties' THEN
      UPDATE public.rotation_duties SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    WHEN 'debts' THEN
      UPDATE public.debts SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    WHEN 'attendances' THEN
      UPDATE public.attendances SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    WHEN 'coaches' THEN
      UPDATE public.coaches SET deleted_at = now() WHERE id = p_record_id AND deleted_at IS NULL;
    ELSE
      RAISE EXCEPTION 'Invalid table name' USING ERRCODE = '22023';
  END CASE;
  RETURN FOUND;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.soft_delete(text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.soft_delete(text,uuid) TO authenticated;
COMMENT ON FUNCTION public.soft_delete(text,uuid) IS 'Admin-only soft deletion using fixed statements and caller row-level permissions; never bypass club isolation.';