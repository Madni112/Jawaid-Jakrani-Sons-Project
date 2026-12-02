-- ============================================================
-- COMPLETE_APP_SCHEMA_SYNC.sql
-- Single idempotent SQL script to sync ALL missing tables,
-- columns, and schema cache across the entire ERP app.
-- Safe to run multiple times in Supabase SQL Editor.
-- ============================================================

-- 1. Missing Table: stock_movements (used by Manufacturing & Stock tracking)
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(64) DEFAULT 'bashir',
    product_name VARCHAR(255) NOT NULL,
    warehouse_name VARCHAR(255),
    movement_type VARCHAR(64) NOT NULL,
    quantity NUMERIC(18, 10) NOT NULL DEFAULT 0,
    reference_no VARCHAR(128),
    batch_number VARCHAR(128),
    mfg_date VARCHAR(32),
    exp_date VARCHAR(32),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'stock_movements' AND policyname = 'stock_movements_all'
    ) THEN
        CREATE POLICY "stock_movements_all" ON public.stock_movements
            FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
    END IF;
END $$;
GRANT ALL ON TABLE public.stock_movements TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.stock_movements_id_seq TO anon, authenticated, service_role;

-- 2. Salesmen: missing 'area' column
ALTER TABLE public.salesmen
    ADD COLUMN IF NOT EXISTS area TEXT;

-- 3. Workflow Settings (Inventory & Stock Governance toggles + per-location config)
ALTER TABLE public.workflow_settings
    ADD COLUMN IF NOT EXISTS feature_key TEXT,
    ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS config JSONB DEFAULT '{}'::jsonb;

-- 4. Customers
ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS primaryphone VARCHAR(64),
    ADD COLUMN IF NOT EXISTS area TEXT,
    ADD COLUMN IF NOT EXISTS sub_area TEXT;

-- 5. Vendors
ALTER TABLE public.vendors
    ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(15, 2) DEFAULT 0.00;

-- 6. Products & UOMs
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS product_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS sqm_per_box NUMERIC(12, 4) DEFAULT 0;

ALTER TABLE public.inventory_uom
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- 7. Opening Stocks
ALTER TABLE public.opening_stocks
    ADD COLUMN IF NOT EXISTS itemname VARCHAR(255),
    ADD COLUMN IF NOT EXISTS item_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS skucode VARCHAR(64);

-- 8. Sales Invoices & Delivery Challans & Sales Returns
ALTER TABLE public.sales_invoices
    ADD COLUMN IF NOT EXISTS sale_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS payment_term VARCHAR(64),
    ADD COLUMN IF NOT EXISTS salesman VARCHAR(255),
    ADD COLUMN IF NOT EXISTS transport_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS transport_charges NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS additional_charges NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(15, 2) DEFAULT 0.00;

ALTER TABLE public.delivery_challans
    ADD COLUMN IF NOT EXISTS challan_date VARCHAR(32);

ALTER TABLE public.sales_returns
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS gate_pass_no VARCHAR(128);

ALTER TABLE public.sales_return_receipts
    ADD COLUMN IF NOT EXISTS settlement_mode VARCHAR(64);

-- 9. Supplier Purchases & Purchase Returns
ALTER TABLE public.supplier_purchases
    ADD COLUMN IF NOT EXISTS bill_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS status VARCHAR(64);

ALTER TABLE public.purchase_returns
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS return_date VARCHAR(32);

-- 10. Financial Vouchers
ALTER TABLE public.financial_vouchers
    ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS party_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS description TEXT;

-- 11. Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
