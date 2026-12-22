-- 팩 규격을 매장마다 따로 두기 (docs/decisions.md D22 변경)
-- Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행해요.
-- 지금 있는 공통 규격(예: 300g, 500g)은 매장마다 복사해서 넣어요.
-- 지난 납품 기록(deliveries)은 건드리지 않아요 (D21).

begin;

alter table public.pack_sizes
  add column store_id uuid references public.stores (id) on delete cascade;

-- 옛 규칙("같은 사용자에 같은 무게는 하나")을 먼저 풀어요. 매장마다 복사하면 같은 무게가 여러 줄이 되기 때문이에요.
alter table public.pack_sizes drop constraint pack_sizes_user_id_grams_key;

-- 공통 규격을 매장마다 복사
insert into public.pack_sizes (user_id, store_id, grams)
select s.user_id, s.id, p.grams
from public.stores s
join public.pack_sizes p on p.user_id = s.user_id and p.store_id is null;

-- 예전 공통 규격 줄은 지워요
delete from public.pack_sizes where store_id is null;

alter table public.pack_sizes alter column store_id set not null;

-- 같은 매장에서 같은 무게는 한 번만
alter table public.pack_sizes
  add constraint pack_sizes_store_id_grams_key unique (store_id, grams);

-- 자기 매장에만 규격을 넣을 수 있게 막아요 (stores의 권한 규칙이 여기에도 적용돼요).
drop policy "own pack_sizes insert" on public.pack_sizes;
create policy "own pack_sizes insert" on public.pack_sizes
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and store_id in (select id from public.stores)
  );

-- 매장과 첫 규격을 한 번에 만들어요. 무게를 비우면(null) 매장만 만들어요.
create function public.add_store(p_name text, p_grams integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.stores (name) values (p_name) returning id into v_id;
  if p_grams is not null then
    insert into public.pack_sizes (store_id, grams) values (v_id, p_grams);
  end if;
end;
$$;

revoke execute on function public.add_store(text, integer) from public, anon;
grant execute on function public.add_store(text, integer) to authenticated;

commit;
