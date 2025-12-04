-- supabase.sql
-- Minimal schema for applications and admins

create table if not exists applications (
  id bigserial primary key,
  first_name text,
  surname text,
  email text,
  mobile text,
  llg text,
  Institution text,
  school_name text,
  year_completion text,
  attainment text,
  accepted_institution text,
  program text,
  program_length int,
  year_study int,
  id_photo_url text,
  acceptance_letter_url text,
  certificates jsonb,
  processing_fee_proof_url text,
  bank_name text,
  account_name text,
  account_number text,
  status text default 'pending',
  created_at timestamptz default now()
);

create table if not exists admins (
  id bigserial primary key,
  user_id uuid,
  full_name text,
  email text
);

-- Indexes
create index if not exists idx_applications_created_at on applications(created_at desc);

-- NOTE: Row Level Security (RLS) is not enabled by default in this SQL. For production,
-- enable RLS and add policies that allow:
-- - public form inserts (if you choose to allow anonymous inserts) or insert via a server-side endpoint
-- - authenticated admin reads/updates

-- Example RLS policy to allow inserts from any role (ONLY if you understand the risk):
-- alter table applications enable row level security;
-- create policy "allow_public_insert" on applications for insert using (true);

-- Recommended: keep RLS enabled and allow inserts only via a server function or signed tokens.
