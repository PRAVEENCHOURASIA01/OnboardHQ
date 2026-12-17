-- =============================================================================
-- OnboardHQ — initial schema
-- Tables, constraints, indexes, triggers, business-rule functions, views, RLS.
-- Every status value is a text column guarded by a CHECK constraint so the
-- allowed values live in one obvious place and are easy to evolve.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles — one row per Supabase Auth user (the onboarding team)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(trim(full_name)) between 1 and 120),
  email       text not null unique,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create a profile automatically whenever an auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Profile email is owned by Supabase Auth: users may change their name/avatar
-- but never their id or email through the API.
create or replace function public.protect_profile_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id <> old.id or new.email <> old.email then
    raise exception 'Profile id and email cannot be changed'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_identity
before update on public.profiles
for each row execute function public.protect_profile_identity();

-- -----------------------------------------------------------------------------
-- clients — the e-commerce brands being onboarded
-- -----------------------------------------------------------------------------
create table public.clients (
  id                      uuid primary key default gen_random_uuid(),
  brand_name              text not null check (char_length(trim(brand_name)) between 1 and 120),
  contact_person          text not null check (char_length(trim(contact_person)) between 1 and 120),
  email                   text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                   text,
  website                 text,
  business_type           text,
  assigned_manager_id     uuid references public.profiles (id) on delete set null,
  onboarding_status       text not null default 'new'
                          check (onboarding_status in (
                            'new', 'requirements_pending', 'setup_in_progress',
                            'testing', 'completed', 'on_hold')),
  start_date              date not null default current_date,
  target_completion_date  date,
  completed_at            timestamptz,
  notes                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint clients_target_after_start
    check (target_completion_date is null or target_completion_date >= start_date),
  constraint clients_completed_at_consistent
    check ((onboarding_status = 'completed') = (completed_at is not null))
);

create index clients_status_idx on public.clients (onboarding_status);
create index clients_manager_idx on public.clients (assigned_manager_id);
create index clients_updated_at_idx on public.clients (updated_at desc);
create index clients_brand_name_lower_idx on public.clients (lower(brand_name));

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- onboarding_stage_templates — the single source of truth for the default
-- checklist every new client receives.
-- -----------------------------------------------------------------------------
create table public.onboarding_stage_templates (
  stage_order  smallint primary key check (stage_order > 0),
  stage_name   text not null unique,
  description  text not null
);

insert into public.onboarding_stage_templates (stage_order, stage_name, description) values
  (1, 'Initial Contact',                 'Kick-off call held, stakeholders and communication channel agreed.'),
  (2, 'Business Information Collection', 'Collect company details, store URLs, catalogue size and order volumes.'),
  (3, 'Requirements Verification',       'Confirm integrations, use cases and success criteria with the client.'),
  (4, 'Account Configuration',           'Create the workspace, invite users and configure account settings.'),
  (5, 'Product Setup',                   'Connect the store, import catalogue and configure automations.'),
  (6, 'Testing and Validation',          'Run end-to-end tests with the client and fix any issues found.'),
  (7, 'Client Handover',                 'Train the client team and hand over documentation.'),
  (8, 'Onboarding Completed',            'Client signs off; account moves to business-as-usual support.');

-- -----------------------------------------------------------------------------
-- onboarding_stages — per-client checklist
-- -----------------------------------------------------------------------------
create table public.onboarding_stages (
  id                   uuid primary key default gen_random_uuid(),
  client_id            uuid not null references public.clients (id) on delete cascade,
  stage_name           text not null,
  description          text,
  stage_order          smallint not null check (stage_order > 0),
  status               text not null default 'pending'
                       check (status in ('pending', 'completed')),
  completed_at         timestamptz,
  assigned_manager_id  uuid references public.profiles (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint onboarding_stages_unique_order unique (client_id, stage_order),
  constraint onboarding_stages_completed_at_consistent
    check ((status = 'completed') = (completed_at is not null))
);

create index onboarding_stages_client_idx on public.onboarding_stages (client_id);

create trigger onboarding_stages_set_updated_at
before update on public.onboarding_stages
for each row execute function public.set_updated_at();

-- Keep completed_at in step with status.
create or replace function public.sync_stage_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status <> 'completed') then
    new.completed_at := coalesce(new.completed_at, now());
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger onboarding_stages_sync_completed_at
before insert or update of status on public.onboarding_stages
for each row execute function public.sync_stage_completed_at();

