-- ============================================================================
-- UAE Property Management — demo seed data
-- Run AFTER schema.sql, in the Supabase SQL editor.
-- Creates a super admin + admin/owner + 2 caretakers as real auth users so you
-- can log in and demo immediately. Default password for every seeded login: Demo@1234
-- ============================================================================

do $$
declare
  v_super_admin_id uuid := gen_random_uuid();
  v_admin_id uuid := gen_random_uuid();
  v_caretaker1_id uuid := gen_random_uuid();
  v_caretaker2_id uuid := gen_random_uuid();

  v_prop_marina uuid := gen_random_uuid();
  v_prop_downtown uuid := gen_random_uuid();
  v_prop_reem uuid := gen_random_uuid();

  v_unit_ids uuid[];
  v_unit uuid;
  v_tenant1 uuid := gen_random_uuid();
  v_tenant2 uuid := gen_random_uuid();
  v_tenant3 uuid := gen_random_uuid();
  v_tenant4 uuid := gen_random_uuid();

  v_agreement1 uuid := gen_random_uuid();
  v_agreement2 uuid := gen_random_uuid();
  v_agreement3 uuid := gen_random_uuid();

  v_encrypted_pw text := crypt('Demo@1234', gen_salt('bf'));
begin
  -- ---------------------------------------------------------------------
  -- Auth users (bypasses Supabase Auth API — fine for local/demo seeding)
  -- All the token/change columns are explicitly set to '' rather than left
  -- NULL — GoTrue scans them as non-nullable strings on login, and a NULL
  -- there is what causes the generic "Database error querying schema" error.
  -- ---------------------------------------------------------------------
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change,
    email_change_token_new, email_change_token_current,
    phone_change, phone_change_token, reauthentication_token
  ) values
    (v_super_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'superadmin@demo.ae', v_encrypted_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sara Al Mansoori"}', now(), now(),
      '', '', '', '', '', '', '', ''),
    (v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'owner@demo.ae', v_encrypted_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rashid Property Holdings"}', now(), now(),
      '', '', '', '', '', '', '', ''),
    (v_caretaker1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'caretaker1@demo.ae', v_encrypted_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Faisal Ahmed"}', now(), now(),
      '', '', '', '', '', '', '', ''),
    (v_caretaker2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'caretaker2@demo.ae', v_encrypted_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Nair"}', now(), now(),
      '', '', '', '', '', '', '', '');

  -- Email/password sign-in also expects an identity row per user.
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values
    (gen_random_uuid(), v_super_admin_id, v_super_admin_id::text, jsonb_build_object('sub', v_super_admin_id::text, 'email', 'superadmin@demo.ae'), 'email', now(), now(), now()),
    (gen_random_uuid(), v_admin_id, v_admin_id::text, jsonb_build_object('sub', v_admin_id::text, 'email', 'owner@demo.ae'), 'email', now(), now(), now()),
    (gen_random_uuid(), v_caretaker1_id, v_caretaker1_id::text, jsonb_build_object('sub', v_caretaker1_id::text, 'email', 'caretaker1@demo.ae'), 'email', now(), now(), now()),
    (gen_random_uuid(), v_caretaker2_id, v_caretaker2_id::text, jsonb_build_object('sub', v_caretaker2_id::text, 'email', 'caretaker2@demo.ae'), 'email', now(), now(), now());

  -- profiles rows are auto-created by the on_auth_user_created trigger with role='admin';
  -- fix up roles/phones here.
  update profiles set role = 'super_admin', phone = '+971500000001' where id = v_super_admin_id;
  update profiles set role = 'admin', phone = '+971500000002' where id = v_admin_id;
  update profiles set role = 'caretaker', phone = '+971500000003' where id = v_caretaker1_id;
  update profiles set role = 'caretaker', phone = '+971500000004' where id = v_caretaker2_id;

  -- ---------------------------------------------------------------------
  -- Properties (owned by the admin/owner account)
  -- ---------------------------------------------------------------------
  insert into properties (id, name, address, emirate, description, amenities, admin_id, created_by, status) values
    (v_prop_marina, 'Marina Heights Tower', 'Dubai Marina, Dubai', 'dubai',
      'Premium waterfront residential tower with 40 units across 12 floors.', 'Pool, Gym, Covered Parking, 24/7 Security', v_admin_id, v_super_admin_id, 'active'),
    (v_prop_downtown, 'Downtown Business Center', 'Sheikh Zayed Road, Dubai', 'dubai',
      'Grade-A commercial office space near Downtown Dubai.', 'Central AC, Conference Rooms, Valet Parking', v_admin_id, v_super_admin_id, 'active'),
    (v_prop_reem, 'Reem Island Residences', 'Al Reem Island, Abu Dhabi', 'abu_dhabi',
      'Family-friendly residential community with sea views.', 'Kids Play Area, Pool, Gym, Retail Podium', v_admin_id, v_super_admin_id, 'active');

  -- ---------------------------------------------------------------------
  -- Units
  -- ---------------------------------------------------------------------
  insert into units (property_id, name, unit_no, floor, size_sqft, rent_monthly, deposit_amount, furnishings, status) values
    (v_prop_marina, 'Unit 1201', '1201', '12', 850, 95000, 9500, array['AC','Wardrobe','Kitchen Appliances'], 'occupied'),
    (v_prop_marina, 'Unit 1202', '1202', '12', 720, 82000, 8200, array['AC','Wardrobe'], 'occupied'),
    (v_prop_marina, 'Unit 0805', '0805', '8', 1100, 120000, 12000, array['AC','Wardrobe','Kitchen Appliances','Balcony Furniture'], 'vacant'),
    (v_prop_marina, 'Unit 0501', '0501', '5', 650, 75000, 7500, array['AC'], 'vacant'),
    (v_prop_downtown, 'Office 302', '302', '3', 1500, 180000, 36000, array['AC','Reception Desk'], 'occupied'),
    (v_prop_downtown, 'Office 210', '210', '2', 900, 110000, 22000, array['AC'], 'vacant'),
    (v_prop_downtown, 'Office 401', '401', '4', 2000, 240000, 48000, array['AC','Conference Table'], 'occupied'),
    (v_prop_reem, 'Unit A-301', 'A-301', '3', 980, 88000, 8800, array['AC','Wardrobe'], 'occupied'),
    (v_prop_reem, 'Unit B-104', 'B-104', '1', 1050, 92000, 9200, array['AC','Wardrobe','Kitchen Appliances'], 'vacant'),
    (v_prop_reem, 'Unit C-707', 'C-707', '7', 700, 68000, 6800, array['AC'], 'inactive');

  -- ---------------------------------------------------------------------
  -- Caretaker assignments
  -- ---------------------------------------------------------------------
  insert into caretaker_assignments (caretaker_id, property_id, active) values
    (v_caretaker1_id, v_prop_marina, true),
    (v_caretaker2_id, v_prop_downtown, true),
    (v_caretaker2_id, v_prop_reem, true);

  insert into caretaker_details (profile_id, date_of_birth, id_doc_type, id_doc_number, previous_experience) values
    (v_caretaker1_id, '1990-04-12', 'emirates_id', '784-1990-1234567-1',
      '[{"position":"Building Supervisor","workplace":"Emaar Facilities","from_year":2018,"to_year":2023}]'),
    (v_caretaker2_id, '1988-09-03', 'emirates_id', '784-1988-7654321-2',
      '[{"position":"Facility Caretaker","workplace":"Aldar Properties","from_year":2015,"to_year":2022}]');

  -- ---------------------------------------------------------------------
  -- Tenants
  -- ---------------------------------------------------------------------
  insert into tenants (id, name, organization_name, phone, email, purpose, id_doc_type, id_doc_number, admin_id, status) values
    (v_tenant1, 'Ahmed Al Suwaidi', null, '+971501112233', 'ahmed.s@example.com', 'Residential', 'emirates_id', '784-1985-1111111-1', v_admin_id, 'active'),
    (v_tenant2, 'Meera Krishnan', null, '+971502223344', 'meera.k@example.com', 'Residential', 'passport', 'K1234567', v_admin_id, 'active'),
    (v_tenant3, 'John Carter', 'Carter Consulting FZE', '+971503334455', 'john@carterconsulting.ae', 'Commercial Office', 'trade_license', 'DED-778899', v_admin_id, 'active'),
    (v_tenant4, 'Fatima Noor', 'Noor Trading LLC', '+971504445566', 'fatima@noortrading.ae', 'Commercial Office', 'trade_license', 'DED-665544', v_admin_id, 'inactive');

  -- ---------------------------------------------------------------------
  -- Agreements (linking tenants to occupied units)
  -- ---------------------------------------------------------------------
  insert into agreements (id, tenant_id, unit_id, start_date, end_date, rent_amount, deposit, status, notes)
  select v_agreement1, v_tenant1, u.id, '2025-09-01', '2026-08-31', 95000, 9500, 'active', 'Renewed for second year'
  from units u where u.name = 'Unit 1201' and u.property_id = v_prop_marina;

  insert into agreements (id, tenant_id, unit_id, start_date, end_date, rent_amount, deposit, status, notes)
  select v_agreement2, v_tenant2, u.id, '2025-11-15', '2026-07-25', 82000, 8200, 'active', null
  from units u where u.name = 'Unit 1202' and u.property_id = v_prop_marina;

  insert into agreements (id, tenant_id, unit_id, start_date, end_date, rent_amount, deposit, status, notes)
  select v_agreement3, v_tenant3, u.id, '2025-01-10', '2026-01-09', 180000, 36000, 'active', 'Annual office lease'
  from units u where u.name = 'Office 302' and u.property_id = v_prop_downtown;

  insert into agreements (tenant_id, unit_id, start_date, end_date, rent_amount, deposit, status, notes)
  select v_tenant4, u.id, '2024-06-01', '2025-05-31', 240000, 48000, 'expired', 'Not renewed'
  from units u where u.name = 'Office 401' and u.property_id = v_prop_downtown;

  -- ---------------------------------------------------------------------
  -- Rent payments (current + prior month per active agreement)
  -- ---------------------------------------------------------------------
  insert into rent_payments (agreement_id, month, year, amount_due, amount_paid, status, paid_on, recorded_by) values
    (v_agreement1, 6, 2026, 7916, 7916, 'paid', '2026-06-03', v_admin_id),
    (v_agreement1, 7, 2026, 7916, 0, 'due', null, null),
    (v_agreement2, 6, 2026, 6833, 6833, 'paid', '2026-06-05', v_admin_id),
    (v_agreement2, 7, 2026, 6833, 3000, 'partial', '2026-07-02', v_admin_id),
    (v_agreement3, 6, 2026, 15000, 0, 'overdue', null, null),
    (v_agreement3, 7, 2026, 15000, 0, 'due', null, null);

  -- ---------------------------------------------------------------------
  -- Complaints
  -- ---------------------------------------------------------------------
  insert into complaints (tenant_id, property_id, unit_id, description, status, caretaker_id, reported_on, resolved_on) values
    (v_tenant1, v_prop_marina, (select id from units where name = 'Unit 1201' and property_id = v_prop_marina),
      'AC unit not cooling properly in the living room.', 'open', v_caretaker1_id, now() - interval '2 days', null),
    (v_tenant2, v_prop_marina, (select id from units where name = 'Unit 1202' and property_id = v_prop_marina),
      'Kitchen sink is leaking under the cabinet.', 'in_progress', v_caretaker1_id, now() - interval '5 days', null),
    (v_tenant3, v_prop_downtown, (select id from units where name = 'Office 302' and property_id = v_prop_downtown),
      'Main entrance door lock is jammed.', 'resolved', v_caretaker2_id, now() - interval '10 days', now() - interval '8 days');

end $$;
