-- S29. 납품 팩 가격 (docs/decisions.md D27)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 날짜·매장·규격 칸마다 "팩 하나 가격(원)"을 함께 저장해요. 비워 둘 수 있어요.
-- 5년이 지난 기록 정리는 S14-2에서 만들어요.

begin;

alter table public.deliveries
  add column pack_price integer
  check (pack_price is null or (pack_price >= 0 and pack_price <= 10000000));

-- 가격 칸만 고칠 수 있게 열어 줘요. (팩 수는 set_delivery로만 바뀌어요.)
grant update (pack_price) on public.deliveries to authenticated;

commit;