-- -----------------------------------------------------------------------------
-- tasks — work items and follow-ups (category = 'follow_up')
-- -----------------------------------------------------------------------------
create table public.tasks (
  id                   uuid primary key default gen_random_uuid(),
  client_id            uuid not null references public.clients (id) on delete cascade,
  title                text not null check (char_length(trim(title)) between 1 and 200),
  description          text,
  category             text not null default 'task' check (category in ('task', 'follow_up')),
  priority             text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status               text not null default 'todo' check (status in ('todo', 'in_progress', 'completed')),
  assigned_manager_id  uuid references public.profiles (id) on delete set null,
  due_date             date,
  completed_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint tasks_completed_at_consistent
    check ((status = 'completed') = (completed_at is not null))
);

create index tasks_client_idx on public.tasks (client_id);
create index tasks_manager_idx on public.tasks (assigned_manager_id);
create index tasks_open_due_idx on public.tasks (due_date) where status <> 'completed';
create index tasks_status_idx on public.tasks (status);

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create or replace function public.sync_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status <> 'completed') then
    new.completed_at := coalesce(new.completed_at, now());
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger tasks_sync_completed_at
before insert or update of status on public.tasks
for each row execute function public.sync_task_completed_at();

-- -----------------------------------------------------------------------------
-- blockers — issues preventing onboarding progress
-- -----------------------------------------------------------------------------
create table public.blockers (
  id                   uuid primary key default gen_random_uuid(),
  client_id            uuid not null references public.clients (id) on delete cascade,
  title                text not null check (char_length(trim(title)) between 1 and 200),
  description          text,
  severity             text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  status               text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  assigned_manager_id  uuid references public.profiles (id) on delete set null,
  reported_at          timestamptz not null default now(),
  resolved_at          timestamptz,
  resolution_notes     text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint blockers_resolved_at_consistent
    check ((status = 'resolved') = (resolved_at is not null)),
  constraint blockers_resolution_notes_required
    check (status <> 'resolved' or char_length(trim(coalesce(resolution_notes, ''))) > 0)
);

create index blockers_client_idx on public.blockers (client_id);
create index blockers_open_idx on public.blockers (severity) where status <> 'resolved';

create trigger blockers_set_updated_at
before update on public.blockers
for each row execute function public.set_updated_at();

create or replace function public.sync_blocker_resolved_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'resolved' and (tg_op = 'INSERT' or old.status <> 'resolved') then
    new.resolved_at := coalesce(new.resolved_at, now());
  elsif new.status <> 'resolved' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger blockers_sync_resolved_at
before insert or update of status on public.blockers
for each row execute function public.sync_blocker_resolved_at();

