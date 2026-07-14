-- ============================================================================
-- UAE Property Management — Admin MVP schema
-- Run this in the Supabase SQL editor (or `supabase db push`) on a fresh project.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type user_role as enum ('super_admin', 'admin', 'caretaker');
create type party_status as enum ('pending', 'invitation_sent', 'active', 'inactive', 'rejected');
create type property_status as enum ('active', 'inactive');
create type unit_status as enum ('vacant', 'occupied', 'inactive');
create type agreement_status as enum ('draft', 'active', 'expired', 'terminated');
create type rent_status as enum ('due', 'paid', 'partial', 'overdue');
create type complaint_status as enum ('open', 'in_progress', 'resolved', 'closed');
create type id_doc_type as enum ('emirates_id', 'passport', 'trade_license');
create type emirate as enum (
  'abu_dhabi', 'dubai', 'sharjah', 'ajman', 'umm_al_quwain', 'ras_al_khaimah', 'fujairah'
);

-- ----------------------------------------------------------------------------
-- Profiles (extends auth.users) — Super Admin, Admin/Owner, Caretaker
-- ----------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  avatar_url text,
  role user_role not null default 'admin',
  status party_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'admin');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Properties
-- ----------------------------------------------------------------------------
create table properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  emirate emirate not null,
  description text,
  amenities text,
  admin_id uuid not null references profiles (id) on delete cascade,
  created_by uuid references profiles (id),
  status property_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table property_docs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  label text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Units
-- ----------------------------------------------------------------------------
create table units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  name text not null,
  unit_no text,
  floor text,
  size_sqft numeric,
  rent_monthly numeric not null default 0,
  deposit_amount numeric not null default 0,
  furnishings text[] not null default '{}',
  status unit_status not null default 'vacant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table unit_photos (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units (id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table unit_docs (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units (id) on delete cascade,
  label text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Caretaker assignments
-- ----------------------------------------------------------------------------
create table caretaker_assignments (
  id uuid primary key default gen_random_uuid(),
  caretaker_id uuid not null references profiles (id) on delete cascade,
  property_id uuid references properties (id) on delete cascade,
  unit_id uuid references units (id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint caretaker_assignment_target check (
    (property_id is not null) or (unit_id is not null)
  )
);

-- caretaker profile extras (kept on profiles is enough for MVP; doc/experience live here)
create table caretaker_details (
  profile_id uuid primary key references profiles (id) on delete cascade,
  date_of_birth date,
  id_doc_type id_doc_type,
  id_doc_number text,
  previous_experience jsonb not null default '[]' -- [{position, workplace, from_year, to_year}]
);

-- ----------------------------------------------------------------------------
-- Tenants & Agreements
-- ----------------------------------------------------------------------------
create table tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization_name text,
  phone text not null,
  email text,
  purpose text,
  id_doc_type id_doc_type,
  id_doc_number text,
  admin_id uuid not null references profiles (id) on delete cascade,
  status party_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table agreements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  unit_id uuid not null references units (id) on delete restrict,
  start_date date not null,
  end_date date not null,
  rent_amount numeric not null,
  deposit numeric not null default 0,
  status agreement_status not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Rent payments
-- ----------------------------------------------------------------------------
create table rent_payments (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references agreements (id) on delete cascade,
  month smallint not null check (month between 1 and 12),
  year smallint not null,
  amount_due numeric not null,
  amount_paid numeric not null default 0,
  status rent_status not null default 'due',
  paid_on date,
  recorded_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  unique (agreement_id, month, year)
);

-- ----------------------------------------------------------------------------
-- Complaints
-- ----------------------------------------------------------------------------
create table complaints (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants (id) on delete set null,
  property_id uuid not null references properties (id) on delete cascade,
  unit_id uuid references units (id) on delete set null,
  description text not null,
  status complaint_status not null default 'open',
  caretaker_id uuid references profiles (id),
  reported_on timestamptz not null default now(),
  resolved_on timestamptz,
  notes text
);

-- ----------------------------------------------------------------------------
-- Helper functions for RLS
-- ----------------------------------------------------------------------------
create function public.current_role()
returns user_role
language sql stable security definer set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

create function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select role from profiles where id = auth.uid()) = 'super_admin', false);
$$;

