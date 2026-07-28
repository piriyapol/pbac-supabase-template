-- ==============================================================================
-- File:        20260728000000_core_template.sql
-- Description: Core schema for the PBAC template.
-- ==============================================================================

create extension if not exists pgcrypto;

create table roles (
    role_id uuid primary key default gen_random_uuid(),
    role_name varchar(50) not null unique,
    description text,
    created_at timestamptz not null default now()
);

create table organization_units (
    organization_unit_id uuid primary key default gen_random_uuid(),
    organization_unit_code varchar(50) unique,
    organization_unit_name varchar(250) not null unique,
    parent_organization_unit_id uuid references organization_units(organization_unit_id) on delete set null,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table users (
    user_id uuid primary key default gen_random_uuid(),
    user_code varchar(50) not null unique,
    username varchar(100) not null unique,
    display_name varchar(200) not null,
    given_name varchar(100) not null,
    family_name varchar(100) not null,
    email varchar(254) not null unique,
    email_verified boolean not null default false,
    phone_number varchar(50),
    phone_verified boolean not null default false,
    job_title varchar(150),
    organization_unit_id uuid references organization_units(organization_unit_id) on delete set null,
    status varchar(30) not null default 'pending' check (status in ('active', 'inactive', 'pending', 'suspended', 'locked')),
    mfa_enabled boolean not null default false,
    failed_login_attempts integer not null default 0,
    last_login_at timestamptz,
    locked_until timestamptz,
    password_hash varchar(255),
    avatar_url text,
    locale varchar(35) not null default 'en',
    timezone varchar(100) not null default 'UTC',
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deactivated_at timestamptz
);

create table groups (
    group_id uuid primary key default gen_random_uuid(),
    group_name varchar(100) not null unique,
    description text,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table group_memberships (
    group_membership_id uuid primary key default gen_random_uuid(),
    group_id uuid not null references groups(group_id) on delete cascade,
    user_id uuid not null references users(user_id) on delete cascade,
    created_at timestamptz not null default now(),
    unique(group_id, user_id)
);

create table identity_providers (
    identity_provider_id uuid primary key default gen_random_uuid(),
    provider_key varchar(100) not null unique,
    provider_name varchar(150) not null,
    provider_type varchar(50) not null default 'password' check (provider_type in ('password', 'oidc', 'saml', 'oauth')),
    is_enabled boolean not null default true,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table user_identities (
    user_identity_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    identity_provider_id uuid not null references identity_providers(identity_provider_id) on delete cascade,
    provider_subject varchar(255) not null,
    email varchar(254),
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    last_sign_in_at timestamptz,
    unique(identity_provider_id, provider_subject)
);

create table auth_sessions (
    auth_session_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    session_token_hash varchar(255) not null unique,
    ip_address varchar(100),
    user_agent text,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null,
    revoked_at timestamptz
);

create table example_records (
    example_record_id uuid primary key default gen_random_uuid(),
    record_key varchar(80) not null unique,
    title varchar(200) not null,
    description text,
    status varchar(30) not null default 'draft' check (status in ('draft', 'active', 'archived')),
    owner_id uuid not null references users(user_id) on delete cascade,
    organization_unit_id uuid references organization_units(organization_unit_id) on delete set null,
    created_by uuid references users(user_id) on delete set null,
    updated_by uuid references users(user_id) on delete set null,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table user_roles (
    user_role_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    role_id uuid not null references roles(role_id) on delete restrict,
    assigned_at timestamptz not null default now(),
    unique(user_id, role_id)
);

create table policies (
    policy_id uuid primary key default gen_random_uuid(),
    policy_name varchar(150) not null unique,
    document jsonb not null,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table role_policies (
    role_policy_id uuid primary key default gen_random_uuid(),
    role_id uuid not null references roles(role_id) on delete cascade,
    policy_id uuid not null references policies(policy_id) on delete cascade,
    created_at timestamptz not null default now(),
    unique(role_id, policy_id)
);

create table user_policies (
    user_policy_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    policy_id uuid not null references policies(policy_id) on delete cascade,
    created_at timestamptz not null default now(),
    unique(user_id, policy_id)
);

create table audit_logs (
    audit_log_id uuid primary key default gen_random_uuid(),
    timestamp timestamptz not null default now(),
    actor_id uuid references users(user_id) on delete set null,
    actor_email varchar(255),
    action varchar(100) not null,
    status varchar(20) not null default 'success' check (status in ('success', 'failure')),
    severity varchar(20) not null default 'info' check (severity in ('info', 'warning', 'critical')),
    resource_type varchar(150) not null,
    resource_id varchar(255),
    old_values jsonb,
    new_values jsonb,
    metadata jsonb,
    ip_address varchar(100),
    user_agent text
);

create index idx_audit_logs_timestamp on audit_logs(timestamp desc);
create index idx_audit_logs_actor on audit_logs(actor_id);
create index idx_audit_logs_action on audit_logs(action);
create index idx_audit_logs_resource on audit_logs(resource_type, resource_id);
create index idx_users_email on users(email);
create index idx_users_username on users(username);
create index idx_users_status on users(status);
create index idx_users_organization_unit on users(organization_unit_id);
create index idx_group_memberships_user on group_memberships(user_id);
create index idx_user_identities_user on user_identities(user_id);
create index idx_auth_sessions_user on auth_sessions(user_id);
create index idx_auth_sessions_expires on auth_sessions(expires_at);
create index idx_example_records_owner on example_records(owner_id);
create index idx_example_records_organization_unit on example_records(organization_unit_id);
create index idx_example_records_status on example_records(status);

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant all privileges on all routines in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;
