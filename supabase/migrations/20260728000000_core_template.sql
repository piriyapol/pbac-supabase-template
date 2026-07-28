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

create table affiliations (
    affiliation_id uuid primary key default gen_random_uuid(),
    affiliation_name varchar(250) not null unique,
    created_at timestamptz not null default now()
);

create table users (
    user_id uuid primary key default gen_random_uuid(),
    user_code varchar(20) not null unique,
    animal_user_id varchar(50),
    prefix_name varchar(50),
    first_name varchar(100) not null,
    last_name varchar(100) not null,
    email varchar(150) not null unique,
    phone varchar(50) not null,
    affiliation_id uuid references affiliations(affiliation_id) on delete set null,
    is_active boolean not null default false,
    password_hash varchar(255),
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

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant all privileges on all routines in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;