create function public.owns_property(p_admin_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_super_admin() or p_admin_id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table profiles enable row level security;
alter table properties enable row level security;
alter table property_photos enable row level security;
alter table property_docs enable row level security;
alter table units enable row level security;
alter table unit_photos enable row level security;
alter table unit_docs enable row level security;
alter table caretaker_assignments enable row level security;
alter table caretaker_details enable row level security;
alter table tenants enable row level security;
alter table agreements enable row level security;
alter table rent_payments enable row level security;
alter table complaints enable row level security;

-- profiles: everyone authenticated can read profiles (needed for name lookups in lists),
-- super admins manage all, admins/caretakers manage only their own row.
create policy "profiles_select_all_authenticated" on profiles
  for select using (auth.uid() is not null);
create policy "profiles_update_self_or_super_admin" on profiles
  for update using (id = auth.uid() or public.is_super_admin());
create policy "profiles_insert_super_admin" on profiles
  for insert with check (public.is_super_admin());

-- properties: owner (admin_id) or super admin
create policy "properties_select" on properties
  for select using (public.owns_property(admin_id));
create policy "properties_modify" on properties
  for all using (public.owns_property(admin_id)) with check (public.owns_property(admin_id));

create policy "property_photos_all" on property_photos
  for all using (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)));
create policy "property_docs_all" on property_docs
  for all using (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)));

-- units: inherit access via parent property
create policy "units_select" on units
  for select using (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)));
create policy "units_modify" on units
  for all using (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)))
  with check (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)));

create policy "unit_photos_all" on unit_photos
  for all using (exists (
    select 1 from units u join properties p on p.id = u.property_id
    where u.id = unit_id and public.owns_property(p.admin_id)
  ));
create policy "unit_docs_all" on unit_docs
  for all using (exists (
    select 1 from units u join properties p on p.id = u.property_id
    where u.id = unit_id and public.owns_property(p.admin_id)
  ));

-- caretaker assignments: visible/manageable by super admin, or the admin who owns the related property/unit
create policy "caretaker_assignments_all" on caretaker_assignments
  for all using (
    public.is_super_admin()
    or exists (select 1 from properties p where p.id = property_id and p.admin_id = auth.uid())
    or exists (select 1 from units u join properties p on p.id = u.property_id where u.id = unit_id and p.admin_id = auth.uid())
  );

create policy "caretaker_details_all" on caretaker_details
  for all using (public.is_super_admin() or profile_id = auth.uid());

-- tenants: owned by admin_id, or super admin
create policy "tenants_select" on tenants
  for select using (public.owns_property(admin_id));
create policy "tenants_modify" on tenants
  for all using (public.owns_property(admin_id)) with check (public.owns_property(admin_id));

-- agreements: via tenant ownership
create policy "agreements_all" on agreements
  for all using (exists (select 1 from tenants t where t.id = tenant_id and public.owns_property(t.admin_id)))
  with check (exists (select 1 from tenants t where t.id = tenant_id and public.owns_property(t.admin_id)));

-- rent payments: via agreement -> tenant ownership
create policy "rent_payments_all" on rent_payments
  for all using (exists (
    select 1 from agreements a join tenants t on t.id = a.tenant_id
    where a.id = agreement_id and public.owns_property(t.admin_id)
  ));

-- complaints: via property ownership
create policy "complaints_all" on complaints
  for all using (exists (select 1 from properties p where p.id = property_id and public.owns_property(p.admin_id)));

-- ----------------------------------------------------------------------------
-- Storage buckets (photos/docs)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('property-media', 'property-media', false)
  on conflict (id) do nothing;

create policy "property_media_authenticated_read" on storage.objects
  for select using (bucket_id = 'property-media' and auth.uid() is not null);
create policy "property_media_authenticated_write" on storage.objects
  for insert with check (bucket_id = 'property-media' and auth.uid() is not null);
create policy "property_media_authenticated_delete" on storage.objects
  for delete using (bucket_id = 'property-media' and auth.uid() is not null);

-- ----------------------------------------------------------------------------
-- Convenience view: unit occupancy summary per property (used on Properties list)
-- ----------------------------------------------------------------------------
create view property_unit_summary as
select
  property_id,
  count(*) as total_units,
  count(*) filter (where status = 'occupied') as occupied_units,
  count(*) filter (where status = 'vacant') as vacant_units
from units
group by property_id;
