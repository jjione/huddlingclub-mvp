-- 납품 가격 빈 칸 채우기 (docs/decisions.md D29)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 따로 고치지 않은 날은 기본 가격과 같은 값으로 봐요 (2026-12-23 사용자 확인).
-- 가격이 이미 저장된 칸은 바꾸지 않아요.

begin;

-- 1. 지금 비어 있는 칸(없음 또는 0원)에 그 규격의 기본 가격을 넣어요.
update public.deliveries d
set pack_price = ps.pack_price
from public.pack_sizes ps
join public.stores s on s.id = ps.store_id
where s.name = d.store_name
  and s.user_id = d.user_id
  and ps.grams = d.pack_grams
  and ps.pack_price > 0
  and coalesce(d.pack_price, 0) = 0;

-- 2. 앞으로 기본 가격을 정하면, 가격이 비어 있던 지난 날에도 같이 들어가요.
--    보고 있는 날은 전처럼 항상 새 가격으로 바꿔요.
create or replace function public.set_size_price(
  p_day date, p_store text, p_grams integer, p_price integer
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.pack_sizes ps
  set pack_price = p_price
  from public.stores s
  where ps.store_id = s.id
    and s.name = p_store
    and ps.grams = p_grams;

  update public.deliveries
  set pack_price = p_price
  where user_id = (select auth.uid())
    and store_name = p_store
    and pack_grams = p_grams
    and (
      delivery_date = p_day
      or (coalesce(pack_price, 0) = 0 and p_price > 0)
    );
end;
$$;

commit;
