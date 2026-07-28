# Template Maintenance Notes

This repository is intended to stay a reusable PBAC application starter, not a project-specific product.

## Non-negotiable rule

Every time when we implement new functions or update the existing functions, please update the required action and resource tag for permissions all in the function, the `permissions.ts`, and the seed db.

## Core template scope

- Authentication and session handling
- Forgot-password and reset-password token handling
- Generic IAM user profiles, organization units, groups, identity providers, and session records
- PBAC policy evaluation
- PBAC explicit deny precedence, wildcard matching, and conditional row-scope enforcement
- Server-only Supabase service-role access for protected app data
- Role and policy administration
- Enterprise-style identity directory and user support operations
- User-role and user-policy assignment
- Audit logging and review
- Conditional data access examples for owner and organization-unit row scopes
- The logic will check for denied permissions first, then check for allowed permissions. If a user has both an allow and a deny for the same action/resource, the deny will take precedence.

## Change checklist

- Add or update the required permission on the page, server action, route handler, or helper function.
- Add or update feature-level and function-level UI visibility. Hide menus/buttons when the user has no related permission, and use the reusable no-authorization alert so restricted function areas automatically show the required action/resource and contact-admin guidance.
- For feature containers with multiple independently protected areas, use an any-of feature guard for navigation/page entry and exact permission gates for each tab, form, and action.
- Add the action and resource examples in [lib/auth/permissions.ts](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/lib/auth/permissions.ts).
- Update example policies in [supabase/seed.sql](/Users/piriyapolprasankliew/Documents/Developer_Workspaces/etc/pbac-template/supabase/seed.sql).
- When a policy has a `Condition`, apply the matching row filter in the API/database query before returning data.
- When a policy has a `Condition`, remove out-of-scope rows from the UI entirely by filtering in the API response, table query, counts, exports, and summaries.
- If the change affects auditability, add or update audit logging.
- Protected exports must run through an API route, enforce export permission server-side, and write an `EXPORT` audit log with filters and row count.
- Prefer smart inputs for repeated user/profile/admin fields. Generic labels can be creatable in-place, standardized values must be select-only, and master data that affects access scope, filtering, reporting, or ownership must open a form backed by a protected API route, permission tags, seed grants, and audit logging.
- Keep names generic unless the consuming product intentionally customizes them.
- If the feature introduces a new PBAC condition or scope concept, update the engine, access summary, policy editor/template examples, route enforcement, and docs in the same change.

## PBAC engine contract

- Statements use `Effect`, `Action`, `Resource`, and optional `Condition`.
- `Effect: Deny` overrides any matching allow.
- `Action` and `Resource` support exact values, arrays, and wildcard prefixes.
- The current engine resolves variable expressions such as `${request:user.id}` from request/resource context.
- The current engine supports `StringEquals` conditions.
- Built-in row-filter extraction currently supports:
  - `resource:owner_id`
  - `resource:created_by`
  - `resource:organization_unit_id`
- Built-in request context currently provides:
  - `request:user.id`
  - `request:user.email`
  - `request:user.organization_unit_id`
  - `request:user.group_ids`
- Conditional checks without full resource context are not enough on their own. Final API/database enforcement must apply the real filter before returning data.

## Adding a new protected feature

1. Create the page or API route.
2. Add the required permission check with the correct action and resource.
3. Add the action and resource strings to `permissions.ts`.
4. Add or update a seeded example policy that grants the new permission.
5. Register the navigation/menu item with its feature-level action and resource so users without related access never see the entry.
6. Wrap every function button, form, tab, or action area with the matching permission gate.
7. If a denied function appears on a page the user can otherwise access, show a no-authorization message that lists the required action and resource.
8. If non-admin users should only see related records, add a condition such as `resource:owner_id = ${request:user.id}` or `resource:organization_unit_id = ${request:user.organization_unit_id}`.
9. Enforce the condition in the route handler query or mutation check.
10. Make the example UI or demo page show the scope behavior clearly, and reflect the same condition in the example JSON/template shown to admins.
11. Log sensitive writes, security events, or admin events to `audit_logs`.
12. Verify the feature with both an allowed and a denied user.
13. Verify that deny precedence, wildcard access, and row-scope behavior still work as intended after the change.

