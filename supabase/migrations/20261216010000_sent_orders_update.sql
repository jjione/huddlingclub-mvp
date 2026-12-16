-- 보낸 기록 수정 (docs/decisions.md D15)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.

begin;

-- 주문 내용 칸만 고칠 수 있어요. 주인(user_id)과 보낸 날짜(sent_at)는 못 바꿔요.
grant update (recipient_name, phone, address, postcode, weight, sender_name)
  on public.sent_orders to authenticated;

create policy "own sent_orders update" on public.sent_orders
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
