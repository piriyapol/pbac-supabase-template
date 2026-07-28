# PBAC Template

Reusable Next.js application template for teams that want a strong starting point for:

- Authentication with secure cookies
- PBAC authorization with policy, role, and user assignment management
- Audit logging for security and admin activity
- Supabase-backed admin APIs and seed data

## What stays in the template

- Login flow and JWT verification
- Server-side and API-level permission checks
- Permission management UI for policies, roles, and user assignments
- Audit log viewer
- Example seed data with neutral role and policy names

## What was removed

- Project-specific modules such as protocols, animals, facility, finance, reports, and researcher workflows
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

## When adding features

- Define the required action and resource on the page, route, or helper.
- Update [lib/auth/permissions.ts](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/lib/auth/permissions.ts).
- Update [supabase/seed.sql](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/supabase/seed.sql).
- Add audit logging where the action is security-relevant or admin-relevant.

## Template notes

See [TEMPLATE.md](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/TEMPLATE.md) for maintainer rules, permission update workflow, and recommended customization steps.