-- -----------------------------------------------------------------------------
-- internal_notes — private notes from the onboarding team about a client
-- -----------------------------------------------------------------------------
create table public.internal_notes (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.clients (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null,
  content     text not null check (char_length(trim(content)) between 1 and 5000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index internal_notes_client_idx on public.internal_notes (client_id, created_at desc);

create trigger internal_notes_set_updated_at
before update on public.internal_notes
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- activity_logs — append-only audit trail, written only by triggers/functions
-- -----------------------------------------------------------------------------
create table public.activity_logs (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references public.clients (id) on delete cascade,
  actor_id     uuid references public.profiles (id) on delete set null,
  action_type  text not null check (action_type in (
                 'client_created', 'client_updated', 'status_changed',
                 'stage_completed', 'stage_reopened',
                 'task_created', 'task_completed', 'task_reopened',
                 'blocker_reported', 'blocker_resolved', 'blocker_reopened',
                 'note_added')),
  description  text not null,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index activity_logs_client_idx on public.activity_logs (client_id, created_at desc);
create index activity_logs_created_at_idx on public.activity_logs (created_at desc);

create or replace function public.log_activity(
  p_client_id uuid,
  p_action_type text,
  p_description text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activity_logs (client_id, actor_id, action_type, description, metadata)
  values (p_client_id, auth.uid(), p_action_type, p_description, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

-- Only trigger functions (which run as their owner) call this.
revoke execute on function public.log_activity(uuid, text, text, jsonb) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Status workflow
-- -----------------------------------------------------------------------------
create or replace function public.status_label(p_status text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'new' then 'New'
    when 'requirements_pending' then 'Requirements Pending'
    when 'setup_in_progress' then 'Setup In Progress'
    when 'testing' then 'Testing'
    when 'completed' then 'Completed'
    when 'on_hold' then 'On Hold'
    else p_status
  end;
$$;

-- The allowed transitions. Mirrored in src/lib/domain/status.ts for the UI;
-- this function is the authority. Forward one step, back one step (to correct
-- a mistake), any active stage <-> On Hold, and Completed can be reopened to
-- Testing.
create or replace function public.is_valid_status_transition(p_from text, p_to text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_from = p_to or (p_from, p_to) in (
    ('new', 'requirements_pending'),
    ('requirements_pending', 'setup_in_progress'),
    ('setup_in_progress', 'testing'),
    ('testing', 'completed'),
    ('requirements_pending', 'new'),
    ('setup_in_progress', 'requirements_pending'),
    ('testing', 'setup_in_progress'),
    ('completed', 'testing'),
    ('new', 'on_hold'),
    ('requirements_pending', 'on_hold'),
    ('setup_in_progress', 'on_hold'),
    ('testing', 'on_hold'),
    ('on_hold', 'new'),
    ('on_hold', 'requirements_pending'),
    ('on_hold', 'setup_in_progress'),
    ('on_hold', 'testing')
  );
$$;

create or replace function public.enforce_client_status_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_pending int;
begin
  if tg_op = 'INSERT' then
    if new.onboarding_status <> 'new' then
      raise exception 'New clients must start in the New status'
        using errcode = 'check_violation';
    end if;
    new.completed_at := null;
    return new;
  end if;

  if new.onboarding_status is distinct from old.onboarding_status then
    if not public.is_valid_status_transition(old.onboarding_status, new.onboarding_status) then
      raise exception 'Invalid status transition: % -> %',
        public.status_label(old.onboarding_status), public.status_label(new.onboarding_status)
        using errcode = 'check_violation';
    end if;

    if new.onboarding_status = 'completed' then
      select count(*) into v_pending
      from public.onboarding_stages
      where client_id = new.id and status <> 'completed';
      if v_pending > 0 then
        raise exception 'Cannot complete onboarding: % checklist stage(s) still pending', v_pending
          using errcode = 'check_violation';
      end if;
      new.completed_at := now();
    else
      new.completed_at := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger clients_enforce_status_rules
before insert or update of onboarding_status on public.clients
for each row execute function public.enforce_client_status_rules();

-- -----------------------------------------------------------------------------
-- Activity-logging triggers. Logging in the database guarantees every change
-- is recorded, whichever code path made it.
-- -----------------------------------------------------------------------------
create or replace function public.log_client_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_activity(new.id, 'client_created',
      format('Client %s was added', new.brand_name), '{}'::jsonb);
  elsif new.onboarding_status is distinct from old.onboarding_status then
    perform public.log_activity(new.id, 'status_changed',
      format('Status changed from %s to %s',
        public.status_label(old.onboarding_status), public.status_label(new.onboarding_status)),
      jsonb_build_object('from', old.onboarding_status, 'to', new.onboarding_status));
  elsif (new.brand_name, new.contact_person, new.email, new.phone, new.website,
         new.business_type, new.assigned_manager_id, new.start_date,
         new.target_completion_date, new.notes)
        is distinct from
        (old.brand_name, old.contact_person, old.email, old.phone, old.website,
         old.business_type, old.assigned_manager_id, old.start_date,
         old.target_completion_date, old.notes) then
    perform public.log_activity(new.id, 'client_updated', 'Client details were updated', '{}'::jsonb);
  end if;
  return null;
end;
$$;

create trigger clients_log_changes
after insert or update on public.clients
for each row execute function public.log_client_changes();

create or replace function public.log_stage_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'completed' then
      perform public.log_activity(new.client_id, 'stage_completed',
        format('Stage "%s" marked as completed', new.stage_name),
        jsonb_build_object('stage_id', new.id, 'stage_order', new.stage_order));
    else
      perform public.log_activity(new.client_id, 'stage_reopened',
        format('Stage "%s" was reopened', new.stage_name),
        jsonb_build_object('stage_id', new.id, 'stage_order', new.stage_order));
    end if;
  end if;
  return null;
end;
$$;

create trigger onboarding_stages_log_changes
after update of status on public.onboarding_stages
for each row execute function public.log_stage_changes();

create or replace function public.log_task_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := case when new.category = 'follow_up' then 'Follow-up' else 'Task' end;
begin
  if tg_op = 'INSERT' then
    perform public.log_activity(new.client_id, 'task_created',
      format('%s "%s" was created', v_kind, new.title),
      jsonb_build_object('task_id', new.id, 'category', new.category, 'priority', new.priority));
  elsif new.status is distinct from old.status then
    if new.status = 'completed' then
      perform public.log_activity(new.client_id, 'task_completed',
        format('%s "%s" was completed', v_kind, new.title),
        jsonb_build_object('task_id', new.id, 'category', new.category));
    elsif old.status = 'completed' then
      perform public.log_activity(new.client_id, 'task_reopened',
        format('%s "%s" was reopened', v_kind, new.title),
        jsonb_build_object('task_id', new.id, 'category', new.category));
    end if;
  end if;
  return null;
end;
$$;

create trigger tasks_log_changes
after insert or update of status on public.tasks
for each row execute function public.log_task_changes();

create or replace function public.log_blocker_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_activity(new.client_id, 'blocker_reported',
      format('Blocker reported: %s (%s)', new.title, new.severity),
      jsonb_build_object('blocker_id', new.id, 'severity', new.severity));
  elsif new.status is distinct from old.status then
    if new.status = 'resolved' then
      perform public.log_activity(new.client_id, 'blocker_resolved',
        format('Blocker resolved: %s', new.title),
        jsonb_build_object('blocker_id', new.id, 'resolution_notes', new.resolution_notes));
    elsif old.status = 'resolved' then
      perform public.log_activity(new.client_id, 'blocker_reopened',
        format('Blocker reopened: %s', new.title),
        jsonb_build_object('blocker_id', new.id));
    end if;
  end if;
  return null;
end;
$$;

create trigger blockers_log_changes
after insert or update of status on public.blockers
for each row execute function public.log_blocker_changes();

create or replace function public.log_note_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.log_activity(new.client_id, 'note_added', 'Internal note added',
    jsonb_build_object('note_id', new.id));
  return null;
end;
$$;

create trigger internal_notes_log_insert
after insert on public.internal_notes
for each row execute function public.log_note_added();

-- -----------------------------------------------------------------------------
-- RPC: create a client together with its default checklist — atomically.
-- A PL/pgSQL function body runs inside one transaction: if any insert fails
-- nothing is kept, so there are never clients without a checklist.
-- SECURITY INVOKER: the caller's RLS policies still apply.
-- -----------------------------------------------------------------------------
create or replace function public.create_client_with_onboarding(
  p_brand_name text,
  p_contact_person text,
  p_email text,
  p_phone text default null,
  p_website text default null,
  p_business_type text default null,
  p_assigned_manager_id uuid default null,
  p_start_date date default current_date,
  p_target_completion_date date default null,
  p_notes text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_client_id uuid;
begin
  insert into public.clients (
    brand_name, contact_person, email, phone, website, business_type,
    assigned_manager_id, start_date, target_completion_date, notes
  ) values (
    trim(p_brand_name), trim(p_contact_person), lower(trim(p_email)),
    nullif(trim(p_phone), ''), nullif(trim(p_website), ''), nullif(trim(p_business_type), ''),
    p_assigned_manager_id, coalesce(p_start_date, current_date), p_target_completion_date,
    nullif(trim(p_notes), '')
  )
  returning id into v_client_id;

  insert into public.onboarding_stages (client_id, stage_name, description, stage_order, assigned_manager_id)
  select v_client_id, t.stage_name, t.description, t.stage_order, p_assigned_manager_id
  from public.onboarding_stage_templates t
  order by t.stage_order;

  return v_client_id;
end;
$$;

revoke execute on function public.create_client_with_onboarding(text, text, text, text, text, text, uuid, date, date, text) from public, anon;
grant execute on function public.create_client_with_onboarding(text, text, text, text, text, text, uuid, date, date, text) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- View: clients with checklist progress, derived (never stored).
-- progress = completed stages / total stages * 100, 0 when there are none.
-- security_invoker makes the view respect the caller's RLS.
-- -----------------------------------------------------------------------------
create or replace view public.client_overview
with (security_invoker = true)
as
select
  c.*,
  p.full_name as manager_name,
  coalesce(s.total_stages, 0)::int as total_stages,
  coalesce(s.completed_stages, 0)::int as completed_stages,
  case
    when coalesce(s.total_stages, 0) = 0 then 0
    else round(s.completed_stages * 100.0 / s.total_stages)::int
  end as progress,
  coalesce(b.open_blockers, 0)::int as open_blockers
from public.clients c
left join public.profiles p on p.id = c.assigned_manager_id
left join lateral (
  select count(*) as total_stages,
         count(*) filter (where st.status = 'completed') as completed_stages
  from public.onboarding_stages st
  where st.client_id = c.id
) s on true
left join lateral (
  select count(*) as open_blockers
  from public.blockers bl
  where bl.client_id = c.id and bl.status <> 'resolved'
) b on true;

-- -----------------------------------------------------------------------------
-- RPC: dashboard / analytics metrics, computed from the live tables.
--   completion_rate      = completed clients / all clients * 100 (null if none)
--   avg_onboarding_days  = avg(completed_at::date - start_date) over completed
--   overdue_tasks        = open tasks whose due_date is before today
-- -----------------------------------------------------------------------------
create or replace function public.get_dashboard_metrics()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'total_clients',        (select count(*) from public.clients),
    'active_onboardings',   (select count(*) from public.clients where onboarding_status <> 'completed'),
    'completed_onboardings',(select count(*) from public.clients where onboarding_status = 'completed'),
    'on_hold',              (select count(*) from public.clients where onboarding_status = 'on_hold'),
    'overdue_tasks',        (select count(*) from public.tasks where status <> 'completed' and due_date < current_date),
    'open_blockers',        (select count(*) from public.blockers where status <> 'resolved'),
    'completion_rate',      (select case when count(*) = 0 then null
                                         else round(count(*) filter (where onboarding_status = 'completed') * 100.0 / count(*), 1)
                                    end from public.clients),
    'avg_onboarding_days',  (select round(avg(completed_at::date - start_date), 1)
                               from public.clients where onboarding_status = 'completed'),
    'tasks_completed',      (select count(*) from public.tasks where status = 'completed'),
    'tasks_pending',        (select count(*) from public.tasks where status <> 'completed'),
    'tasks_by_priority', (
      select jsonb_object_agg(pr.priority, jsonb_build_object(
               'completed', (select count(*) from public.tasks t where t.priority = pr.priority and t.status = 'completed'),
               'pending',   (select count(*) from public.tasks t where t.priority = pr.priority and t.status <> 'completed')))
      from unnest(array['urgent','high','medium','low']) as pr(priority)
    ),
    'pipeline', (
      select jsonb_object_agg(s.status, coalesce(c.n, 0))
      from unnest(array['new','requirements_pending','setup_in_progress','testing','completed','on_hold']) as s(status)
      left join (select onboarding_status, count(*) as n from public.clients group by 1) c
        on c.onboarding_status = s.status
    )
  );
$$;

-- Month-by-month: clients completed in the month, and clients that were active
-- (started on/before month end and not yet completed by month end).
create or replace function public.get_onboarding_trend(p_months int default 6)
returns table (month date, completed bigint, active bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with months as (
    select generate_series(
      date_trunc('month', current_date) - make_interval(months => greatest(p_months, 1) - 1),
      date_trunc('month', current_date),
      interval '1 month'
    )::date as month_start
  )
  select
    m.month_start as month,
    (select count(*) from public.clients c
      where c.completed_at >= m.month_start
        and c.completed_at < (m.month_start + interval '1 month')) as completed,
    (select count(*) from public.clients c
      where c.start_date < (m.month_start + interval '1 month')
        and (c.completed_at is null or c.completed_at >= (m.month_start + interval '1 month'))) as active
  from months m
  order by m.month_start;
$$;

grant execute on function public.get_dashboard_metrics() to authenticated;
grant execute on function public.get_onboarding_trend(int) to authenticated;
revoke execute on function public.get_dashboard_metrics() from anon;
revoke execute on function public.get_onboarding_trend(int) from anon;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- Model: a single internal onboarding team. Every authenticated team member
-- may read and work on shared onboarding data; anonymous users get nothing.
-- Profiles are editable only by their owner; notes only by their author;
-- the activity log is read-only (written by SECURITY DEFINER triggers).
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.onboarding_stage_templates enable row level security;
alter table public.onboarding_stages enable row level security;
alter table public.tasks enable row level security;
alter table public.blockers enable row level security;
alter table public.internal_notes enable row level security;
alter table public.activity_logs enable row level security;

create policy "Team can read profiles" on public.profiles
  for select to authenticated using (true);
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Team can read stage templates" on public.onboarding_stage_templates
  for select to authenticated using (true);

create policy "Team can read clients" on public.clients for select to authenticated using (true);
create policy "Team can create clients" on public.clients for insert to authenticated with check (true);
create policy "Team can update clients" on public.clients for update to authenticated using (true) with check (true);
create policy "Team can delete clients" on public.clients for delete to authenticated using (true);

create policy "Team can read stages" on public.onboarding_stages for select to authenticated using (true);
create policy "Team can create stages" on public.onboarding_stages for insert to authenticated with check (true);
create policy "Team can update stages" on public.onboarding_stages for update to authenticated using (true) with check (true);

create policy "Team can read tasks" on public.tasks for select to authenticated using (true);
create policy "Team can create tasks" on public.tasks for insert to authenticated with check (true);
create policy "Team can update tasks" on public.tasks for update to authenticated using (true) with check (true);
create policy "Team can delete tasks" on public.tasks for delete to authenticated using (true);

create policy "Team can read blockers" on public.blockers for select to authenticated using (true);
create policy "Team can create blockers" on public.blockers for insert to authenticated with check (true);
create policy "Team can update blockers" on public.blockers for update to authenticated using (true) with check (true);
create policy "Team can delete blockers" on public.blockers for delete to authenticated using (true);

create policy "Team can read notes" on public.internal_notes for select to authenticated using (true);
create policy "Authors create notes" on public.internal_notes
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "Authors update own notes" on public.internal_notes
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "Authors delete own notes" on public.internal_notes
  for delete to authenticated using (author_id = (select auth.uid()));

create policy "Team can read activity" on public.activity_logs for select to authenticated using (true);

-- Table privileges: nothing for anon; activity log is read-only for users.
revoke all on all tables in schema public from anon;
revoke insert, update, delete on public.activity_logs from authenticated;
revoke insert, update, delete on public.onboarding_stage_templates from authenticated;
revoke delete on public.onboarding_stages from authenticated;
revoke insert, delete on public.profiles from authenticated;
