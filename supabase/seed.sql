-- ==========================================
-- seed.sql
-- CORE TEMPLATE DATA FOR PBAC TEMPLATE
-- ==========================================

-- Demo password for every seeded user:
-- Change this immediately in real environments.

INSERT INTO policies (policy_name, document, description) VALUES
(
  'Platform Admin Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"PlatformAdmin","Effect":"Allow","Action":["*"],"Resource":["*"]}]}',
  'Full access across the template.'
),
(
  'Access Manager Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"AccessManagerDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"AccessManagerProfile","Effect":"Allow","Action":["users:Read","users:Write"],"Resource":["arn:pbac-template:users:profile","arn:pbac-template:users:sessions"]},{"Sid":"AccessManagerAuth","Effect":"Allow","Action":["auth:Read","auth:Write","users:Read","users:Write","users:Delete"],"Resource":["arn:pbac-template:auth:*","arn:pbac-template:users:list"]},{"Sid":"AccessManagerOrgUnits","Effect":"Allow","Action":["organization-units:Read","organization-units:Write"],"Resource":["arn:pbac-template:organization-units:*","arn:pbac-template:organization-units:list"]},{"Sid":"AccessManagerOrgRecords","Effect":"Allow","Action":["example-records:Read","example-records:Write"],"Resource":["arn:pbac-template:example-records:*"],"Condition":{"StringEquals":{"resource:organization_unit_id":"${request:user.organization_unit_id}"}}}]}',
  'Manage access configuration and example records in the same organization unit.'
),
(
  'Auditor Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"AuditorDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"AuditorProfile","Effect":"Allow","Action":["users:Read","users:Write"],"Resource":["arn:pbac-template:users:profile","arn:pbac-template:users:sessions"]},{"Sid":"AuditorLogs","Effect":"Allow","Action":["audit:Read","audit:Export"],"Resource":["arn:pbac-template:audit:*"]},{"Sid":"AuditorOrgRecordsReadOnly","Effect":"Allow","Action":["example-records:Read"],"Resource":["arn:pbac-template:example-records:*"],"Condition":{"StringEquals":{"resource:organization_unit_id":"${request:user.organization_unit_id}"}}}]}',
  'Review audit activity and read same-organization example records without changing them.'
),
(
  'Member Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"MemberDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"MemberProfile","Effect":"Allow","Action":["users:Read","users:Write"],"Resource":["arn:pbac-template:users:profile","arn:pbac-template:users:sessions"]},{"Sid":"MemberOwnRecords","Effect":"Allow","Action":["example-records:Read","example-records:Write","example-records:Delete"],"Resource":["arn:pbac-template:example-records:*"],"Condition":{"StringEquals":{"resource:owner_id":"${request:user.id}"}}}]}',
  'Basic signed-in access with CRUD limited to records owned by the user.'
)
ON CONFLICT (policy_name) DO UPDATE SET
  document = excluded.document,
  description = excluded.description,
  updated_at = now();

INSERT INTO roles (role_name, description) VALUES
('platform_admin', 'Full platform administrator'),
('access_manager', 'Manages policies, roles, and access assignments'),
('auditor', 'Reviews audit trails and exports logs'),
('member', 'Standard signed-in application user')
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO role_policies (role_id, policy_id)
SELECT r.role_id, p.policy_id FROM roles r, policies p WHERE r.role_name = 'platform_admin' AND p.policy_name = 'Platform Admin Policy' ON CONFLICT DO NOTHING;
INSERT INTO role_policies (role_id, policy_id)
SELECT r.role_id, p.policy_id FROM roles r, policies p WHERE r.role_name = 'access_manager' AND p.policy_name = 'Access Manager Policy' ON CONFLICT DO NOTHING;
INSERT INTO role_policies (role_id, policy_id)
SELECT r.role_id, p.policy_id FROM roles r, policies p WHERE r.role_name = 'auditor' AND p.policy_name = 'Auditor Policy' ON CONFLICT DO NOTHING;
INSERT INTO role_policies (role_id, policy_id)
SELECT r.role_id, p.policy_id FROM roles r, policies p WHERE r.role_name = 'member' AND p.policy_name = 'Member Policy' ON CONFLICT DO NOTHING;

INSERT INTO organization_units (organization_unit_code, organization_unit_name) VALUES
('platform-ops', 'Platform Operations'),
('security', 'Security'),
('product', 'Product'),
('engineering', 'Engineering')
ON CONFLICT (organization_unit_name) DO NOTHING;

INSERT INTO identity_providers (provider_key, provider_name, provider_type) VALUES
('local-password', 'Local Password', 'password')
ON CONFLICT (provider_key) DO NOTHING;

INSERT INTO groups (group_name, description) VALUES
('security_admins', 'Operators responsible for user access and security configuration'),
('audit_reviewers', 'Read-only reviewers for audit trails and compliance activity'),
('application_members', 'Default group for signed-in application users')
ON CONFLICT (group_name) DO NOTHING;

