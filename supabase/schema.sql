-- =====================================================================
-- 밍뚜쿠지 DB 스키마 (Supabase SQL Editor에 통째로 붙여넣고 Run)
-- 다시 실행해도 안전하게 작성됨 (if not exists / or replace)
-- =====================================================================

-- ---------- 테이블 ----------
create table if not exists admins (
  uid uuid primary key
);

create table if not exists prizes (
  id     serial primary key,
  grade  text not null,              -- 'A', 'B' ...
  name   text not null default '',
  total  int  not null default 0 check (total >= 0),
  sort   int  not null default 0
);

create table if not exists settings (
  id   int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb
);

-- 판: 어떤 칸에 어떤 상품이 들어있는지 (여자친구 쪽에서는 못 읽음)
create table if not exists slots (
  slot      int primary key,
  prize_id  int references prizes(id) on delete set null,
  opened_at timestamptz
);

create table if not exists requests (
  id               bigserial primary key,
  image_path       text,
  study_date       date not null,
  claimed_minutes  int  not null default 0 check (claimed_minutes between 0 and 1440),
  note             text default '',
  status           text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_minutes int,
  admin_note       text default '',
  created_at       timestamptz not null default now(),
  decided_at       timestamptz
);

create table if not exists grants (
  id          bigserial primary key,
  kind        text not null,          -- study | multiplier | milestone | streak | daily | weekly | spin | bonus
  tickets     int  not null default 0,
  hours       int  not null default 0, -- 시간당 지급에 쓴 시간 (이월 분 계산용)
  minutes     int  not null default 0, -- 승인된 공부 시간(분)
  study_date  date,
  request_id  bigint references requests(id) on delete set null,
  reason      text default '',
  message     text default '',
  key         text unique,            -- 같은 보상 중복 지급 방지
  created_at  timestamptz not null default now()
);

create table if not exists draws (
  id         bigserial primary key,
  slot       int unique not null,
  prize_id   int references prizes(id) on delete set null,
  draw_no    int not null,
  last_one   boolean not null default false,
  delivered  boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id      serial primary key,
  title   text not null,
  mult    numeric not null default 2,
  starts  date not null,
  ends    date not null,
  message text default '',
  created_at timestamptz not null default now()
);

create table if not exists spins (
  study_date date primary key,
  result     text not null,
  tickets    int  not null default 0,
  created_at timestamptz not null default now()
);

insert into settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ---------- 권한 ----------
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where uid = auth.uid());
$$;

alter table admins   enable row level security;
alter table prizes   enable row level security;
alter table settings enable row level security;
alter table slots    enable row level security;
alter table requests enable row level security;
alter table grants   enable row level security;
alter table draws    enable row level security;
alter table events   enable row level security;
alter table spins    enable row level security;

do $$
declare t text;
begin
  -- 모두 읽기 가능 (slots, admins 제외), 관리자만 쓰기
  foreach t in array array['prizes','settings','requests','grants','draws','events','spins'] loop
    execute format('drop policy if exists "%1$s_read" on %1$I', t);
    execute format('create policy "%1$s_read" on %1$I for select using (true)', t);
  end loop;
  foreach t in array array['prizes','settings','slots','requests','grants','draws','events','spins','admins'] loop
    execute format('drop policy if exists "%1$s_admin" on %1$I', t);
    execute format('create policy "%1$s_admin" on %1$I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- 여자친구(로그인 없음)는 '대기중' 인증 요청만 올릴 수 있음
drop policy if exists "requests_insert" on requests;
create policy "requests_insert" on requests for insert to anon, authenticated
  with check (status = 'pending' and approved_minutes is null);

-- ---------- 테이블 권한 (새 Supabase 프로젝트는 자동으로 안 열어줌) ----------
-- 실제로 누가 무엇을 할 수 있는지는 위의 RLS 정책이 막음
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert on requests to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------- 함수 ----------
create or replace function ticket_balance() returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(tickets) from grants), 0)::int - (select count(*) from draws)::int;
$$;

-- 쿠지 한 장 뽑기 (서버에서 잔여 쿠지권·중복 확인)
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

-- 공부 인증 승인된 날마다 룰렛 1회
create or replace function daily_spin(p_date date) returns json
language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb; opts jsonb; o jsonb; total numeric := 0; r numeric; acc numeric := 0;
  v_label text := '꽝'; v_tickets int := 0;
begin
  perform pg_advisory_xact_lock(4243);
  if not exists (select 1 from requests where study_date = p_date and status = 'approved') then
    raise exception 'NOT_APPROVED';
  end if;
  if exists (select 1 from spins where study_date = p_date) then
    raise exception 'ALREADY_SPUN';
  end if;
  select data into cfg from settings where id = 1;
  opts := coalesce(cfg->'spin', '[{"label":"꽝","tickets":0,"weight":55},{"label":"+1장","tickets":1,"weight":35},{"label":"+2장","tickets":2,"weight":8},{"label":"+5장","tickets":5,"weight":2}]'::jsonb);
  for o in select * from jsonb_array_elements(opts) loop
    total := total + greatest(coalesce((o->>'weight')::numeric, 0), 0);
  end loop;
  r := random() * total;
  for o in select * from jsonb_array_elements(opts) loop
    acc := acc + greatest(coalesce((o->>'weight')::numeric, 0), 0);
    if r < acc then
      v_label := o->>'label'; v_tickets := coalesce((o->>'tickets')::int, 0);
      exit;
    end if;
  end loop;
  insert into spins (study_date, result, tickets) values (p_date, v_label, v_tickets);
  if v_tickets > 0 then
    insert into grants (kind, tickets, study_date, reason, key)
    values ('spin', v_tickets, p_date, '인증 룰렛 ' || v_label, 'spin:' || p_date);
  end if;
  return json_build_object('label', v_label, 'tickets', v_tickets);
end $$;

-- 판 섞기 (관리자). p_force=true면 뽑은 기록까지 지우고 새 판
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

grant execute on function ticket_balance() to anon, authenticated;
grant execute on function draw_ticket(int) to anon, authenticated;
grant execute on function daily_spin(date) to anon, authenticated;
grant execute on function deal_board(boolean) to authenticated;
revoke execute on function deal_board(boolean) from anon;

-- ---------- 인증 스크린샷 저장소 ----------
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', true)
on conflict (id) do nothing;

drop policy if exists "proofs_upload" on storage.objects;
create policy "proofs_upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'proofs');
drop policy if exists "proofs_read" on storage.objects;
create policy "proofs_read" on storage.objects for select using (bucket_id = 'proofs');
drop policy if exists "proofs_admin_delete" on storage.objects;
create policy "proofs_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and is_admin());

-- =====================================================================
-- 마지막 단계: 관리자 계정 등록 (README 4단계 참고)
-- Authentication > Users 에서 내 계정을 만든 뒤, 아래 이메일을 바꿔서 실행
-- insert into admins (uid) select id from auth.users where email = '내이메일@example.com';
-- =====================================================================
