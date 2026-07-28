-- ==============================================================================
-- File:        20260729000000_mfa_passkeys.sql
-- Description: Adds tables for MFA (TOTP) and Passkeys (WebAuthn).
-- ==============================================================================

create table mfa_factors (
    mfa_factor_id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(user_id) on delete cascade,
    factor_type varchar(20) not null default 'totp' check (factor_type in ('totp')),
    secret varchar(255) not null,
    is_verified boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique(user_id, factor_type)
);

create table passkey_credentials (
    credential_id varchar(255) primary key,
    user_id uuid not null references users(user_id) on delete cascade,
    public_key bytea not null,
    webauthn_user_id varchar(255) not null,
    counter bigint not null default 0,
    device_type varchar(32) not null,
    backed_up boolean not null default false,
    transports varchar(255) array,
    created_at timestamptz not null default now(),
    last_used_at timestamptz not null default now()
);

create table passkey_challenges (
    challenge_id uuid primary key default gen_random_uuid(),
    user_id uuid references users(user_id) on delete cascade,
    challenge varchar(255) not null unique,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
);

create index idx_passkey_credentials_user on passkey_credentials(user_id);
create index idx_passkey_challenges_challenge on passkey_challenges(challenge);
create index idx_mfa_factors_user on mfa_factors(user_id);

grant all privileges on table mfa_factors to service_role;
grant all privileges on table passkey_credentials to service_role;
grant all privileges on table passkey_challenges to service_role;
