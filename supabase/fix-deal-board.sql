create or replace function deal_board(p_force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  if exists (select 1 from draws) and not p_force then
    raise exception 'HAS_DRAWS';
  end if;
  delete from draws where true;
  delete from slots where true;
  insert into slots (slot, prize_id)
  select row_number() over (order by random()), p.id
  from prizes p, generate_series(1, p.total);
  select count(*) into n from slots;
  return n;
end $$;
