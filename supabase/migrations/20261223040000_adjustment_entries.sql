-- 회수·할인을 한 건씩 적기 (docs/decisions.md D31)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 같은 팩 무게에 할인 가격이 여러 개일 수 있어서, 한 줄에 한 건씩 저장해요.
-- 저장하는 정보의 종류는 그대로이고, 이미 적은 것은 남아요.

begin;

-- "날짜+매장+무게에 한 줄" 규칙을 없애요.
do $$
declare
  rule text;
begin
  select conname into rule from pg_constraint
  where conrelid = 'public.delivery_adjustments'::regclass and contype = 'u';
  if rule is not null then
    execute format('alter table public.delivery_adjustments drop constraint %I', rule);
  end if;
end;
$$;

-- 회수와 할인이 같이 적힌 줄은 둘로 나눠요.
insert into public.delivery_adjustments
  (user_id, adjust_date, store_name, pack_grams, discard_count, discount_count)
select user_id, adjust_date, store_name, pack_grams, discard_count, 0
from public.delivery_adjustments
where discard_count > 0 and discount_count > 0;

update public.delivery_adjustments
set discard_count = 0
where discard_count > 0 and discount_count > 0;

-- 한 줄은 회수이거나 할인, 둘 중 하나예요.
alter table public.delivery_adjustments
  add constraint delivery_adjustments_one_kind
  check ((discard_count > 0) <> (discount_count > 0));

drop function public.set_adjustment(date, text, integer, integer, integer, integer);
revoke update on public.delivery_adjustments from authenticated;

commit;
