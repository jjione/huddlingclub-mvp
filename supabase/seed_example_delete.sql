-- seed_example.sql로 넣은 예시 기록만 한 번에 지워요. 원문도 함께 지워져요.
-- 직접 보낸 다른 기록은 그대로예요. 되살리려면 seed_example.sql을 다시 실행해요.

delete from public.sent_orders
where id::text like '5eed0000-%';

-- 확인: 0이 보이면 모두 지워진 거예요.
select count(*) as 남은_예시_기록
from public.sent_orders
where id::text like '5eed0000-%';
