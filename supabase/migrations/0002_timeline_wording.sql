-- Undoing an assignment used to be logged as “Ananya gave nobody …”. Only that wording changes.
create or replace function public.log_task() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  who text := public.my_id();
  who_name text;
  say text;
  k text := 'info';
begin
  if who is null then return null; end if;
  select split_part(name, ' ', 1) into who_name from public.people where id = who;
  if tg_op = 'INSERT' then say := 'added';
  elsif new.owner_id is null and old.owner_id is not null then say := 'removed the owner from';
  elsif new.owner_id is distinct from old.owner_id then
    say := 'gave ' || (select split_part(name, ' ', 1) from public.people where id = new.owner_id);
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
