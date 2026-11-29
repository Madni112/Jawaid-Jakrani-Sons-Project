-- ============================================================
-- 13_rebuild_stock_per_material_warehouse.sql
-- Patch rebuild_stock_balance() so Completed production_orders
-- deduct each raw material from m->>'source_warehouse' when set
-- (falling back to po.source_warehouse).
-- ============================================================

DO $$
DECLARE
    v_def text;
BEGIN
    SELECT pg_get_functiondef('public.rebuild_stock_balance(text)'::regprocedure) INTO v_def;
    IF v_def IS NULL THEN
        RETURN;
    END IF;

    IF position('po.source_warehouse' in v_def) > 0 AND position('m->>''source_warehouse''' in v_def) = 0 THEN
        v_def := replace(
            v_def,
            'btrim(po.source_warehouse)',
            'btrim(COALESCE(NULLIF(btrim(m->>''source_warehouse''), ''''), po.source_warehouse))'
        );
        EXECUTE v_def;
    END IF;
END $$;

SELECT public.rebuild_stock_balance(NULL);
