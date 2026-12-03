-- ============================================================
-- 15_rebuild_stock_po_uom_conversion.sql
-- Helper function + patch rebuild_stock_balance() so Completed
-- production_orders convert po.completed_quantity from po.uom
-- into the finished product's base UOM (products.uom).
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_po_uom_factor(
    p_product_name text,
    p_po_uom text
) RETURNS numeric
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_base_uom text;
    v_loose_uom text;
    v_loose_ratio numeric;
    v_multi jsonb;
    v_tier jsonb;
    v_running numeric := 1;
    v_target text := upper(btrim(COALESCE(p_po_uom, '')));
BEGIN
    IF v_target = '' THEN
        RETURN 1;
    END IF;

    SELECT upper(btrim(COALESCE(uom, ''))),
           upper(btrim(COALESCE(loose_uom, ''))),
           COALESCE(loose_conversion_ratio, 0),
           multi_loose_units
    INTO v_base_uom, v_loose_uom, v_loose_ratio, v_multi
    FROM public.products
    WHERE lower(btrim(product_name)) = lower(btrim(COALESCE(p_product_name, '')))
    LIMIT 1;

    IF v_base_uom IS NULL OR v_target = v_base_uom THEN
        RETURN 1;
    END IF;

    IF v_multi IS NOT NULL AND jsonb_typeof(v_multi) = 'array' AND jsonb_array_length(v_multi) > 0 THEN
        FOR v_tier IN SELECT * FROM jsonb_array_elements(v_multi) LOOP
            IF COALESCE((v_tier->>'ratio')::numeric, 0) > 0 THEN
                v_running := v_running * (v_tier->>'ratio')::numeric;
                IF upper(btrim(COALESCE(v_tier->>'uom', ''))) = v_target THEN
                    RETURN v_running;
                END IF;
            END IF;
        END LOOP;
    END IF;

    IF v_loose_uom = v_target AND v_loose_ratio > 0 THEN
        RETURN v_loose_ratio;
    END IF;

    RETURN 1;
END;
$$;

DO $$
DECLARE
    v_def text;
BEGIN
    SELECT pg_get_functiondef('public.rebuild_stock_balance(text)'::regprocedure) INTO v_def;
    IF v_def IS NULL THEN
        RETURN;
    END IF;

    IF position('get_po_uom_factor' in v_def) = 0 THEN
        v_def := replace(
            v_def,
            'COALESCE(po.completed_quantity, po.target_quantity, 0)::numeric',
            '(COALESCE(po.completed_quantity, po.target_quantity, 0)::numeric / NULLIF(public.get_po_uom_factor(po.finished_product_name, po.uom), 0))'
        );
        EXECUTE v_def;
    END IF;
END $$;

SELECT public.rebuild_stock_balance(NULL);
