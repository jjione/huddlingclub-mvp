-- 직접 배송으로 받은 금액 (docs/decisions.md D29)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- "그 밖의 양" 중 직접 배송에만 금액(정수 원)을 적어요.
-- 로그인한 농장주만 자기 것을 보고, 외부로 보내지 않고, 보관은 약 5년이에요.

begin;

alter table public.other_amounts
  add column amount integer,
  add constraint other_amounts_amount_check check (
    amount is null or (kind = '직접 배송' and amount >= 0 and amount <= 100000000)
  );

grant update (amount) on public.other_amounts to authenticated;

commit;
