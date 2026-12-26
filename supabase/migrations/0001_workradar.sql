-- WorkRadar database. Row level security decides who sees what, so the browser can never fetch more than it should.

create table public.people (
  id text primary key,
  auth_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  email text not null unique,
  job text not null,
  access text not null check (access in ('manager', 'member')),
  manager_id text references public.people (id)
);

-- The demo clock. Set demo_now to null to use the real time.
create table public.settings (
  id boolean primary key default true check (id),
  demo_now timestamptz,
  timezone text not null default 'Asia/Kolkata'
);

create sequence public.task_number start 201;

create table public.tasks (
  id text primary key default 'WR-' || nextval('public.task_number'),
  title text not null check (length(trim(title)) between 1 and 160),
  summary text not null default '',
  owner_id text references public.people (id),
  created_by text references public.people (id),
  source text not null default 'Added by hand' check (source in ('Slack', 'Jira', 'GitHub', 'Email', 'Added by hand')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'snoozed')),
  due_at timestamptz not null,
  planned_for date,
  hours numeric(4, 1) check (hours >= 0),
  impact text not null default 'none' check (impact in ('outage', 'some', 'indirect', 'none')),
  waiting_on text references public.people (id),
  blocked_since timestamptz,
  decision_needed text,
  snoozed_until timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.tasks (owner_id);

-- People who cannot move until a task is finished.
create table public.task_waiting (
  task_id text not null references public.tasks (id) on delete cascade,
  person_id text not null references public.people (id),
  primary key (task_id, person_id)
);

create table public.messages (
  id text primary key,
  source text not null check (source in ('Slack', 'Jira', 'GitHub', 'Email', 'Added by hand')),
  sender text not null,
  sent_at timestamptz not null,
  body text not null,
  task_id text references public.tasks (id) on delete cascade
);
create index on public.messages (task_id);

create table public.events (
  id bigint generated always as identity primary key,
  happened_at timestamptz not null,
  actor_id text references public.people (id),
  body text not null,
  task_id text references public.tasks (id) on delete cascade,
  kind text not null default 'info' check (kind in ('info', 'urgent', 'blocked', 'done'))
);

-- One saved AI summary per person, and one for the team (person_id is null). Only the summary function writes here.
create table public.summaries (
  id bigint generated always as identity primary key,
  manager_id text not null references public.people (id),
  person_id text references public.people (id),
  input_hash text not null,
  headline text not null,
  sentences jsonb not null,
  model text not null,
  created_at timestamptz not null default now(),
  unique nulls not distinct (manager_id, person_id)
);

-- What each AI call cost, so the function can stop before the budget runs out.
create table public.ai_calls (
  id bigint generated always as identity primary key,
  person_id text references public.people (id),
  input_tokens int not null,
  output_tokens int not null,
  cost_usd numeric(10, 6) not null,
  created_at timestamptz not null default now()
);

-- Helpers. "security definer" lets a rule look at another table without triggering that table's own rules in a loop.
create function public.app_now() returns timestamptz language sql stable security definer set search_path = '' as
  $$ select coalesce((select demo_now from public.settings), now()) $$;

create function public.my_id() returns text language sql stable security definer set search_path = '' as
  $$ select id from public.people where auth_id = (select auth.uid()) $$;

create function public.i_manage(person text) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.people where id = person and manager_id = public.my_id()) $$;

create function public.is_manager() returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.people where id = public.my_id() and access = 'manager') $$;

-- A member sees work they own, work that waits on them, and work they are waiting for.
-- A manager also sees everything the team owns, and work nobody owns.
create function public.can_see_task(task text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t where t.id = task and (
      t.owner_id = public.my_id() or t.waiting_on = public.my_id()
      or public.i_manage(t.owner_id) or (t.owner_id is null and public.is_manager())
      or exists (select 1 from public.task_waiting w where w.task_id = t.id and w.person_id = public.my_id())))
$$;

alter table public.people enable row level security;
alter table public.settings enable row level security;
alter table public.tasks enable row level security;
alter table public.task_waiting enable row level security;
alter table public.messages enable row level security;
alter table public.events enable row level security;
alter table public.summaries enable row level security;
alter table public.ai_calls enable row level security;

create policy "Team mates can see each other's names" on public.people for select to authenticated
  using (public.my_id() is not null);
