-- 회수·할인한 팩의 원래 가격 (docs/decisions.md D31)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 날마다 가격이 다를 수 있어서, 얼마짜리였는지 한 칸을 더 저장해요.
-- 로그인한 농장주만 보고, 외부로 보내지 않고, 보관은 약 5년이에요.
-- 이미 적은 기록은 비워 두고, 그 전처럼 최근 가격으로 계산해요.

alter table public.delivery_adjustments
  add column if not exists original_price integer
  check (original_price between 1 and 10000000);
