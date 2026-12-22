-- S20. 택배 금액과 수수료율 (docs/decisions.md D29)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 보낸 주문마다 금액(정수 원)을 함께 저장하고, 설정에 수수료율(%)을 한 칸 저장해요.
-- 로그인한 농장주만 자기 것을 보고, 외부로 보내지 않고, 약 5년 보관해요 (2026-12-22 확인).
-- 5년이 지난 기록 정리는 S14-2에서 만들어요.

begin;

-- 1) 보낸 주문의 금액. 비워 둘 수 있어요.
alter table public.sent_orders
  add column sale_amount integer
  check (sale_amount is null or (sale_amount >= 0 and sale_amount <= 10000000));

-- 금액 칸만 고칠 수 있게 열어 줘요.
grant update (sale_amount) on public.sent_orders to authenticated;

-- 2) 한 번 보낸 묶음을 저장할 때 금액(amount)도 함께 저장해요. (이름·인자는 그대로)
create or replace function public.save_sent_orders(p_batch_id uuid, p_sent_at timestamptz, p_orders jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item jsonb;
  new_id uuid;
begin
  for item in select * from jsonb_array_elements(p_orders)
  loop
    insert into public.sent_orders
      (id, batch_id, recipient_name, phone, address, postcode, weight, sender_name, sale_amount, sent_at)
    values (
      (item ->> 'id')::uuid,
      p_batch_id,
      nullif(item ->> 'name', ''),
      nullif(item ->> 'phone', ''),
      nullif(item ->> 'address', ''),
      nullif(item ->> 'postcode', ''),
      nullif(item ->> 'weight', ''),
      nullif(item ->> 'sender', ''),
      nullif(item ->> 'amount', '')::integer,
      p_sent_at
    )
    on conflict (id) do nothing
    returning id into new_id;

    if new_id is not null and coalesce(item ->> 'original', '') <> '' then
      insert into public.order_originals (order_id, original_text)
      values (new_id, item ->> 'original');
    end if;
  end loop;
end;
$$;

revoke execute on function public.save_sent_orders(uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.save_sent_orders(uuid, timestamptz, jsonb) to authenticated;

-- 3) 농장 설정: 수수료율(%). 로그인한 사람마다 한 줄이에요.
create table public.farm_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  fee_percent numeric(5, 2) not null default 12
    check (fee_percent >= 0 and fee_percent <= 100)
);

alter table public.farm_settings enable row level security;

revoke all on public.farm_settings from anon, authenticated;
grant select, insert, update on public.farm_settings to authenticated;

create policy "own farm_settings select" on public.farm_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own farm_settings insert" on public.farm_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own farm_settings update" on public.farm_settings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
