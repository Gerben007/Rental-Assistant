-- PPI Rental Assistant — Supabase Schema
-- Run this in the Supabase SQL editor to set up all tables, indexes, and RLS policies.

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS listings (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at              timestamptz NOT NULL DEFAULT now(),
  property_name           text NOT NULL,
  address                 text NOT NULL,
  monthly_rent            numeric NOT NULL,
  deposit                 numeric NOT NULL,
  available_from          date,
  bedrooms                int,
  bathrooms               int,
  parking                 boolean NOT NULL DEFAULT false,
  furnished               boolean NOT NULL DEFAULT false,
  utilities_included      text,
  description             text,
  calendly_link           text,
  active                  boolean NOT NULL DEFAULT true,
  prescreening_rules      jsonb NOT NULL DEFAULT '{
    "min_income_multiplier": 3,
    "employment_types_allowed": ["permanent", "contract", "self_employed", "other"],
    "max_occupants": null,
    "pets_allowed": false,
    "smoking_allowed": false,
    "require_sa_id": true,
    "custom_disqualifiers": []
  }'::jsonb,
  postscreening_checklist jsonb NOT NULL DEFAULT '{
    "required_docs": ["latest_payslip", "bank_statements_3m", "id_copy"],
    "self_employed_extra_docs": ["bank_statements_6m", "tax_assessments_2yr"],
    "tpn_check_required": true,
    "reference_check_required": false,
    "landlord_interview_required": false,
    "additional_instructions": ""
  }'::jsonb
);

CREATE TABLE IF NOT EXISTS applicants (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at                timestamptz NOT NULL DEFAULT now(),
  listing_id                uuid NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  full_name                 text NOT NULL,
  id_number                 text,
  email                     text NOT NULL,
  phone                     text,
  gross_monthly_income      numeric,
  employment_type           text,
  employer_name             text,
  num_occupants             int,
  has_pets                  boolean,
  smoking                   boolean,
  desired_move_in           date,
  referral_source           text,
  status                    text NOT NULL DEFAULT 'new'
                              CHECK (status IN ('new','qualified','declined','viewing_scheduled','post_viewing','docs_received','reviewed','rejected')),
  prescreening_pass         boolean,
  prescreening_fail_reasons text[],
  calendly_event_id         text,
  viewing_datetime          timestamptz,
  postscreening_items       jsonb,
  notes                     text
);

CREATE TABLE IF NOT EXISTS conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_id    uuid NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  direction       text NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  subject         text,
  body            text,
  message_id      text,
  in_reply_to     text
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_applicants_listing_id ON applicants(listing_id);
CREATE INDEX IF NOT EXISTS idx_applicants_email ON applicants(email);
CREATE INDEX IF NOT EXISTS idx_applicants_status ON applicants(status);
CREATE INDEX IF NOT EXISTS idx_conversations_applicant_id ON conversations(applicant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON conversations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_active ON listings(active);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- listings: anon can read active listings (public form needs this)
CREATE POLICY "anon_read_active_listings" ON listings
  FOR SELECT
  TO anon
  USING (active = true);

-- listings: authenticated landlord has full access
CREATE POLICY "auth_full_listings" ON listings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- listings: service role bypasses RLS (n8n)
-- Note: service role bypasses RLS by default in Supabase

-- applicants: no anon access
-- authenticated landlord has full access
CREATE POLICY "auth_full_applicants" ON applicants
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- conversations: authenticated landlord has full access
CREATE POLICY "auth_full_conversations" ON conversations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
