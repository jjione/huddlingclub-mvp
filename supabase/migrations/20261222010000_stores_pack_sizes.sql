-- S23. 매장과 팩 규격 등록 (docs/decisions.md D17, D21, D22)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 5년이 지난 기록을 지우는 작업은 S14-2에서 만들어요.

begin;

-- 납품하는 매장. 고객 개인정보는 들어 있지 않아요.
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 팩 규격(g). 모든 매장이 같이 쓰는 한 목록이에요 (D22).
create table public.pack_sizes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  grams integer not null check (grams > 0 and grams <= 10000),
  created_at timestamptz not null default now(),
  unique (user_id, grams)
);

-- 권한: 로그인한 사람은 자기 기록만 보고, 추가하고, 고치고, 지울 수 있어요.
-- 고칠 수 있는 칸은 이름(name)과 무게(grams)뿐이에요. 주인은 못 바꿔요.
alter table public.stores enable row level security;
alter table public.pack_sizes enable row level security;

revoke all on public.stores, public.pack_sizes from anon, authenticated;
grant select, insert, delete on public.stores, public.pack_sizes to authenticated;
grant update (name) on public.stores to authenticated;
grant update (grams) on public.pack_sizes to authenticated;

create policy "own stores select" on public.stores
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own stores insert" on public.stores
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own stores update" on public.stores
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own stores delete" on public.stores
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own pack_sizes select" on public.pack_sizes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own pack_sizes insert" on public.pack_sizes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own pack_sizes update" on public.pack_sizes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own pack_sizes delete" on public.pack_sizes
  for delete to authenticated using ((select auth.uid()) = user_id);

commit;
