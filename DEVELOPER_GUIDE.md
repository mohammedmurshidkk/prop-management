# Developer Guide — UAE Property Management (Admin Console MVP)

Onboarding doc for a new dev on this codebase. Read this before touching anything.

## 1. What this is

Admin-only property management console for a UAE client demo. Two real roles use the UI:

- **super_admin** — sees everything, manages Property Holders
- **admin** ("Property Holder" / owner) — sees only their own properties/units/tenants

A third role, **caretaker**, exists in the data model (assigned to properties/units, can be picked as a complaint assignee) but has **no UI of its own** — out of scope for this MVP. Tenant-facing UI is also out of scope (tenant intake is assumed to happen over WhatsApp in a future phase).

AI features (rent suggestion, doc auto-fill, dashboard insights, WhatsApp assistant) are **not implemented**. They're shown as "Coming soon" badges/cards only — see `src/components/ai-coming-soon.tsx` and `/roadmap`.

## 2. Tech stack

- Next.js (App Router, TypeScript, `src/` dir, Turbopack)
- Tailwind CSS v4 + shadcn/ui (Radix-based primitives in `src/components/ui/`)
- react-hook-form + zod (`@hookform/resolvers/zod`) for every form
- Supabase: Postgres, Auth, Storage, Row-Level Security
- `@supabase/ssr` for browser/server/middleware Supabase clients

⚠️ This repo pins a fairly new Next.js — check `node_modules/next/dist/docs/` before assuming API behavior matches what you know.

## 3. Getting started

```bash
npm install
cp .env.local.example .env.local   # fill in the 3 Supabase values below
npm run dev
```

