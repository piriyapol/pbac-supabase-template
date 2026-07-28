-- ==============================================================================
-- File:        20260728001000_iam_identity_model.sql
-- Description: Upgrade existing template databases to the generic IAM user model.
-- ==============================================================================

create table if not exists organization_units (
    organization_unit_id uuid primary key default gen_random_uuid(),
    organization_unit_code varchar(50) unique,
    organization_unit_name varchar(250) not null unique,
    parent_organization_unit_id uuid references organization_units(organization_unit_id) on delete set null,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

do $$
begin
    if to_regclass('public.affiliations') is not null then
        insert into organization_units (organization_unit_name)
        select affiliation_name from affiliations
        on conflict (organization_unit_name) do nothing;
    end if;
end $$;

alter table users add column if not exists username varchar(100);
alter table users add column if not exists display_name varchar(200);
alter table users add column if not exists given_name varchar(100);
alter table users add column if not exists family_name varchar(100);
alter table users add column if not exists email_verified boolean not null default false;
alter table users add column if not exists phone_number varchar(50);
alter table users add column if not exists phone_verified boolean not null default false;
alter table users add column if not exists job_title varchar(150);
alter table users add column if not exists organization_unit_id uuid references organization_units(organization_unit_id) on delete set null;
alter table users add column if not exists status varchar(30) not null default 'pending';
alter table users add column if not exists mfa_enabled boolean not null default false;
alter table users add column if not exists failed_login_attempts integer not null default 0;
alter table users add column if not exists last_login_at timestamptz;
alter table users add column if not exists locked_until timestamptz;
alter table users add column if not exists avatar_url text;
alter table users add column if not exists locale varchar(35) not null default 'en';
alter table users add column if not exists timezone varchar(100) not null default 'UTC';
alter table users add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table users add column if not exists deactivated_at timestamptz;

do $$
begin
    if exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'users' and column_name = 'first_name'
    ) then
        execute $sql$
            update users
            set given_name = coalesce(given_name, first_name),
                family_name = coalesce(family_name, last_name),
                display_name = coalesce(display_name, concat_ws(' ', first_name, last_name)),
                phone_number = coalesce(phone_number, phone),
                username = coalesce(username, left(split_part(email, '@', 1), 100)),
                status = case when is_active then 'active' else 'inactive' end
        $sql$;
    else
        update users
        set username = coalesce(username, left(split_part(email, '@', 1), 100)),
            given_name = coalesce(given_name, split_part(email, '@', 1)),
            family_name = coalesce(family_name, 'User'),
            display_name = coalesce(display_name, email);
    end if;

    if exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'users' and column_name = 'affiliation_id'
    ) and to_regclass('public.affiliations') is not null then
        execute $sql$
            update users u
            set organization_unit_id = ou.organization_unit_id
            from affiliations a
            join organization_units ou on ou.organization_unit_name = a.affiliation_name
            where u.affiliation_id = a.affiliation_id
              and u.organization_unit_id is null
        $sql$;
    end if;
end $$;

alter table users alter column username set not null;
alter table users alter column display_name set not null;
alter table users alter column given_name set not null;
alter table users alter column family_name set not null;
alter table users alter column user_code type varchar(50);
alter table users alter column email type varchar(254);

with duplicate_usernames as (
    select
        user_id,
        username,
        row_number() over (partition by username order by created_at, user_id) as duplicate_number
    from users
)
update users u
set username = left(du.username, 91) || '-' || left(u.user_id::text, 8)
from duplicate_usernames du
where u.user_id = du.user_id
  and du.duplicate_number > 1;

do $$
begin
    if not exists (
        select 1 from pg_constraint
        where conname = 'users_username_key'
          and conrelid = 'public.users'::regclass
    ) then
        alter table users add constraint users_username_key unique(username);
    end if;

    if not exists (
        select 1 from pg_constraint
        where conname = 'users_status_check'
          and conrelid = 'public.users'::regclass
    ) then
        alter table users add constraint users_status_check check (status in ('active', 'inactive', 'pending', 'suspended', 'locked'));
    end if;
end $$;

create table if not exists groups (
    group_id uuid primary key default gen_random_uuid(),
    group_name varchar(100) not null unique,
    description text,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists group_memberships (
    group_membership_id uuid primary key default gen_random_uuid(),
    group_id uuid not null references groups(group_id) on delete cascade,
    user_id uuid not null references users(user_id) on delete cascade,
    created_at timestamptz not null default now(),
    unique(group_id, user_id)
);

create table if not exists identity_providers (
    identity_provider_id uuid primary key default gen_random_uuid(),
    provider_key varchar(100) not null unique,
    provider_name varchar(150) not null,
    provider_type varchar(50) not null default 'password' check (provider_type in ('password', 'oidc', 'saml', 'oauth')),
    is_enabled boolean not null default true,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists user_identities (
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

create table if not exists auth_sessions (
    auth_session_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    session_token_hash varchar(255) not null unique,
    ip_address varchar(100),
    user_agent text,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null,
    revoked_at timestamptz
);

drop index if exists idx_users_email;
drop index if exists idx_users_username;
drop index if exists idx_users_status;
drop index if exists idx_users_organization_unit;
drop index if exists idx_group_memberships_user;
drop index if exists idx_user_identities_user;
drop index if exists idx_auth_sessions_user;
drop index if exists idx_auth_sessions_expires;

create index idx_users_email on users(email);
create index idx_users_username on users(username);
create index idx_users_status on users(status);
create index idx_users_organization_unit on users(organization_unit_id);
create index idx_group_memberships_user on group_memberships(user_id);
create index idx_user_identities_user on user_identities(user_id);
create index idx_auth_sessions_user on auth_sessions(user_id);
create index idx_auth_sessions_expires on auth_sessions(expires_at);

alter table users drop column if exists animal_user_id;
alter table users drop column if exists prefix_name;
alter table users drop column if exists first_name;
alter table users drop column if exists last_name;
alter table users drop column if exists phone;
alter table users drop column if exists affiliation_id;
alter table users drop column if exists is_active;
drop table if exists affiliations;

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant all privileges on all routines in schema public to anon, authenticated, service_role;
