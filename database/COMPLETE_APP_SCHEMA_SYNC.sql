-- ============================================================
-- COMPLETE_APP_SCHEMA_SYNC.sql (Full Read + Write Payload Sync)
-- Single idempotent SQL script covering EVERY missing table and
-- column across all 53 tables in the ERP app.
-- Safe to run multiple times in Supabase SQL Editor.
-- ============================================================

-- 1. Stock Movements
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

-- 2. Sales Invoices, Delivery Challans, Sales Returns & Receipts
ALTER TABLE public.sales_invoices
    ADD COLUMN IF NOT EXISTS sale_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS payment_term VARCHAR(64),
    ADD COLUMN IF NOT EXISTS salesman VARCHAR(255),
    ADD COLUMN IF NOT EXISTS transport_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS transport_charges NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS additional_charges NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS dc_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS gate_pass_no TEXT,
    ADD COLUMN IF NOT EXISTS quotation_id VARCHAR(128),
    ADD COLUMN IF NOT EXISTS scenario_type VARCHAR(128),
    ADD COLUMN IF NOT EXISTS selected_bank VARCHAR(255),
    ADD COLUMN IF NOT EXISTS shipping_address TEXT;

ALTER TABLE public.delivery_challans
    ADD COLUMN IF NOT EXISTS challan_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS gate_pass_no TEXT,
    ADD COLUMN IF NOT EXISTS po_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS source_warehouse VARCHAR(255);

ALTER TABLE public.sales_returns
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS gate_pass_no TEXT,
    ADD COLUMN IF NOT EXISTS bank_amount NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS cash_amount_paid NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS dispatch_warehouse VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payment_term VARCHAR(64),
    ADD COLUMN IF NOT EXISTS remarks TEXT,
    ADD COLUMN IF NOT EXISTS salesman VARCHAR(255),
    ADD COLUMN IF NOT EXISTS selected_bank VARCHAR(255),
    ADD COLUMN IF NOT EXISTS settlement_mode VARCHAR(64),
    ADD COLUMN IF NOT EXISTS transport_name VARCHAR(255);

ALTER TABLE public.sales_return_receipts
    ADD COLUMN IF NOT EXISTS settlement_mode VARCHAR(64),
    ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payment_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(64),
    ADD COLUMN IF NOT EXISTS receipt_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS remarks TEXT;

-- 3. Supplier Purchases, Purchase Returns & Receipts
ALTER TABLE public.supplier_purchases
    ADD COLUMN IF NOT EXISTS bill_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS status VARCHAR(64);

ALTER TABLE public.purchase_returns
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS return_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS amount_received NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS payment_term VARCHAR(64),
    ADD COLUMN IF NOT EXISTS remarks TEXT;

ALTER TABLE public.purchase_return_receipts
    ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payment_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(64),
    ADD COLUMN IF NOT EXISTS receipt_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS remarks TEXT,
    ADD COLUMN IF NOT EXISTS vendor_name VARCHAR(255);

-- 4. Opening Stocks & Stock Transfers
ALTER TABLE public.opening_stocks
    ADD COLUMN IF NOT EXISTS itemname VARCHAR(255),
    ADD COLUMN IF NOT EXISTS item_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS skucode VARCHAR(64),
    ADD COLUMN IF NOT EXISTS amount NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS total_amount NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS rate NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS batch_number VARCHAR(128),
    ADD COLUMN IF NOT EXISTS batchnumber VARCHAR(128),
    ADD COLUMN IF NOT EXISTS expiry_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS expirydate VARCHAR(32),
    ADD COLUMN IF NOT EXISTS opening_date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS openingdate VARCHAR(32),
    ADD COLUMN IF NOT EXISTS stock_no VARCHAR(128),
    ADD COLUMN IF NOT EXISTS stockno VARCHAR(128);

ALTER TABLE public.stock_transfers
    ADD COLUMN IF NOT EXISTS source_location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS destination_location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS remarks TEXT;

-- 5. Products, UOMs, Prints, Locations, Transportation
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS product_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS sqm_per_box NUMERIC(12, 4) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS "Brand" VARCHAR(255),
    ADD COLUMN IF NOT EXISTS parent_category VARCHAR(255),
    ADD COLUMN IF NOT EXISTS finish_type VARCHAR(255),
    ADD COLUMN IF NOT EXISTS tile_print VARCHAR(255);

ALTER TABLE public.inventory_uom
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

ALTER TABLE public.inventory_prints
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'bashir';

ALTER TABLE public.inventory_locations
    ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(64);

ALTER TABLE public.logistics_transportation
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS contact_number VARCHAR(64),
    ADD COLUMN IF NOT EXISTS email VARCHAR(128);

-- 6. Customers, Vendors, Salesmen, CRM Quotations
ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS primaryphone VARCHAR(64),
    ADD COLUMN IF NOT EXISTS customercode VARCHAR(64),
    ADD COLUMN IF NOT EXISTS area TEXT,
    ADD COLUMN IF NOT EXISTS sub_area TEXT;

ALTER TABLE public.vendors
    ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS current_balance NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS balance_nature VARCHAR(32),
    ADD COLUMN IF NOT EXISTS account_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS contact_person VARCHAR(255),
    ADD COLUMN IF NOT EXISTS mobile VARCHAR(64);

ALTER TABLE public.salesmen
    ADD COLUMN IF NOT EXISTS area TEXT,
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS "commissionRate" NUMERIC(5, 2) DEFAULT 0.00;

ALTER TABLE public.crm_quotations
    ADD COLUMN IF NOT EXISTS customer_address TEXT,
    ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(64),
    ADD COLUMN IF NOT EXISTS salesman_name VARCHAR(255);

-- 7. Accounts & Financial Vouchers
ALTER TABLE public.chart_of_accounts
    ADD COLUMN IF NOT EXISTS category VARCHAR(128),
    ADD COLUMN IF NOT EXISTS linked_bank_id BIGINT;

ALTER TABLE public.financial_vouchers
    ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS "customerName" VARCHAR(255),
    ADD COLUMN IF NOT EXISTS party_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(64);

-- 8. HR, Workflow, Notifications, Audit Logs, Tenants
ALTER TABLE public.hr_employees
    ADD COLUMN IF NOT EXISTS account_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS department VARCHAR(128),
    ADD COLUMN IF NOT EXISTS designation VARCHAR(128);

ALTER TABLE public.hr_attendance
    ADD COLUMN IF NOT EXISTS date VARCHAR(32),
    ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'bashir';

ALTER TABLE public.hr_pay_heads
    ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'bashir',
    ADD COLUMN IF NOT EXISTS type VARCHAR(64);

ALTER TABLE public.workflow_settings
    ADD COLUMN IF NOT EXISTS feature_key TEXT,
    ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS config JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.notifications
    ADD COLUMN IF NOT EXISTS target_location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS target_role VARCHAR(128);

ALTER TABLE public.audit_logs
    ADD COLUMN IF NOT EXISTS action_type VARCHAR(128),
    ADD COLUMN IF NOT EXISTS performed_by VARCHAR(255),
    ADD COLUMN IF NOT EXISTS table_name VARCHAR(128);

ALTER TABLE public.tenants
    ADD COLUMN IF NOT EXISTS business_sector VARCHAR(128),
    ADD COLUMN IF NOT EXISTS default_scenario_id VARCHAR(64),
    ADD COLUMN IF NOT EXISTS seller_ntn_cnic VARCHAR(64),
    ADD COLUMN IF NOT EXISTS seller_province VARCHAR(128);

-- 9. Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
