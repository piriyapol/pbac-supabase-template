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
  '{"Version":"2024-07-17","Statement":[{"Sid":"AccessManagerDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"AccessManagerAuth","Effect":"Allow","Action":["auth:Read","auth:Write","users:Read"],"Resource":["arn:pbac-template:auth:*","arn:pbac-template:users:list"]}]}',
  'Manage roles, policies, and user assignments.'
),
(
  'Auditor Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"AuditorDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"AuditorLogs","Effect":"Allow","Action":["audit:Read","audit:Export"],"Resource":["arn:pbac-template:audit:*"]}]}',
  'Review audit activity without changing access configuration.'
),
(
  'Member Policy',
  '{"Version":"2024-07-17","Statement":[{"Sid":"MemberDashboard","Effect":"Allow","Action":["dashboard:Read"],"Resource":["arn:pbac-template:dashboard"]},{"Sid":"MemberProfile","Effect":"Allow","Action":["users:Read","users:Write"],"Resource":["arn:pbac-template:users:profile"]}]}',
  'Basic signed-in access for a standard application member.'
)
ON CONFLICT (policy_name) DO NOTHING;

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

INSERT INTO affiliations (affiliation_name) VALUES
('Platform Operations'),
('Security'),
('Product'),
('Engineering')
ON CONFLICT (affiliation_name) DO NOTHING;

INSERT INTO users (user_code, animal_user_id, prefix_name, first_name, last_name, email, phone, affiliation_id, is_active, password_hash) VALUES
('tpl001', NULL, 'Mx.', 'Pat', 'Admin', 'admin@example.com', '000-000-0001', (SELECT affiliation_id FROM affiliations WHERE affiliation_name = 'Platform Operations'), true, '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl002', NULL, 'Mx.', 'Avery', 'Access', 'access.manager@example.com', '000-000-0002', (SELECT affiliation_id FROM affiliations WHERE affiliation_name = 'Security'), true, '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl003', NULL, 'Mx.', 'Jordan', 'Audit', 'auditor@example.com', '000-000-0003', (SELECT affiliation_id FROM affiliations WHERE affiliation_name = 'Security'), true, '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc'),
('tpl004', NULL, 'Mx.', 'Taylor', 'Member', 'member@example.com', '000-000-0004', (SELECT affiliation_id FROM affiliations WHERE affiliation_name = 'Product'), true, '$argon2id$v=19$m=65536,t=3,p=4$Yo04/S0+hTbITmZfe0ZV7w$i3hYZCtcUni8A3fR3wb28uPZucdBZpkbjswQAPLQ/oc')
ON CONFLICT (user_code) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl001' AND r.role_name = 'platform_admin' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl002' AND r.role_name = 'access_manager' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl003' AND r.role_name = 'auditor' ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u, roles r WHERE u.user_code = 'tpl004' AND r.role_name = 'member' ON CONFLICT DO NOTHING;
