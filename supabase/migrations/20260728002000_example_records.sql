-- ==============================================================================
-- File:        20260728002000_example_records.sql
-- Description: Example data table used to demonstrate conditional PBAC filters.
-- ==============================================================================

create table if not exists example_records (
    example_record_id uuid primary key default gen_random_uuid(),
    record_key varchar(80) unique,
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

alter table example_records add column if not exists record_key varchar(80);

update example_records
set record_key = 'example-' || left(example_record_id::text, 8)
where record_key is null;

alter table example_records alter column record_key set not null;

do $$
begin
    if not exists (
        select 1 from pg_constraint
        where conname = 'example_records_record_key_key'
          and conrelid = 'public.example_records'::regclass
    ) then
        alter table example_records add constraint example_records_record_key_key unique(record_key);
    end if;
end $$;

create index if not exists idx_example_records_owner on example_records(owner_id);
create index if not exists idx_example_records_organization_unit on example_records(organization_unit_id);
create index if not exists idx_example_records_status on example_records(status);

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant all privileges on all routines in schema public to anon, authenticated, service_role;
