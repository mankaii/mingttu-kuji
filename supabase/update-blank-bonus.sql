-- 꽝 10장 모으면 쿠지권 1장: SQL Editor에서 한 번 실행
create or replace function draw_ticket(p_slot int) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_prize int; v_no int; v_last boolean; v_grade text; v_blank int := 0; v_bonus boolean := false;
begin
  perform pg_advisory_xact_lock(4242);
  if ticket_balance() <= 0 then
    raise exception 'NO_TICKET';
  end if;
  select prize_id into v_prize from slots where slot = p_slot and opened_at is null for update;
  if not found then
    raise exception 'ALREADY_OPENED';
  end if;
  update slots set opened_at = now() where slot = p_slot;
  select count(*) + 1 into v_no from draws;
  select not exists (select 1 from slots where opened_at is null) into v_last;
  insert into draws (slot, prize_id, draw_no, last_one) values (p_slot, v_prize, v_no, v_last);
  -- 꽝 10장 모으면 쿠지권 1장
  select grade into v_grade from prizes where id = v_prize;
  if v_grade like '꽝%' then
    select count(*) into v_blank from draws d join prizes p on p.id = d.prize_id where p.grade like '꽝%';
    if v_blank > 0 and v_blank % 10 = 0 then
      insert into grants (kind, tickets, reason, key)
      values ('blank10', 1, '꽝 ' || v_blank || '장 모음 보너스', 'blank10:' || v_blank)
      on conflict (key) do nothing;
      v_bonus := true;
    end if;
  end if;
  return json_build_object('slot', p_slot, 'prize_id', v_prize, 'draw_no', v_no, 'last_one', v_last, 'blank_count', v_blank, 'bonus', v_bonus);
end $$;
