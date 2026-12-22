-- S28. 그 밖의 양 (후숙·직접 배송·기타) (docs/decisions.md D26)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 날짜·종류·무게만 저장하고 금액은 저장하지 않아요. 5년이 지난 기록 정리는 S14-2에서 만들어요.

begin;

-- 하루에 종류마다 한 줄이에요. 종류는 세 가지로 정해져 있어요.
create table public.other_amounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount_date date not null,
  kind text not null check (kind in ('후숙', '직접 배송', '기타')),
  grams integer not null check (grams > 0 and grams <= 1000000),
  created_at timestamptz not null default now(),
  unique (user_id, amount_date, kind)
);

alter table public.other_amounts enable row level security;

revoke all on public.other_amounts from anon, authenticated;
grant select, insert, delete on public.other_amounts to authenticated;
grant update (grams) on public.other_amounts to authenticated;

create policy "own other_amounts select" on public.other_amounts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own other_amounts insert" on public.other_amounts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own other_amounts update" on public.other_amounts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own other_amounts delete" on public.other_amounts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 한 칸(날짜+종류)의 무게를 정해요. 0이면 그 칸을 지워요.
create function public.set_other_amount(p_day date, p_kind text, p_grams integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_grams <= 0 then
    delete from public.other_amounts
    where user_id = (select auth.uid())
      and amount_date = p_day
      and kind = p_kind;
  else
    insert into public.other_amounts (amount_date, kind, grams)
    values (p_day, p_kind, p_grams)
    on conflict (user_id, amount_date, kind)
    do update set grams = excluded.grams;
  end if;
end;
$$;

revoke execute on function public.set_other_amount(date, text, integer) from public, anon;
grant execute on function public.set_other_amount(date, text, integer) to authenticated;

commit;
