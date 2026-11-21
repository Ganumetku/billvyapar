-- ==============================================================================
-- BillVyapar GST Billing - Grant Super Admin RLS Access to Owner
-- Target Project: czpkmvmqbreggumckrnm
-- Run this in your Supabase SQL Editor: https://app.supabase.com/project/czpkmvmqbreggumckrnm/sql
-- ==============================================================================

-- 1. Grant Admin Access to Business Profiles
-- Allows Admin (ganeshmetku7832@gmail.com) to view all registered businesses
DROP POLICY IF EXISTS "Users can only access their own business profile" ON public.business_profiles;
DROP POLICY IF EXISTS "Users can access own profile or admin can access all" ON public.business_profiles;
DROP POLICY IF EXISTS "Admins can view all business profiles" ON public.business_profiles;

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

-- 2. Grant Admin Access to Subscriptions
-- Allows Admin to view all trial countdowns, pro plans, and pending UPI UTR claims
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

-- 3. Grant Admin Access to Contact Tickets
-- Allows Admin to view and reply to customer support tickets on WhatsApp/Email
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

-- 4. Grant Admin Access to Invoices (Aggregate Metrics)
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
