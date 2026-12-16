-- 키스크린 확인용 예시 발송 기록 10건. 모두 가짜 정보예요.
-- Supabase의 SQL Editor에 전체를 붙여넣고 실행해요. 다시 실행해도 10건 그대로이고,
-- 날짜는 실행한 날을 기준으로 다시 잡혀요.
-- 지울 때는 seed_example_delete.sql을 실행해요. (id가 '5eed0000-'로 시작하는 것만)

begin;

do $$
declare
  owner_id uuid;
begin
  -- 농장주 계정 하나에만 넣어요. 계정이 여러 개면 아무것도 넣지 않고 멈춰요.
  if (select count(*) from auth.users) <> 1 then
    raise exception '계정이 1개가 아니어서 멈췄어요. 넣을 계정을 정해 주세요.';
  end if;
  select id into owner_id from auth.users;

  delete from public.sent_orders
  where user_id = owner_id and id::text like '5eed0000-%';

  with seed (n, days_ago, clock, name, phone, address, postcode, weight, sender, original) as (
    values
      -- 오늘 3건
      (1, 0, '09:10', '김예시', '010-0000-1001', '서울특별시 중구 세종대로 110', '04524', '2kg', null,
       E'김예시\n010-0000-1001\n서울특별시 중구 세종대로 110\n2kg'),
      (2, 0, '09:10', '박예시', '010-0000-1003', '경기도 수원시 팔달구 효원로 241', '16490', '1kg', '최예시',
       E'박예시 01000001003\n경기도 수원시 팔달구 효원로 241\n1키로\n보내는 사람: 최예시'),
      (3, 0, '09:10', '정예시', '010-0000-1005', '부산광역시 연제구 중앙대로 1001', '47545', '3kg', null,
       E'안녕하세요 블루베리 3키로 부탁드려요\n정예시\n010 0000 1005\n부산광역시 연제구 중앙대로 1001'),
      -- 어제 2건
      (4, 1, '17:30', '이예시', '010-0000-1002', '대전광역시 서구 둔산로 100', '35242', '2kg', null,
       E'이예시\n010-0000-1002\n대전광역시 서구 둔산로 100\n2kg'),
      (5, 1, '17:30', '한예시', '010-0000-1006', '광주광역시 서구 내방로 111', '61945', '5kg', null,
       E'한예시/010-0000-1006/광주광역시 서구 내방로 111/5kg'),
      -- 4일 전 2건 (김예시 두 번째)
      (6, 4, '16:00', '김예시', '010-0000-1001', '서울특별시 중구 세종대로 110', '04524', '1kg', null,
       E'지난번 주소로 1키로 더 보내 주세요\n김예시 010-0000-1001\n서울특별시 중구 세종대로 110'),
      (7, 4, '16:00', '강예시', '010-0000-1007', '대구광역시 중구 공평로 88', '41911', '2kg', null,
       E'강예시\n010-0000-1007\n대구광역시 중구 공평로 88\n2kg 감사합니다'),
      -- 12일 전 1건 (이예시 두 번째)
      (8, 12, '18:20', '이예시', '010-0000-1002', '대전광역시 서구 둔산로 100', '35242', '3kg', null,
       E'이예시 010-0000-1002\n대전광역시 서구 둔산로 100\n3kg'),
      -- 28일 전 2건 (김예시 세 번째). 원문 보관 30일 안쪽이에요.
      (9, 28, '10:00', '김예시', '010-0000-1001', '서울특별시 중구 세종대로 110', '04524', '2kg', null,
       E'김예시\n010-0000-1001\n서울특별시 중구 세종대로 110\n블루베리 2kg 주문합니다'),
      (10, 28, '10:00', '최예시', '010-0000-1004', '울산광역시 남구 중앙로 201', '44675', '2kg', null,
       E'최예시\n010-0000-1004\n울산광역시 남구 중앙로 201\n2kg')
  ),
  dated as (
    select
      seed.*,
      ('5eed0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid as id,
      -- 같은 날 보낸 것은 한 묶음이에요.
      ('5eedba7c-0000-4000-8000-' || lpad(days_ago::text, 12, '0'))::uuid as batch_id,
      (((now() at time zone 'Asia/Seoul')::date - days_ago) + clock::time)
        at time zone 'Asia/Seoul' as sent_at
    from seed
  ),
  orders as (
    insert into public.sent_orders
      (id, user_id, batch_id, recipient_name, phone, address, postcode, weight, sender_name, sent_at)
    select id, owner_id, batch_id, name, phone, address, postcode, weight, sender, sent_at
    from dated
  )
  insert into public.order_originals (order_id, user_id, original_text, created_at)
  select id, owner_id, original, sent_at
  from dated;
end;
$$;

commit;

-- 확인: 10줄이 보이면 성공이에요.
select
  (o.sent_at at time zone 'Asia/Seoul')::date as 발송날짜,
  o.recipient_name as 이름,
  o.phone as 연락처,
  o.weight as 무게,
  o.address as 주소,
  t.original_text as 메시지
from public.sent_orders o
left join public.order_originals t on t.order_id = o.id
where o.id::text like '5eed0000-%'
order by o.sent_at desc, o.id;
