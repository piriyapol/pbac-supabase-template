# PBAC Template

Reusable Next.js application template for teams that want a strong starting point for:

- Authentication with secure cookies
- PBAC authorization with policy, role, and user assignment management
- Audit logging for security and admin activity
- Supabase-backed admin APIs, hardened database grants, and seed data

## What stays in the template

- Login flow and JWT verification
- Forgot-password and reset-password flow with expiring reset tokens
- Session tracking, logout revocation, and self-service session revocation
- Server-side and API-level permission checks
- Server-only Supabase service-role access for protected reads/writes
- Identity & Access UI for identities, role catalogs, policy rules, and direct entitlements
- Admin user support tools for creating users, editing IAM profile fields, changing account status, deactivating accounts, and generating temporary reset passwords
- Creatable dropdowns for common IAM metadata, with permission-gated master-data creation for organization units
- User self-service page for profile updates, password change, account health, and access visibility
- Audit log viewer
- Server-side audit export endpoint with `audit:Export` enforcement and export audit events
- Conditional data access demo showing owner and organization-unit row filtering
- Example seed data with neutral role and policy names

## What was removed

- Project-specific modules, workflows, demo data, and domain vocabulary from the original product
- Domain-specific example permissions and branded copy from the original project
- Product-specific demo data outside the template core

## Stack

- Next.js App Router
- React 19
- Tailwind CSS v4
- Supabase
- Custom PBAC engine

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from the example:

```bash
cp .env.example .env.local
```

Then fill in the values:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_secure_jwt_secret
```

3. Apply the database schema and seed:

```bash
npx supabase db push --db-url postgresql://postgres:[PASSWORD]@[DB_HOST]:5432/postgres
psql "$DATABASE_URL" -f supabase/seed.sql
```

4. Start the app:

```bash
npm run dev
```

## Seeded demo accounts

After running the seed, the template includes these sample users:

- `admin@example.com`
- `access.manager@example.com`
- `auditor@example.com`
- `member@example.com`

The seed currently uses the same demo password hash for all of them. Replace those credentials before using the template in any shared or production environment.

Demo password: `password123`

## IAM data model

The base schema uses generic identity and access-management tables:

- `users` stores IAM-style profile fields such as `username`, `display_name`, `given_name`, `family_name`, `email_verified`, `phone_number`, `status`, `mfa_enabled`, `last_login_at`, `locked_until`, `locale`, `timezone`, and `metadata`.
- `organization_units` gives you a neutral structure for departments, tenants, business units, or teams.
- `groups` and `group_memberships` are included as common IAM primitives, even though the first admin UI focuses on role and policy assignments.
- `identity_providers` and `user_identities` prepare the template for local password auth, OIDC, SAML, or OAuth account linking.
- `auth_sessions` records signed-in sessions so logout, password reset, and self-service revocation can invalidate active sessions.
- `password_reset_tokens` stores hashed, expiring reset tokens for account recovery. Local development returns the reset URL for testing; production should send it through your mail provider.
- `example_records` demonstrates conditional PBAC filtering for user-owned and organization-unit-scoped data.

## Dropdown and master-data fields

- Use dropdowns for repeated metadata instead of free-text fields when values are likely to be reused, filtered, or reported.
- Generic profile metadata such as job title can use direct custom dropdown values without creating master-data records.
- Standardized fields such as locale, timezone, status, and country calling code should be select-only so stored values stay valid.
- Scoped master data such as organization units must use a protected API route, a permission tag, seed policy coverage, and audit logging.
- The identity admin form allows new organization units only for users with `organization-units:Write` on `arn:pbac-template:organization-units:list`, and opens a confirmation form for name/code before creation.
- If a new dropdown value affects filtering, row ownership, tenant scope, or reporting integrity, model it as master data rather than a one-off text value.

## Conditional PBAC example

Open `/examples` after seeding the database to verify scoped data access:

- `admin@example.com` can see all example records through the platform admin wildcard policy.
- `access.manager@example.com` can read and update example records in the same organization unit, but cannot delete them.
- `auditor@example.com` can read same-organization example records and audit logs, but cannot change records.
- `member@example.com` can create, read, update, and delete only records where `resource:owner_id` equals `${request:user.id}`.

For scoped data features, route handlers must apply the condition as a query filter before returning rows. Do not rely on hiding rows in the UI.

Open `/account` as any seeded user to review self-service profile settings, roles, groups, organization unit, and a plain-language summary of what that user can access.

Open `/forgot-password` to test account recovery. In local development the API returns a reset URL; wire your production email provider before using it with real users.

Open `/settings/authorization` as an access manager or platform admin to use the Identity & Access console: identity lifecycle support, role catalog management, policy rules, and direct entitlement review.

## Login troubleshooting

- If login returns `Invalid credentials`, confirm the seed ran against the same Supabase project in `NEXT_PUBLIC_SUPABASE_URL`.
- If the server logs `Invalid API key`, replace `SUPABASE_SERVICE_ROLE_KEY` with the service role key from the same Supabase project as `NEXT_PUBLIC_SUPABASE_URL`.
- If audit logging fails but regular reads work, the anon key is probably correct and the service role key is probably wrong.
- If protected API routes fail with a server configuration error, confirm `SUPABASE_SERVICE_ROLE_KEY` is set. The enterprise template intentionally does not fall back to anon DB access.
- Replace the placeholder `JWT_SECRET` before relying on persistent sessions.

## When adding features

- Define the required action and resource on the page, route, or helper.
- Update [lib/auth/permissions.ts](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/lib/auth/permissions.ts).
- Update [supabase/seed.sql](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/supabase/seed.sql).
- For new creatable dropdowns, decide whether the value is generic metadata or protected master data. Protected master data needs its own route permission and audit log.
- If a policy uses `Condition`, enforce that condition in the API/database query, not only in the page component.
- Add audit logging where the action is security-relevant or admin-relevant.

## Template notes

See [TEMPLATE.md](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/TEMPLATE.md) for maintainer rules, permission update workflow, and recommended customization steps.
