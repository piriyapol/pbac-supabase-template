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
- Enterprise-style admin user management with support actions such as password reset, account status control, entitlement review, role assignment, and direct policy assignment
- Permission-aware navigation and function areas that hide unavailable features and show reusable no-authorization guidance when a page contains mixed allowed and denied functions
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

## PBAC principles

- Policy statements support `Effect`, `Action`, `Resource`, and optional `Condition`.
- `Effect` can be `Allow` or `Deny`. Explicit `Deny` always overrides matching `Allow`.
- `Action` and `Resource` can be a single string or an array.
- Action and resource matching support exact values and wildcard prefixes such as `users:*` and `arn:pbac-template:auth:*`.
- The template treats PBAC as both an API rule and a UX rule: permission checks decide route access, navigation visibility, function visibility, and data scope.
- Template features should model permissions at both feature level and function level.

## Supported PBAC checks

- Feature or function access by `action + resource`
- Wildcard access such as `*` or `module:*`
- Explicit deny precedence over allow
- Conditional allow with request context values
- Row-level scope filters for `owner_id`, `created_by`, and `organization_unit_id`
- Access summaries that translate policy statements into plain-language scope such as `all`, `own`, `same_org_unit`, `created_by_me`, or `custom`

## Supported condition context

- The current engine supports `StringEquals`.
- Supported resource-side condition keys:
  - `resource:owner_id`
  - `resource:created_by`
  - `resource:organization_unit_id`
- Supported request-side context keys:
  - `request:user.id`
  - `request:user.email`
  - `request:user.organization_unit_id`
  - `request:user.group_ids`
- Variable references such as `${request:user.id}` are resolved at evaluation time.
- If a conditional permission is checked before full resource context exists, that check is only preliminary. The final route/query must still enforce the matching row filter before returning data.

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
Rows outside the signed-in user's allowed scope must not be returned by the API and must not appear in tables, counts, exports, or page-level summaries.
The example feature should show the scope behavior clearly in both the UI and the example policy JSON so admins can understand how conditions affect real data.
Current built-in scope patterns are:

- Own records via `resource:owner_id = ${request:user.id}`
- Created-by-me records via `resource:created_by = ${request:user.id}`
- Same-organization-unit records via `resource:organization_unit_id = ${request:user.organization_unit_id}`
- Custom condition summaries when a policy uses a supported condition pattern outside the standard templates

Open `/account` as any seeded user to review self-service profile settings, roles, groups, organization unit, and a plain-language summary of what that user can access.

Open `/forgot-password` to test account recovery. In local development the API returns a reset URL; wire your production email provider before using it with real users.

Open `/settings/authorization` as an access manager or platform admin to use the Identity & Access console: identity lifecycle support, role catalog management, policy rules, and direct entitlement review.

## Enterprise UX principles

- If a user has no permission for a feature, the navigation entry for that feature must not render.
- If a user can open a page but lacks a specific function on that page, the denied function area should show the reusable no-authorization component with the required action and resource.
- Admin pages should use enterprise naming and structure. Labels should prefer terms like `Identity Directory`, `Role Catalog`, `Policy Rules`, `Direct Entitlements`, and `Organization Units` over vague or consumer-style wording.
- User-facing self-service pages should make access understandable: what access the user has, what data scope applies, and which actions they can take on their own account.
- Admin user-management pages should be full-service support tools, not just profile editors. They should help operators recover access, review assigned entitlements, and understand visibility scope quickly.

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
- Update page navigation, button visibility, and denied-state UX so the new feature follows the same permission-driven visibility model as the rest of the template.
- If you introduce a new condition pattern, update the engine, the condition templates, the policy editor examples, the API enforcement logic, and the docs together.

## Template notes

See [TEMPLATE.md](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/TEMPLATE.md) for maintainer rules, permission update workflow, and recommended customization steps.
