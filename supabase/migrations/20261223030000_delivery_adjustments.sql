-- 로컬 매장의 회수·할인 (docs/decisions.md D31)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 날짜·매장 이름·팩 무게·회수 팩 수·할인 팩 수·할인 가격만 저장해요.
-- 로그인한 농장주만 자기 것을 보고, 외부로 보내지 않고, 보관은 약 5년이에요.

begin;

-- 한 칸 = 정리한 날 + 매장 + 팩 무게
create table public.delivery_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  adjust_date date not null,
  store_name text not null check (char_length(store_name) between 1 and 20),
  pack_grams integer not null check (pack_grams > 0 and pack_grams <= 10000),
  discard_count integer not null default 0 check (discard_count between 0 and 999),
  discount_count integer not null default 0 check (discount_count between 0 and 999),
  discount_price integer check (discount_price between 0 and 10000000),
  created_at timestamptz not null default now(),
  unique (user_id, adjust_date, store_name, pack_grams)
);

alter table public.delivery_adjustments enable row level security;

revoke all on public.delivery_adjustments from anon, authenticated;
grant select, insert, delete on public.delivery_adjustments to authenticated;
grant update (discard_count, discount_count, discount_price)
  on public.delivery_adjustments to authenticated;

create policy "own delivery_adjustments select" on public.delivery_adjustments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own delivery_adjustments insert" on public.delivery_adjustments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own delivery_adjustments update" on public.delivery_adjustments
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own delivery_adjustments delete" on public.delivery_adjustments
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 한 칸의 값을 정해요. 둘 다 0이면 그 칸을 지워요.
create function public.set_adjustment(
  p_day date, p_store text, p_grams integer,
  p_discard integer, p_discount integer, p_price integer
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_discard <= 0 and p_discount <= 0 then
    delete from public.delivery_adjustments
    where user_id = (select auth.uid())
      and adjust_date = p_day
      and store_name = p_store
      and pack_grams = p_grams;
  else
    insert into public.delivery_adjustments
      (adjust_date, store_name, pack_grams, discard_count, discount_count, discount_price)
    values (p_day, p_store, p_grams, p_discard, p_discount, p_price)
    on conflict (user_id, adjust_date, store_name, pack_grams)
    do update set
      discard_count = excluded.discard_count,
      discount_count = excluded.discount_count,
      discount_price = excluded.discount_price;
  end if;
end;
$$;

revoke execute on function public.set_adjustment(date, text, integer, integer, integer, integer) from public, anon;
grant execute on function public.set_adjustment(date, text, integer, integer, integer, integer) to authenticated;

commit;
