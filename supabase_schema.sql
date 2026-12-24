-- ==============================================================================
-- BillVyapar GST Billing - Production PostgreSQL Schema & Row Level Security (RLS)
-- Run this complete script in your Supabase SQL Editor:
-- https://app.supabase.com/project/_/sql
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing legacy tables if they have conflicting column types (TEXT vs UUID)
-- Clean slate to ensure strict UUID references to auth.users(id)
DROP TABLE IF EXISTS public.contact_tickets CASCADE;
DROP TABLE IF EXISTS public.invoices CASCADE;
DROP TABLE IF EXISTS public.items CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;
DROP TABLE IF EXISTS public.subscriptions CASCADE;
DROP TABLE IF EXISTS public.business_profiles CASCADE;

-- 3. Business Profile Table (Multi-Tenant, bound to auth.users)
CREATE TABLE public.business_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    trade_name TEXT NOT NULL DEFAULT 'My Business',
    legal_name TEXT,
    gstin TEXT,
    state_code TEXT DEFAULT '27',
    state_name TEXT DEFAULT 'Maharashtra',
    phone TEXT,
    email TEXT,
    address_line1 TEXT,
    city TEXT,
    pincode TEXT,
    bank_name TEXT,
    account_number TEXT,
    ifsc_code TEXT,
    branch_name TEXT,
    account_name TEXT,
    upi_id TEXT DEFAULT 'shop@okicici',
    default_terms TEXT,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT business_profiles_user_id_key UNIQUE (user_id)
);

-- 4. Customers / Parties Master Table
CREATE TABLE public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    gstin TEXT,
    state_code TEXT DEFAULT '27',
    state_name TEXT DEFAULT 'Maharashtra',
    phone TEXT,
    email TEXT,
    address_line1 TEXT,
    city TEXT,
    pincode TEXT,
    shipping_address_line1 TEXT,
    shipping_city TEXT,
    shipping_state_code TEXT DEFAULT '27',
    shipping_pincode TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Products / Services & Inventory Master Table
CREATE TABLE public.items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hsn_code TEXT,
    price NUMERIC(12, 2) DEFAULT 0,
    purchase_price NUMERIC(12, 2) DEFAULT 0,
    gst_rate NUMERIC(5, 2) DEFAULT 18,
    uom TEXT DEFAULT 'Pcs',
    item_type TEXT DEFAULT 'PRODUCT', -- 'PRODUCT' | 'SERVICE'
    current_stock NUMERIC(12, 2) DEFAULT 0,
    opening_stock NUMERIC(12, 2) DEFAULT 0,
    low_stock_threshold NUMERIC(12, 2) DEFAULT 5,
    stock_history JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Invoices & Notes Table
CREATE TABLE public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE,
    invoice_type TEXT DEFAULT 'TAX_INVOICE', -- 'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'EXPORT_INVOICE' | 'PROFORMA_INVOICE' | 'CREDIT_NOTE' | 'DEBIT_NOTE'
    currency TEXT DEFAULT 'INR',
    customer JSONB NOT NULL DEFAULT '{}'::jsonb,
    business JSONB NOT NULL DEFAULT '{}'::jsonb,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    transport JSONB DEFAULT '{}'::jsonb,
    export_details JSONB,
    original_invoice_reference JSONB,
    proforma_details JSONB,
    subtotal NUMERIC(12, 2) DEFAULT 0,
    flat_discount NUMERIC(12, 2) DEFAULT 0,
    total_tax NUMERIC(12, 2) DEFAULT 0,
    total_cgst NUMERIC(12, 2) DEFAULT 0,
    total_sgst NUMERIC(12, 2) DEFAULT 0,
    total_igst NUMERIC(12, 2) DEFAULT 0,
    round_off NUMERIC(6, 2) DEFAULT 0,
    grand_total NUMERIC(12, 2) DEFAULT 0,
    paid_amount NUMERIC(12, 2) DEFAULT 0,
    balance_due NUMERIC(12, 2) DEFAULT 0,
    status TEXT DEFAULT 'UNPAID', -- 'UNPAID' | 'PAID' | 'PARTIALLY PAID' | 'OVERDUE'
    is_intra_state BOOLEAN DEFAULT true,
    notes TEXT,
    terms TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Compound Index for fast user invoice queries & invoice number uniqueness per user
CREATE UNIQUE INDEX idx_invoices_user_number ON public.invoices(user_id, invoice_number);

-- 7. Subscriptions Master Table
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan TEXT DEFAULT 'FREE_TRIAL', -- 'FREE_TRIAL' | 'PRO_UNLIMITED'
    status TEXT DEFAULT 'ACTIVE',
    is_pro BOOLEAN DEFAULT false,
    trial_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    trial_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '365 days',
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    utr_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT subscriptions_user_id_key UNIQUE (user_id)
);

-- 8. Contact & Support Tickets Table
CREATE TABLE public.contact_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ticket_id TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    category TEXT DEFAULT 'General Support',
    subject TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Strict Isolation: Explicit cast (auth.uid()::uuid = user_id) protects against type mismatches
-- ==============================================================================

ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_tickets ENABLE ROW LEVEL SECURITY;

