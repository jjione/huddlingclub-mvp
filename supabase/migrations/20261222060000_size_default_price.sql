-- S30. 규격마다 기본 가격 (docs/decisions.md D28)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 가격은 "매장의 규격"에 기본값으로 저장하고, 팩을 처음 적을 때 그날 기록에 그 값이 복사돼요.
-- 날짜별 기록의 가격은 그때 값 그대로 남아서, 나중에 기본 가격을 바꿔도 지난 금액은 변하지 않아요.
-- 5년이 지난 기록 정리는 S14-2에서 만들어요.

begin;

alter table public.pack_sizes
  add column pack_price integer
  check (pack_price is null or (pack_price >= 0 and pack_price <= 10000000));

grant update (pack_price) on public.pack_sizes to authenticated;

-- 이미 적어 둔 가격이 있으면, 같은 매장·규격의 가장 최근 가격을 기본 가격으로 옮겨 와요.
update public.pack_sizes ps
set pack_price = d.pack_price
from (
  select distinct on (s.id, dl.pack_grams)
    s.id as store_id, dl.pack_grams, dl.pack_price
  from public.deliveries dl
  join public.stores s
    on s.name = dl.store_name and s.user_id = dl.user_id
  where dl.pack_price is not null
  order by s.id, dl.pack_grams, dl.delivery_date desc
) d
where ps.store_id = d.store_id and ps.grams = d.pack_grams;

-- 한 칸의 팩 수를 정해요. 0이면 그 칸을 지워서, 안 적은 날을 0으로 채우지 않아요.
-- 칸을 처음 만들 때는 그 규격의 기본 가격을 가격으로 복사해요. 이미 있는 칸의 가격은 건드리지 않아요.
create or replace function public.set_delivery(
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
    insert into public.deliveries
      (delivery_date, store_name, pack_grams, pack_count, pack_price)
    values (
      p_day, p_store, p_grams, p_count,
      (
        select ps.pack_price
        from public.pack_sizes ps
        join public.stores s on s.id = ps.store_id
        where s.name = p_store and ps.grams = p_grams
        limit 1
      )
    )
    on conflict (user_id, delivery_date, store_name, pack_grams)
    do update set pack_count = excluded.pack_count;
  end if;
end;
$$;

-- 규격의 기본 가격을 정해요. 빈값(null)이면 가격을 지워요.
-- 보고 있는 날에 이미 적은 팩이 있으면 그 칸의 가격도 같이 바꿔요.
create function public.set_size_price(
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
    and delivery_date = p_day
    and store_name = p_store
    and pack_grams = p_grams;
end;
$$;

revoke execute on function public.set_size_price(date, text, integer, integer) from public, anon;
grant execute on function public.set_size_price(date, text, integer, integer) to authenticated;

commit;
