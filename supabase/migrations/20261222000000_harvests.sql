-- S22. 그날 수확량 (docs/decisions.md D17, D20, D21)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 5년이 지난 기록을 지우는 작업은 S14-2에서 만들어요.

begin;

-- 하루에 한 칸, 그날 딴 총량(g). 고객 개인정보는 들어 있지 않아요.
create table public.harvests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  harvest_date date not null,
  grams integer not null check (grams > 0 and grams <= 1000000),
  created_at timestamptz not null default now(),
  unique (user_id, harvest_date)
);

-- 권한: 로그인한 사람은 자기 기록만 보고, 추가하고, 고치고, 지울 수 있어요.
-- 고칠 수 있는 칸은 수확량(grams)뿐이에요. 주인과 날짜는 못 바꿔요.
alter table public.harvests enable row level security;

revoke all on public.harvests from anon, authenticated;
grant select, insert, delete on public.harvests to authenticated;
grant update (grams) on public.harvests to authenticated;

create policy "own harvests select" on public.harvests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own harvests insert" on public.harvests
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own harvests update" on public.harvests
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own harvests delete" on public.harvests
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 그날 수확량을 저장해요. 이미 있으면 덮어써요.
create function public.save_harvest(p_day date, p_grams integer)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.harvests (harvest_date, grams)
  values (p_day, p_grams)
  on conflict (user_id, harvest_date) do update set grams = excluded.grams;
$$;

revoke execute on function public.save_harvest(date, integer) from public, anon;
grant execute on function public.save_harvest(date, integer) to authenticated;

commit;
