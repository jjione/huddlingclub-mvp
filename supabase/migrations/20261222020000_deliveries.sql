-- S24. 그날 납품 기록 (docs/decisions.md D21)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 금액은 저장하지 않아요 (D18). 5년이 지난 기록 정리는 S14-2에서 만들어요.

begin;

-- 한 칸 = 날짜 + 매장 + 팩 무게. 칸마다 팩 수를 한 번만 적어요.
-- 매장 이름과 팩 무게를 값으로 함께 저장해서, 등록 목록에서 지워도 지난 기록이 남아요.
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  delivery_date date not null,
  store_name text not null check (char_length(store_name) between 1 and 20),
  pack_grams integer not null check (pack_grams > 0 and pack_grams <= 10000),
  pack_count integer not null check (pack_count > 0 and pack_count <= 999),
  created_at timestamptz not null default now(),
  unique (user_id, delivery_date, store_name, pack_grams)
);

alter table public.deliveries enable row level security;

revoke all on public.deliveries from anon, authenticated;
grant select, insert, delete on public.deliveries to authenticated;
grant update (pack_count) on public.deliveries to authenticated;

create policy "own deliveries select" on public.deliveries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own deliveries insert" on public.deliveries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own deliveries update" on public.deliveries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own deliveries delete" on public.deliveries
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 한 칸의 팩 수를 정해요. 0이면 그 칸을 지워서, 안 적은 날을 0으로 채우지 않아요.
create function public.set_delivery(
  p_day date, p_store text, p_grams integer, p_count integer
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_count <= 0 then
    delete from public.deliveries
    where user_id = (select auth.uid())
      and delivery_date = p_day
      and store_name = p_store
      and pack_grams = p_grams;
  else
    insert into public.deliveries (delivery_date, store_name, pack_grams, pack_count)
    values (p_day, p_store, p_grams, p_count)
    on conflict (user_id, delivery_date, store_name, pack_grams)
    do update set pack_count = excluded.pack_count;
  end if;
end;
$$;

revoke execute on function public.set_delivery(date, text, integer, integer) from public, anon;
grant execute on function public.set_delivery(date, text, integer, integer) to authenticated;

commit;
