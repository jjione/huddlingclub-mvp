-- S14-1 시험용: 40일 전 가짜 원문이 정리 문장으로 지워지는지 확인해요.
-- SQL Editor에 전체를 붙여넣고 실행해요. 시험 기록은 끝에 스스로 지워요.
-- 확인: 결과 두 줄이 "지우기 전 1", "지운 뒤 0"이면 정상이에요.

with fake as (
  insert into public.sent_orders (id, user_id, batch_id, recipient_name, sent_at)
  select 'a1400000-0000-4000-8000-000000000001', id, 'a1400000-0000-4000-8000-000000000002', '시험', now() - interval '40 days'
  from auth.users limit 1
  returning id, user_id
)
insert into public.order_originals (order_id, user_id, original_text, created_at)
select id, user_id, '시험 원문', now() - interval '40 days' from fake;

select '지우기 전' as 때, count(*) as 건수
from public.order_originals where order_id = 'a1400000-0000-4000-8000-000000000001';

delete from public.order_originals where created_at < now() - interval '30 days';

select '지운 뒤' as 때, count(*) as 건수
from public.order_originals where order_id = 'a1400000-0000-4000-8000-000000000001';

-- 시험 기록 정리
delete from public.sent_orders where id = 'a1400000-0000-4000-8000-000000000001';
