-- ============================================================
-- 14_salesmen_add_area.sql
-- Add missing 'area' column to public.salesmen table
-- ============================================================

ALTER TABLE public.salesmen
ADD COLUMN IF NOT EXISTS area TEXT;

NOTIFY pgrst, 'reload schema';
