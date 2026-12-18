-- CareerOS Journey: personas + realms (safe to run more than once)
create table if not exists public.personas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  hero_name text,
  archetype text not null default 'builder',
  stage text,
  semester int,
  knowledge_level int not null default 3,
  ambition text,
  goal_statement text,
  aims text[] not null default '{}',
  accent text not null default 'gold',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.personas add column if not exists avatar jsonb;
alter table public.personas add column if not exists confidence_level int not null default 5;
alter table public.personas add column if not exists big_dream text;
alter table public.personas add column if not exists standing text;

create table if not exists public.journey_levels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  level_no int not null,
  title text not null,
  story text,
  checkpoints jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, level_no)
);

alter table public.personas enable row level security;
alter table public.journey_levels enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where tablename='personas' and policyname='personas_select_own') then
    create policy "personas_select_own" on public.personas for select using (auth.uid() = user_id);
    create policy "personas_insert_own" on public.personas for insert with check (auth.uid() = user_id);
    create policy "personas_update_own" on public.personas for update using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename='journey_levels' and policyname='levels_select_own') then
    create policy "levels_select_own" on public.journey_levels for select using (auth.uid() = user_id);
    create policy "levels_insert_own" on public.journey_levels for insert with check (auth.uid() = user_id);
    create policy "levels_update_own" on public.journey_levels for update using (auth.uid() = user_id);
    create policy "levels_delete_own" on public.journey_levels for delete using (auth.uid() = user_id);
  end if;
end $$;

grant select, insert, update on public.personas to authenticated;
grant select, insert, update, delete on public.journey_levels to authenticated;
