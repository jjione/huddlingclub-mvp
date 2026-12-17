-- S14-1. 받은 주문 원문을 30일 뒤에 자동으로 지워요 (docs/decisions.md D3).
-- 먼저 Supabase에서 Database > Extensions의 pg_cron을 켠 뒤,
-- SQL Editor에 이 파일 전체를 붙여넣고 한 번 실행해요.
-- 정리된 데이터(sent_orders)는 5년 보관이라 여기서 지우지 않아요 (S14-2).

create extension if not exists pg_cron;

-- 매일 새벽 3시(한국 시각, UTC 18시)에 30일이 지난 원문을 지워요.
-- 같은 이름으로 다시 실행하면 일정만 새로 바뀌어요.
select cron.schedule(
  'purge-order-originals',
  '0 18 * * *',
  $$ delete from public.order_originals where created_at < now() - interval '30 days' $$
);

-- 지금까지 쌓인 30일 지난 원문도 한 번 지워요.
delete from public.order_originals where created_at < now() - interval '30 days';

-- 확인: purge-order-originals 한 줄이 보이고 active가 true면 돼요.
select jobname, schedule, active from cron.job where jobname = 'purge-order-originals';
