-- TokenTap schema. Safe to run more than once.
-- Queue changes happen inside functions that lock the counter row first,
-- so two staff phones pressing a button together cannot corrupt the queue.

create table if not exists counters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  service text not null default '',
  prefix text not null default 'A',
  default_minutes int not null default 3 check (default_minutes between 1 and 120),
  last_number int not null default 0,
  created_at timestamptz not null default now()
);
-- Added later, so databases that already have the table get them too.
alter table counters add column if not exists joining_open boolean not null default true;
alter table counters add column if not exists paused_until timestamptz;
alter table counters add column if not exists pause_reason text;
alter table counters add column if not exists name_asks int not null default 0;    -- spoken names in this 10 minutes
alter table counters add column if not exists name_asks_from timestamptz not null default now();

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  counter_id uuid not null references counters(id) on delete cascade,
  name text not null,
  role text not null check (role in ('admin', 'staff')),
  passcode_hash text not null,
  failed_logins int not null default 0,
  locked_until timestamptz
);
create unique index if not exists staff_name_idx on staff (counter_id, lower(name));

create table if not exists tokens (
  id uuid primary key default gen_random_uuid(),
  counter_id uuid not null references counters(id) on delete cascade,
  number int not null,
  nickname text not null,
  secret_hash text unique,              -- hash of the private link
  source text not null check (source in ('qr', 'walkin')),
  status text not null default 'waiting'
    check (status in ('waiting', 'called', 'served', 'skipped', 'left')),
  rank int not null default 2,          -- 0 recalled, 1 priority, 2 normal
  ranked_at timestamptz not null default clock_timestamp(),
  priority_reason text,
  call_count int not null default 0,
  push jsonb,
  lang text not null default 'en',
  alerted_at timestamptz,
  created_at timestamptz not null default now(),
  called_at timestamptz,
  served_at timestamptz,
  unique (counter_id, number)
);
alter table tokens add column if not exists travel_minutes int not null default 0; -- how far away the visitor is
alter table tokens add column if not exists go_alerted_at timestamptz;
alter table tokens add column if not exists asks int not null default 0;           -- voice questions used
create index if not exists tokens_queue_idx on tokens (counter_id, status, rank, ranked_at, number);
-- Only one token can be at the counter at a time.
create unique index if not exists tokens_one_called_idx on tokens (counter_id) where status = 'called';

create table if not exists audit_log (
  id bigint generated always as identity primary key,
  counter_id uuid not null references counters(id) on delete cascade,
  token_id uuid references tokens(id) on delete cascade,
  actor text not null,
  action text not null,
  reason text,
  created_at timestamptz not null default clock_timestamp()
);

-- Spoken announcements, each generated once. They contain a name, so the app deletes them after a day.
create table if not exists voice_clips (
  id text primary key,
  audio text not null,                  -- MP3, base64
  created_at timestamptz not null default now()
);

-- The app connects as the database owner from the server only.
-- RLS with no policies blocks any direct access with a public API key.
alter table counters enable row level security;
alter table staff enable row level security;
alter table tokens enable row level security;
alter table audit_log enable row level security;
alter table voice_clips enable row level security;

create or replace function issue_token(
  p_counter uuid, p_nickname text, p_secret_hash text, p_source text, p_lang text, p_actor text
) returns tokens language plpgsql as $$
declare n int; t tokens;
begin
  update counters set last_number = last_number + 1 where id = p_counter returning last_number into n;
  if n is null then raise exception 'NOT_FOUND'; end if;
  if p_source = 'qr' and not (select joining_open from counters where id = p_counter) then
    raise exception 'JOIN_CLOSED';
  end if;
  if p_source = 'qr' and (select count(*) from tokens where counter_id = p_counter and source = 'qr'
      and created_at > now() - interval '1 minute') >= 40 then
    raise exception 'TOO_MANY_JOINS';
  end if;
  insert into tokens (counter_id, number, nickname, secret_hash, source, lang)
    values (p_counter, n, p_nickname, p_secret_hash, p_source, p_lang) returning * into t;
  insert into audit_log (counter_id, token_id, actor, action) values (p_counter, t.id, p_actor, 'join:' || p_source);
  return t;
end $$;

create or replace function queue_action(
  p_counter uuid, p_action text, p_token uuid, p_reason text, p_actor text
) returns uuid language plpgsql as $$
declare t tokens; behind tokens; active uuid;
begin
  perform 1 from counters where id = p_counter for update;
  select id into active from tokens where counter_id = p_counter and status = 'called';

  if p_action = 'call_next' then
    if active is not null then raise exception 'COUNTER_BUSY'; end if;
    select * into t from tokens where counter_id = p_counter and status = 'waiting'
      order by rank, ranked_at, number limit 1;
    if t.id is null then raise exception 'QUEUE_EMPTY'; end if;
    update tokens set status = 'called', called_at = clock_timestamp(), call_count = call_count + 1 where id = t.id;
  else
    select * into t from tokens where id = p_token and counter_id = p_counter;
    if t.id is null then raise exception 'NOT_FOUND'; end if;

    if p_action = 'serve' and t.status = 'called' then
      update tokens set status = 'served', served_at = clock_timestamp() where id = t.id;
    elsif p_action = 'skip' and t.status in ('called', 'waiting') then
      update tokens set status = 'skipped' where id = t.id;
    elsif p_action = 'recall' and t.status = 'called' then
      update tokens set call_count = call_count + 1 where id = t.id;          -- announce again
    elsif p_action = 'recall' and t.status = 'skipped' then
      if active is null then
        update tokens set status = 'called', called_at = clock_timestamp(), call_count = call_count + 1 where id = t.id;
      else
        update tokens set status = 'waiting', rank = 0, ranked_at = clock_timestamp() where id = t.id;
      end if;
    elsif p_action = 'priority' and t.status = 'waiting' then
      if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'REASON_REQUIRED'; end if;
      update tokens set rank = least(rank, 1), ranked_at = clock_timestamp(), priority_reason = trim(p_reason) where id = t.id;
    elsif p_action = 'later' and t.status = 'waiting' then                   -- let the next two go first
      select * into behind from (
        select * from tokens where counter_id = p_counter and status = 'waiting'
          and (rank, ranked_at, number) > (t.rank, t.ranked_at, t.number)
        order by rank, ranked_at, number limit 2) s
      order by rank desc, ranked_at desc, number desc limit 1;
      if behind.id is null then raise exception 'NOBODY_BEHIND'; end if;
      update tokens set rank = behind.rank, ranked_at = behind.ranked_at + interval '1 microsecond',
        priority_reason = case when behind.rank = 2 then null else priority_reason end, alerted_at = null, go_alerted_at = null where id = t.id;
    elsif p_action = 'leave' and t.status in ('waiting', 'skipped') then
      update tokens set status = 'left', push = null where id = t.id;
    else
      raise exception 'INVALID_ACTION';
    end if;
  end if;

  if p_action = 'call_next' then                                             -- calling someone ends a pause
    update counters set paused_until = null where id = p_counter and paused_until is not null;
  end if;
  insert into audit_log (counter_id, token_id, actor, action, reason)
    values (p_counter, t.id, p_actor, p_action, nullif(trim(coalesce(p_reason, '')), ''));
  return t.id;
end $$;