`.env.local` needs:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Get these from Supabase Dashboard → Project Settings → API. The service role key is **server-only** — never import `src/lib/supabase/admin.ts` from a client component (it's guarded by `import "server-only"` so this fails at build time if you try).

### Database setup (new Supabase project)

Run these in the Supabase SQL Editor, in order:

1. `supabase/schema.sql` — tables, enums, RLS policies, helper functions, the `handle_new_user` trigger
2. `supabase/seed.sql` — demo data (3 properties, ~10 units, 4 auth users, tenants, agreements, complaints)

Demo logins after seeding (password is the same for all): **`Demo@1234`**

| Role | Email |
|---|---|
| Super Admin | `superadmin@demo.ae` |
| Property Owner (Admin) | `owner@demo.ae` |
| Caretaker | `caretaker1@demo.ae` / `caretaker2@demo.ae` (no UI — API/data only) |

If you ever need to re-run `seed.sql` (e.g. you edited it), wipe the old demo data first:

```sql
truncate table profiles cascade;
delete from auth.identities where user_id in (select id from auth.users where email like '%@demo.ae');
delete from auth.users where email like '%@demo.ae';
```

`truncate ... cascade` on `profiles` cascades through every table that references it (properties, units, tenants, agreements, complaints, etc.), so this fully resets demo data in one shot.

## 4. Project structure

```
src/
  app/
    (app)/                 route group behind auth — has the sidebar/topbar shell
      dashboard/, properties/, units/, caretakers/, tenants/, complaints/,
      property-holders/, roadmap/, profile/
      layout.tsx           fetches current user, renders <Sidebar>/<Topbar>
    api/                   Route Handlers — ONLY for admin-privileged auth.users work
      property-holders/, caretakers/
    login/, forgot-password/, reset-password/   public auth pages
    layout.tsx              root layout
  components/
    ui/                    shadcn primitives — don't hand-roll new ones, extend these
    app-shell/              sidebar, topbar, nav-config.ts (nav items + role gating)
    <module>/                one folder per business module (properties/, units/, ...)
      <module>-table.tsx    the page's main client component: DataTable + add/edit dialogs
      <module>-form.tsx     shared add/edit react-hook-form component
    data-table.tsx           generic table: search, column filters, pagination
    confirm-dialog.tsx        the ONE confirmation dialog (variant: destructive|warning|info)
    searchable-select.tsx     Command+Popover based combobox (replaces react-select)
    status-badge.tsx          color-coded badge, keyed by the raw enum string
    ai-coming-soon.tsx         <AIComingSoonBadge> (inline) and <AIComingSoonCard> (roadmap grid)
    media/media-uploader.tsx   Storage-backed photo/doc uploader used by Properties & Units
  lib/
    supabase/
      client.ts             browser client (use in "use client" components)
      server.ts              server client (use in Server Components / Route Handlers)
      middleware.ts           session refresh, used by src/middleware.ts
      admin.ts                 service-role client — server-only, bypasses RLS
    data/                   server-side data-fetching functions per module (getXRows(supabase))
    validations/             zod schemas per module, one file each
    auth/require-role.ts       role-gate helper for Route Handlers
    types/database.ts          hand-written Database type (see §6 — do not regenerate blindly)
    format.ts                  formatAED, formatDate, EMIRATE_LABELS, ID_DOC_LABELS, initials()
supabase/
  schema.sql                 full DB schema + RLS policies
  seed.sql                    demo data + demo auth users
```

### Module file pattern

Every business module (Properties, Units, Caretakers, Tenants, Complaints) follows the same shape:

1. `lib/validations/<module>.ts` — zod schema(s) + inferred `<Module>Values` type
2. `lib/data/<module>.ts` — `get<Module>Rows(supabase)` server-side query, returns a `<Module>Row` type (base DB row + joined/derived fields like `propertyName`)
3. `components/<module>/<module>-form.tsx` — shared create/edit form
4. `components/<module>/<module>-table.tsx` — `DataTable` + Add dialog + Edit dialog + delete/deactivate via `ConfirmDialog`
5. `app/(app)/<module>/page.tsx` — Server Component: auth check, fetch rows + any reference lists (e.g. properties for a unit's property picker), render the table component

Copy an existing module (Units is a clean, simple example) rather than inventing a new pattern.

## 5. Auth & roles

- Two client-side ways to hit Supabase: `createClient()` (browser, `lib/supabase/client.ts`) for direct CRUD from components, and `createClient()` (server, `lib/supabase/server.ts`) for Server Components.
- **Direct browser CRUD** (via RLS) is the default for most mutations — see any `*-form.tsx` (e.g. `unit-form.tsx`) calling `supabase.from("units").update(...)` straight from the client. RLS policies in `schema.sql` enforce ownership (`owns_property()`), so this is safe.
- **Route Handlers + service-role client** are only used where we need to create real `auth.users` rows (Property Holders, Caretakers — both need to log in eventually). See `src/app/api/property-holders/route.ts` and `src/app/api/caretakers/route.ts`. These call `requireRole([...])` first (`src/lib/auth/require-role.ts`) before touching `createAdminClient()`.
- New profiles default to `role: 'admin'` via the `handle_new_user()` Postgres trigger (`schema.sql`). The Caretakers POST route immediately overwrites this to `role: 'caretaker'` after invite.
- RLS ownership model: `properties.admin_id`, `tenants.admin_id` are the ownership anchor. `owns_property(admin_id)` SQL function returns true for `super_admin` or the matching `admin`. Everything else (units, agreements, complaints, caretaker assignments) is scoped by joining back to `properties`/`tenants`.

## 6. Known gotchas — read before writing Supabase calls

### 6.1 `.select()`/`.insert()`/`.update()` type inference is broken → use casts, don't fight it

`src/lib/types/database.ts` is a **hand-written** `Database` type (there's no linked Supabase project to run `supabase gen types` against). The installed `@supabase/postgrest-js` has a stricter query parser than this hand-written type satisfies, so TypeScript infers `never` for:

- `.update(payload)` / `.insert(payload)` / `.upsert(payload)` — payload param types as `never`
- `.select("*").single()` results, and anything you `.map()` over from a `.select()` result

**Established fix, used everywhere in this codebase — follow it, don't try to fix the root type:**

```ts
// mutations: cast the payload
await supabase.from("units").update(payload as never).eq("id", id);
await supabase.from("units").insert(payload as never);

// reads: cast the result to the shape you actually asked for
const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
if (!data) redirect("/login");
const me = data as Profile;

// joined reads: cast to an inline shape matching your select string
const rows = (data ?? []) as unknown as (Unit & { properties: { name: string } | null })[];
```

If a plain array assigned to a typed prop compiles without a cast, that's fine and expected (`never[]` is assignable to any `T[]`) — you only need the cast where you actually access a property on an item (`.map(x => x.id)`, `.filter(x => x.status)`, etc.).

### 6.2 zodResolver + react-hook-form: avoid `.default()` and nested `z.coerce`

Two patterns break `zodResolver`'s `Resolver<T>` type matching under the installed zod v4 + `@hookform/resolvers` v5:

- **`z.array(...).default([])`** — don't. Use a bare `z.array(...)` in the schema and set the default via the form's `defaultValues` object instead.
- **`z.coerce.number()`** anywhere inside a field-array schema (`z.array(z.object({ n: z.coerce.number() }))`), and also as a plain top-level field in some cases — breaks the resolver's generic matching between the schema's input type and output type. Fix: use `z.string().regex(/^\d+(\.\d+)?$/, "...")` instead, and convert `Number(value)` at the API/DB call boundary (right before `insert`/`update`/`fetch`), not in the schema. See `lib/validations/unit.ts` (`rent_monthly`, `deposit_amount`) and `lib/validations/caretaker.ts` (`from_year`/`to_year` inside `previous_experience`) for the pattern, and the corresponding `Number(...)` conversions in `unit-form.tsx` / `caretakers-table.tsx`.

### 6.3 `useFieldArray` generics

`useFieldArray<T>({ name: ... })` needs `name` typed as `ArrayPath<T>`, not `Path<T>` — import `ArrayPath` from `react-hook-form`. See `caretaker-fields.tsx`.

### 6.4 `ConfirmDialog.onConfirm` must return `void | Promise<void>`

Don't write `onConfirm={() => x && asyncFn()}` — `x && asyncFn()` can type as `Promise<void> | null`, which doesn't match. Use an explicit block body:

```tsx
onConfirm={() => {
  if (confirmTarget) toggleStatus(confirmTarget.row, ...);
}}
```

### 6.5 Seeding real Supabase auth users via raw SQL

If you ever add to `seed.sql`'s `auth.users` insert: you **must** explicitly set `confirmation_token`, `recovery_token`, `email_change`, `email_change_token_new`, `email_change_token_current`, `phone_change`, `phone_change_token`, `reauthentication_token` to `''` (empty string, not left NULL). GoTrue scans these as non-nullable strings on login; a NULL there surfaces as the opaque `"Database error querying schema"` error with no useful trace. You also need a matching row in `auth.identities` per user for email/password login — see the seed script for the exact shape.

## 7. UI conventions

- Every list screen: `<DataTable>` (search + column filter + pagination) with an `Add <Thing>` button in `toolbarRight`, and per-row actions via a `DropdownMenu`.
- Every destructive/status-change action goes through `<ConfirmDialog variant="destructive|warning|info">` — never a native `confirm()`.
- Every status enum renders via `<StatusBadge status={row.status} />` — colors are centrally mapped in `status-badge.tsx`; add new enum values there, don't inline colors elsewhere.
- Property/Unit selects, and any "pick one of many options" UI, use `<SearchableSelect>`, not the raw shadcn `<Select>`.
- Money renders via `formatAED()`, dates via `formatDate()` (both in `lib/format.ts`) — don't hand-format either.
- AI functionality that isn't built: use `<AIComingSoonBadge label="...">` inline next to a field label, or `<AIComingSoonCard icon={...} title="..." description="...">` in a card grid (dashboard, `/roadmap`). Never wire up a fake "AI" call — these are visual-only.

## 8. Verifying your work

```bash
npm run build   # must pass with zero TypeScript errors before calling anything done
npm run lint    # informational — some pre-existing files trip the React Compiler's
                # "no setState directly in useEffect" rule (data-table.tsx, assignment-widget.tsx,
                # agreements-panel.tsx all do a `load()` call in an effect). Known, not a blocker.
```

`npm run build` is the real gate — the project has no test suite. After any Supabase-touching change, actually click through the flow in the running app against a real (or demo-seeded) database; type-checking doesn't catch RLS/query mistakes.

## 9. Deliberately out of scope (don't build these unless asked)

- Caretaker portal UI, Tenant portal UI (WhatsApp-based intake assumed instead)
- Any real AI functionality — roadmap cards only
- Multi-step Property Holder invite-acceptance flow (doc upload + T&C + self-serve password setup)
- Geographic hierarchy beyond a flat 7-value UAE emirate enum
- `whatsapp_templates`/`whatsapp_logs`, generic `tasks`/`notes` tables