-- 1. Business Profiles RLS
DROP POLICY IF EXISTS "Users can only access their own business profile" ON public.business_profiles;
DROP POLICY IF EXISTS "Users can access own profile or admin can access all" ON public.business_profiles;
CREATE POLICY "Users can access own profile or admin can access all"
    ON public.business_profiles FOR ALL
    TO authenticated
    USING (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    )
    WITH CHECK (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    );

-- 2. Customers RLS
DROP POLICY IF EXISTS "Users can only access their own customers" ON public.customers;
CREATE POLICY "Users can only access their own customers"
    ON public.customers FOR ALL
    TO authenticated
    USING (auth.uid()::uuid = user_id)
    WITH CHECK (auth.uid()::uuid = user_id);

-- 3. Items / Products RLS
DROP POLICY IF EXISTS "Users can only access their own items" ON public.items;
CREATE POLICY "Users can only access their own items"
    ON public.items FOR ALL
    TO authenticated
    USING (auth.uid()::uuid = user_id)
    WITH CHECK (auth.uid()::uuid = user_id);

-- 4. Invoices RLS
DROP POLICY IF EXISTS "Users can only access their own invoices" ON public.invoices;
DROP POLICY IF EXISTS "Users can access own invoices or admin can access all" ON public.invoices;
CREATE POLICY "Users can access own invoices or admin can access all"
    ON public.invoices FOR ALL
    TO authenticated
    USING (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    )
    WITH CHECK (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    );

-- 5. Subscriptions RLS
DROP POLICY IF EXISTS "Users can only access their own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can view all subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can access own subscription or admin can access all" ON public.subscriptions;
CREATE POLICY "Users can access own subscription or admin can access all"
    ON public.subscriptions FOR ALL
    TO authenticated
    USING (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    )
    WITH CHECK (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    );

-- 6. Contact Tickets RLS
DROP POLICY IF EXISTS "Anyone can insert support tickets" ON public.contact_tickets;
CREATE POLICY "Anyone can insert support tickets"
    ON public.contact_tickets FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own support tickets" ON public.contact_tickets;
DROP POLICY IF EXISTS "Admins can view all tickets" ON public.contact_tickets;
DROP POLICY IF EXISTS "Users can view own tickets or admin can view all" ON public.contact_tickets;
CREATE POLICY "Users can view own tickets or admin can view all"
    ON public.contact_tickets FOR ALL
    TO authenticated
    USING (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    )
    WITH CHECK (
        (auth.uid()::uuid = user_id)
        OR (LOWER(auth.jwt()->>'email') IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com'))
        OR (COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
        OR (COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin')
    );

-- ==============================================================================
-- AUTOMATED USER ONBOARDING TRIGGER
-- Automatically creates a default business profile and 15-day trial on new signup!
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    -- Initialize default business profile
    INSERT INTO public.business_profiles (user_id, trade_name, email, phone, created_at)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'business_name', 'My Business'),
        new.email,
        COALESCE(new.raw_user_meta_data->>'phone', ''),
        NOW()
    )
    ON CONFLICT (user_id) DO NOTHING;

    -- Initialize 15-day free trial
    INSERT INTO public.subscriptions (user_id, plan, status, is_pro, trial_start_date, trial_end_date)
    VALUES (
        new.id,
        'FREE_TRIAL',
        'ACTIVE',
        false,
        NOW(),
        NOW() + INTERVAL '15 days'
    )
    ON CONFLICT (user_id) DO NOTHING;

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==============================================================================
-- 7. Admin Role Enforcement & Helper Function
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        COALESCE(current_setting('request.jwt.claims', true)::jsonb->'app_metadata'->>'role', '') = 'admin'
        OR COALESCE(current_setting('request.jwt.claims', true)::jsonb->'user_metadata'->>'role', '') = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policy allowing admins to inspect subscriptions
DROP POLICY IF EXISTS "Admins can view all subscriptions" ON public.subscriptions;
CREATE POLICY "Admins can view all subscriptions"
    ON public.subscriptions FOR SELECT
    USING ((auth.uid()::uuid = user_id) OR public.is_admin());

-- ==============================================================================
-- 8. Owner Admin Permanent User Delete RPC (Cascades + Removes auth.users)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_email TEXT := LOWER(COALESCE(auth.jwt()->>'email', ''));
    target_email TEXT;
    is_caller_admin BOOLEAN := (
        caller_email IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com')
        OR COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin'
        OR COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin'
    );
BEGIN
    IF NOT is_caller_admin THEN
        RAISE EXCEPTION 'Unauthorized: only owner admins can delete accounts';
    END IF;

    IF target_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot delete your own active admin account';
    END IF;

    SELECT LOWER(COALESCE(email, '')) INTO target_email FROM auth.users WHERE id = target_user_id;
    IF target_email IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com') THEN
        RAISE EXCEPTION 'Protected owner account cannot be deleted';
    END IF;

    DELETE FROM public.invoices WHERE user_id = target_user_id;
    DELETE FROM public.customers WHERE user_id = target_user_id;
    DELETE FROM public.items WHERE user_id = target_user_id;
    DELETE FROM public.subscriptions WHERE user_id = target_user_id;
    DELETE FROM public.business_profiles WHERE user_id = target_user_id;
    DELETE FROM public.contact_tickets WHERE user_id = target_user_id;
    DELETE FROM auth.users WHERE id = target_user_id;

    RETURN jsonb_build_object('deleted', true, 'user_id', target_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;
