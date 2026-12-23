-- 택배비·수수료율의 기간별 값 (docs/decisions.md D29)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- "어느 날부터 얼마"인 짧은 목록만 저장해요. 첫 날짜보다 앞은 처음 값(4,000원 / 설정의 수수료율)이에요.
-- 로그인한 농장주만 자기 것을 보고, 외부로 보내지 않아요.

begin;

create table public.farm_rates (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('fee', 'shipping')),
  start_date date not null,
  value numeric(8, 2) not null,
  primary key (user_id, kind, start_date),
  check (
    value >= 0
    and ((kind = 'fee' and value <= 100) or (kind = 'shipping' and value <= 100000))
  )
);

alter table public.farm_rates enable row level security;

revoke all on public.farm_rates from anon, authenticated;
grant select, insert, delete on public.farm_rates to authenticated;

create policy "own farm_rates select" on public.farm_rates
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own farm_rates insert" on public.farm_rates
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own farm_rates delete" on public.farm_rates
  for delete to authenticated using ((select auth.uid()) = user_id);

-- p_start부터 p_end까지(비우면 계속) p_value를 써요. 그 밖의 날은 그대로예요.
create function public.set_farm_rate(
  p_kind text, p_start date, p_end date, p_value numeric
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  after_value numeric;
begin
  if p_end is null then
    delete from public.farm_rates
    where user_id = (select auth.uid()) and kind = p_kind and start_date >= p_start;
  else
    if p_end < p_start then
      raise exception 'end before start';
    end if;

    -- 끝일 다음 날에 원래 쓰던 값
    select value into after_value
    from public.farm_rates
    where user_id = (select auth.uid()) and kind = p_kind and start_date <= p_end + 1
    order by start_date desc
    limit 1;

    if after_value is null then
      if p_kind = 'fee' then
        select fee_percent into after_value
        from public.farm_settings
        where user_id = (select auth.uid());
        after_value := coalesce(after_value, 12);
      else
        after_value := 4000;
      end if;
    end if;

    delete from public.farm_rates
    where user_id = (select auth.uid()) and kind = p_kind
      and start_date between p_start and p_end + 1;

    insert into public.farm_rates (kind, start_date, value)
    values (p_kind, p_end + 1, after_value);
  end if;

  insert into public.farm_rates (kind, start_date, value)
  values (p_kind, p_start, p_value);
end;
$$;

revoke execute on function public.set_farm_rate(text, date, date, numeric) from public, anon;
grant execute on function public.set_farm_rate(text, date, date, numeric) to authenticated;

commit;
