-- Supabase Database Schema for BillVyapar GST App
-- Run this in your Supabase SQL Editor to set up all tables & policies!

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Business Profile Table
CREATE TABLE IF NOT EXISTS business_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL UNIQUE,
    trade_name TEXT NOT NULL,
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
    upi_id TEXT DEFAULT 'shop@okicici',
    default_terms TEXT,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    gstin TEXT,
    state_code TEXT DEFAULT '27',
    state_name TEXT DEFAULT 'Maharashtra',
    phone TEXT,
    email TEXT,
    address_line1 TEXT,
    city TEXT,
    pincode TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Products / Services Master Table
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    hsn_code TEXT,
    price NUMERIC(12, 2) DEFAULT 0,
    gst_rate NUMERIC(5, 2) DEFAULT 18,
    uom TEXT DEFAULT 'Pcs',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE,
    customer JSONB NOT NULL,
    business JSONB NOT NULL,
    items JSONB NOT NULL,
    transport JSONB,
    subtotal NUMERIC(12, 2) DEFAULT 0,
    flat_discount NUMERIC(12, 2) DEFAULT 0,
    total_tax NUMERIC(12, 2) DEFAULT 0,
    total_cgst NUMERIC(12, 2) DEFAULT 0,
    total_sgst NUMERIC(12, 2) DEFAULT 0,
    total_igst NUMERIC(12, 2) DEFAULT 0,
    round_off NUMERIC(12, 2) DEFAULT 0,
    grand_total NUMERIC(12, 2) DEFAULT 0,
    status TEXT DEFAULT 'UNPAID',
    is_intra_state BOOLEAN DEFAULT TRUE,
    notes TEXT,
    terms TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Row Level Security (RLS) Enablement
ALTER TABLE business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Allow All Access for Development
CREATE POLICY "Public full access to business_profiles" ON business_profiles FOR ALL USING (true);
CREATE POLICY "Public full access to customers" ON customers FOR ALL USING (true);
CREATE POLICY "Public full access to items" ON items FOR ALL USING (true);
CREATE POLICY "Public full access to invoices" ON invoices FOR ALL USING (true);
