-- S7. 보낸 주문 기록 (docs/decisions.md D2, D3, D10)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 보관 기간이 지난 것을 지우는 작업은 S14에서 만들어요.

begin;

-- 보낸 주문의 정리된 데이터 (약 2년 보관). 읽지 못한 칸은 비워 둬요.
create table public.sent_orders (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  batch_id uuid not null,
  recipient_name text,
  phone text,
  address text,
  postcode text,
  weight text,
  sender_name text,
  sent_at timestamptz not null default now()
);

create index sent_orders_user_sent_at on public.sent_orders (user_id, sent_at desc);

-- 고객이 보낸 원문 (30일 보관). 주문을 지우면 함께 지워져요.
create table public.order_originals (
  order_id uuid primary key references public.sent_orders (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  original_text text not null,
  created_at timestamptz not null default now()
);

-- 권한: 로그인한 사람은 자기 기록만 보고, 추가하고, 지울 수 있어요.
alter table public.sent_orders enable row level security;
alter table public.order_originals enable row level security;

revoke all on public.sent_orders, public.order_originals from anon, authenticated;
grant select, insert, delete on public.sent_orders, public.order_originals to authenticated;

create policy "own sent_orders select" on public.sent_orders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own sent_orders insert" on public.sent_orders
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own sent_orders delete" on public.sent_orders
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own order_originals select" on public.order_originals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own order_originals insert" on public.order_originals
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sent_orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );
create policy "own order_originals delete" on public.order_originals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 한 번 보낸 묶음을 한꺼번에 저장해요. 중간에 실패하면 아무것도 남지 않고,
-- 같은 주문을 다시 저장해도 두 번 들어가지 않아요.
create function public.save_sent_orders(p_batch_id uuid, p_sent_at timestamptz, p_orders jsonb)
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
      (id, batch_id, recipient_name, phone, address, postcode, weight, sender_name, sent_at)
    values (
      (item ->> 'id')::uuid,
      p_batch_id,
      nullif(item ->> 'name', ''),
      nullif(item ->> 'phone', ''),
      nullif(item ->> 'address', ''),
      nullif(item ->> 'postcode', ''),
      nullif(item ->> 'weight', ''),
      nullif(item ->> 'sender', ''),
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

commit;