## Naming convention

- Actions should follow `module:Verb`, for example `users:Read`, `auth:Write`, `audit:Export`.
- Resources should follow `arn:pbac-template:module[:scope]`, for example `arn:pbac-template:users:list`.
- Self-service session review uses `users:Read` on `arn:pbac-template:users:sessions`; self-service session revoke uses `users:Write` on `arn:pbac-template:users:sessions`.
- Organization-unit master-data reads use `organization-units:Read` on `arn:pbac-template:organization-units:list`; creation uses `organization-units:Write` on the same resource.
- Prefer generic module names in the base template. Add product-specific modules only in the consumer app.
- Keep the canonical action, resource, condition-key, and template lists in `lib/auth/permissions.ts` aligned with what the engine and policy editor actually support.

## Recommended customization order

1. Rename app title, metadata, and visual branding.
2. Replace demo users, demo roles, and demo policies.
3. Add your own modules, actions, and resource ARN patterns.
4. Add business-domain pages only after their permission model is defined.
5. Review audit log coverage for auth, admin, and data mutations.

## Guardrails

- Do not introduce domain-specific sample data into the base template.
- Prefer reusable names like `platform_admin`, `access_manager`, `auditor`, and `member`.
- Keep identity data generic. Prefer IAM terms such as `user`, `principal`, `organization_unit`, `group`, and `identity_provider`.
- Keep permission resources namespaced consistently, for example `arn:pbac-template:users:list`.
- If a feature does not belong to auth, PBAC, audit, or shared app shell behavior, add it in the consumer project instead of the template baseline.

## Scalable Admin UX

- Long admin lists must include search, filters, page-size control, pagination, and mobile-safe horizontal scrolling.
- Rows should be summary-first: show status, risk, scope, and attached access before asking admins to open details.
- Policy and role screens should surface wildcard access and conditional access as visible badges.
- Policy editors should keep condition JSON understandable and editable for non-technical admins. The UI can simplify condition building, but the underlying JSON and saved policy must stay aligned.
- Policy editors should expose what the engine can really evaluate: allow/deny, wildcard actions/resources, supported condition keys, and supported templates.
- For large production datasets, move list filtering and pagination into API query parameters instead of fetching every row into the browser.
- Avoid hiding authorization failures only in UI state. The API must still enforce permissions and row conditions.
- Reuse the shared capability hook/gate for client UI so pages with many buttons do not make repeated permission requests.
- Keep denied function messages plain-language for non-technical admins, use a red alert tone, and always include the exact required action/resource needed for support and debugging.
- Keep direct Supabase table access closed to `anon` and `authenticated` unless the consuming app intentionally designs RLS-backed browser queries.
- Audit every IAM mutation: policy changes, role changes, role-policy attachments, user-role assignments, direct user entitlements, credential resets, and session revocations.
- Do not use browser `alert()` or `confirm()` in admin flows. Use reusable in-app toast and confirmation dialog components so warnings, errors, and destructive actions stay consistent.
- Do not let access-scoped master data become unmanaged text fields. If admins can create it from a dropdown, the API must still enforce the required permission and write an audit event.
- Do not allow users to invent timezone, locale, status, or country calling-code values. Keep them sourced from vetted option lists or packages.
- Admin user-management should be a full support console: profile editing, status handling, password reset/recovery support, role membership, direct entitlements, and visibility context should all be first-class.
- Self-service pages should clearly show what access the user has, what data scope applies to them, and what they can manage themselves.
- Protect audit-log features explicitly. Audit pages, exports, and supporting endpoints should never rely on inherited access from adjacent admin screens.
- Use enterprise naming that scales as data grows. Avoid ambiguous labels like `User Management` inside policy editors when the actual concept is `Identity Directory`, `Direct Entitlements`, or `Authorization`.