create policy "Everyone signed in can read the clock" on public.settings for select to authenticated using (public.my_id() is not null);

create policy "See your own work, or your team's" on public.tasks for select to authenticated
  using (owner_id = public.my_id() or waiting_on = public.my_id() or public.i_manage(owner_id)
         or (owner_id is null and public.is_manager()) or public.can_see_task(id));
create policy "Add work for yourself, or for your team" on public.tasks for insert to authenticated
  with check (created_by = public.my_id() and (owner_id = public.my_id() or public.i_manage(owner_id) or (owner_id is null and public.is_manager())));
create policy "Change your own work, or your team's" on public.tasks for update to authenticated
  using (owner_id = public.my_id() or public.i_manage(owner_id) or (owner_id is null and public.is_manager()))
  with check (owner_id = public.my_id() or public.i_manage(owner_id) or (owner_id is null and public.is_manager()));

create policy "See who waits on work you can see" on public.task_waiting for select to authenticated using (public.can_see_task(task_id));
create policy "See messages about work you can see" on public.messages for select to authenticated using (public.can_see_task(task_id));
create policy "See events about work you can see" on public.events for select to authenticated using (public.can_see_task(task_id));
create policy "Read your own summary, or your team's" on public.summaries for select to authenticated
  using (manager_id = public.my_id() or person_id = public.my_id());
-- No policy on ai_calls: nobody can read it from the browser.

-- Rules that depend on what changed, not only on who is asking.
create function public.guard_task() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.my_id() is null then return new; end if;  -- the import script, not a signed-in person
  if tg_op = 'INSERT' then
    new.source := 'Added by hand'; new.status := 'todo'; new.done_at := null; new.snoozed_until := null;
    if not public.is_manager() then new.impact := 'none'; new.decision_needed := null; end if;
    return new;
  end if;
  if new.id <> old.id or new.source <> old.source or new.created_by is distinct from old.created_by or new.created_at <> old.created_at then
    raise exception 'That field cannot be changed';
  end if;
  if not public.is_manager() and (new.owner_id is distinct from old.owner_id or new.impact <> old.impact or new.decision_needed is distinct from old.decision_needed) then
    raise exception 'Only a manager can change the owner, the customer impact or the decision needed';
  end if;
  -- If work was waiting on its old owner, it now waits on the new one.
  if new.owner_id is distinct from old.owner_id and old.waiting_on = old.owner_id and new.waiting_on is not distinct from old.waiting_on then
    new.waiting_on := new.owner_id;
  end if;
  if new.status = 'done' and old.status <> 'done' then new.done_at := public.app_now(); end if;
  if new.status <> 'done' then new.done_at := null; end if;
  if new.status <> 'snoozed' then new.snoozed_until := null; end if;
  return new;
end $$;
create trigger guard_task before insert or update on public.tasks for each row execute function public.guard_task();

create function public.log_task() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  who text := public.my_id();
  who_name text;
  say text;
  k text := 'info';
begin
  if who is null then return null; end if;
  select split_part(name, ' ', 1) into who_name from public.people where id = who;
  if tg_op = 'INSERT' then say := 'added';
  elsif new.owner_id is distinct from old.owner_id then
    say := 'gave ' || coalesce((select split_part(name, ' ', 1) from public.people where id = new.owner_id), 'nobody');
  elsif new.status = old.status then return null;
  elsif new.status = 'done' then say := 'finished'; k := 'done';
  elsif new.status = 'snoozed' then say := 'snoozed';
  elsif old.status in ('done', 'snoozed') then say := 'brought back';
  elsif new.status = 'in_progress' then say := 'started';
  else say := 'paused';
  end if;
  insert into public.events (happened_at, actor_id, body, task_id, kind) values (public.app_now(), who, who_name || ' ' || say || ' “' || new.title || '”', new.id, k);
  return null;
end $$;
create trigger log_task after insert or update on public.tasks for each row execute function public.log_task();

-- What a signed-in browser may ask for. Row level security then narrows it to the right rows.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.people, public.settings, public.tasks, public.task_waiting, public.messages, public.events, public.summaries to authenticated;
grant insert, update on public.tasks to authenticated;
grant usage on sequence public.task_number to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.app_now(), public.my_id(), public.i_manage(text), public.is_manager(), public.can_see_task(text) to authenticated, service_role;