INSERT INTO users (
  user_code,
  username,
  display_name,
  given_name,
  family_name,
  email,
  email_verified,
  phone_number,
  phone_verified,
  job_title,
  organization_unit_id,
  status,
  mfa_enabled,
  locale,
  timezone,
  password_hash
) VALUES
('tpl001', 'template.admin', 'Pat Admin', 'Pat', 'Admin', 'admin@example.com', true, '+1-000-000-0001', false, 'Platform Administrator', (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Platform Operations'), 'active', true, 'en', 'UTC', '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl002', 'access.manager', 'Avery Access', 'Avery', 'Access', 'access.manager@example.com', true, '+1-000-000-0002', false, 'Access Manager', (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Security'), 'active', true, 'en', 'UTC', '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl003', 'audit.reviewer', 'Jordan Audit', 'Jordan', 'Audit', 'auditor@example.com', true, '+1-000-000-0003', false, 'Audit Reviewer', (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Security'), 'active', false, 'en', 'UTC', '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl004', 'template.member', 'Taylor Member', 'Taylor', 'Member', 'member@example.com', true, '+1-000-000-0004', false, 'Application Member', (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Product'), 'active', false, 'en', 'UTC', '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc')
ON CONFLICT (user_code) DO UPDATE SET
  username = excluded.username,
  display_name = excluded.display_name,
  given_name = excluded.given_name,
  family_name = excluded.family_name,
  email = excluded.email,
  email_verified = excluded.email_verified,
  phone_number = excluded.phone_number,
  phone_verified = excluded.phone_verified,
  job_title = excluded.job_title,
  organization_unit_id = excluded.organization_unit_id,
  status = excluded.status,
  mfa_enabled = excluded.mfa_enabled,
  locale = excluded.locale,
  timezone = excluded.timezone,
  password_hash = excluded.password_hash,
  updated_at = now();

INSERT INTO user_identities (user_id, identity_provider_id, provider_subject, email)
SELECT u.user_id, idp.identity_provider_id, u.email, u.email
FROM users u
CROSS JOIN identity_providers idp
WHERE idp.provider_key = 'local-password'
ON CONFLICT (identity_provider_id, provider_subject) DO NOTHING;

INSERT INTO group_memberships (group_id, user_id)
SELECT g.group_id, u.user_id FROM groups g, users u WHERE g.group_name = 'security_admins' AND u.user_code in ('tpl001', 'tpl002') ON CONFLICT DO NOTHING;
INSERT INTO group_memberships (group_id, user_id)
SELECT g.group_id, u.user_id FROM groups g, users u WHERE g.group_name = 'audit_reviewers' AND u.user_code = 'tpl003' ON CONFLICT DO NOTHING;
INSERT INTO group_memberships (group_id, user_id)
SELECT g.group_id, u.user_id FROM groups g, users u WHERE g.group_name = 'application_members' AND u.user_code in ('tpl001', 'tpl002', 'tpl003', 'tpl004') ON CONFLICT DO NOTHING;

INSERT INTO example_records (
  record_key,
  title,
  description,
  status,
  owner_id,
  organization_unit_id,
  created_by,
  updated_by
) VALUES
('admin-ops-playbook', 'Admin operations playbook', 'Visible to platform admins and same-organization scoped users in Platform Operations.', 'active', (SELECT user_id FROM users WHERE user_code = 'tpl001'), (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Platform Operations'), (SELECT user_id FROM users WHERE user_code = 'tpl001'), (SELECT user_id FROM users WHERE user_code = 'tpl001')),
('access-review-checklist', 'Access review checklist', 'Owned by the access manager and scoped to Security.', 'active', (SELECT user_id FROM users WHERE user_code = 'tpl002'), (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Security'), (SELECT user_id FROM users WHERE user_code = 'tpl002'), (SELECT user_id FROM users WHERE user_code = 'tpl002')),
('audit-evidence-note', 'Audit evidence note', 'Owned by the auditor and scoped to Security.', 'draft', (SELECT user_id FROM users WHERE user_code = 'tpl003'), (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Security'), (SELECT user_id FROM users WHERE user_code = 'tpl003'), (SELECT user_id FROM users WHERE user_code = 'tpl003')),
('member-product-note', 'Member product note', 'Owned by the standard member and scoped to Product.', 'active', (SELECT user_id FROM users WHERE user_code = 'tpl004'), (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Product'), (SELECT user_id FROM users WHERE user_code = 'tpl004'), (SELECT user_id FROM users WHERE user_code = 'tpl004')),
('member-private-draft', 'Member private draft', 'A second member-owned row to demonstrate owner-only CRUD.', 'draft', (SELECT user_id FROM users WHERE user_code = 'tpl004'), (SELECT organization_unit_id FROM organization_units WHERE organization_unit_name = 'Product'), (SELECT user_id FROM users WHERE user_code = 'tpl004'), (SELECT user_id FROM users WHERE user_code = 'tpl004'))
ON CONFLICT (record_key) DO UPDATE SET
  title = excluded.title,
  description = excluded.description,
  status = excluded.status,
  owner_id = excluded.owner_id,
  organization_unit_id = excluded.organization_unit_id,
  updated_by = excluded.updated_by,
  updated_at = now();

INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl001' AND r.role_name = 'platform_admin' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl002' AND r.role_name = 'access_manager' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl003' AND r.role_name = 'auditor' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl004' AND r.role_name = 'member' ON CONFLICT DO NOTHING;
