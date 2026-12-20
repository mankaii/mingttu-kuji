-- =====================================================================
-- 밍뚜쿠지 기본 세팅 (SQL Editor에 붙여넣고 Run, schema.sql 실행 후)
-- 상품 200장 + 꽝 800장 · 판 1000장 섞기 · 규칙 · 라스트원상 8개를 한 번에 넣음
-- 주의: 테스트로 만든 인증·쿠지권·뽑기 기록도 전부 지우고 새로 시작함
-- =====================================================================
begin;
delete from draws where true; delete from slots where true; delete from spins where true;
delete from grants where true; delete from requests where true; delete from events where true; delete from prizes where true;

insert into prizes (grade, name, total, sort) values
('1등', '놀이공원 가기 (에버랜드)', 1, 0),
('1등', '놀이공원 가기 (롯데월드)', 1, 1),
('1등', '놀이공원 가기 (경주월드)', 1, 2),
('2등', '콘서트 가기', 1, 3),
('2등', '원하는 거 5만원짜리 사주기', 1, 4),
('3등', '유지성이 원하는 밍뚜 피규어 팔아버리기', 5, 5),
('4등', '모바일 가챠 10회권', 5, 6),
('5등', '밍뚜의 누드사진 보내주기', 5, 7),
('5등', '협곡 듀오하기', 10, 8),
('6등', '손편지 써주기', 5, 9),
('7등', '무조건 사과권', 20, 10),
('8등', '유지성 먹고 싶을 때 배달 시켜주기', 30, 11),
('9등', '밍뚜 운동 가기', 45, 12),
('10등', '내 셀카 보내주기', 10, 13),
('10등', '칭찬 카톡으로 보내기', 10, 14),
('10등', '5분 안에 되는 부탁 하나 들어주기', 10, 15),
('10등', '전화권', 10, 16),
('10등', '노래 한 소절 불러주기', 10, 17),
('10등', '1시간 동안 존댓말 해주기', 10, 18),
('10등', '영상통화 하기', 10, 19),
('꽝', '아쉽지만 꽝! 꽝 10장 모으면 쿠지권 1장', 800, 20);

insert into slots (slot, prize_id)
select row_number() over (order by random()), p.id
from prizes p, generate_series(1, p.total);

insert into settings (id, data) values (1, '{"title":"밍뚜쿠지","welcome":"밍뚜 오늘도 공부 화이팅!","examName":"공무원 시험","examDate":"","perHour":1,"boardSize":1000,"lastOnes":[{"at":100,"name":"치킨 + 디저트"},{"at":250,"name":"원하는 선물 택배로 보내주기"},{"at":350,"name":"공부 응원 꾸러미 택배 (간식·문구·영양제)"},{"at":500,"name":"깜짝 이벤트 (밍뚜의 비밀)"},{"at":600,"name":"유지성이 가자는 곳 어디든 데이트 (놀이공원 등)"},{"at":750,"name":"하루 소원권 (뭐든지 들어주기)"},{"at":850,"name":"커플 아이템 맞추기"},{"at":1000,"name":"해외여행 가기"}],"blankEvery":10,"bonus":{"first":3,"bestDay":1,"weekend":{"min":360,"t":1},"bigDay":{"min":600,"t":2},"monthly":{"min":9600,"t":10},"ddays":[100,50,30,7],"ddayT":3},"milestones":[{"h":10,"t":2},{"h":30,"t":3},{"h":50,"t":5},{"h":100,"t":10},{"h":200,"t":15},{"h":300,"t":20},{"h":500,"t":30},{"h":700,"t":40},{"h":1000,"t":50}],"streaks":[{"d":3,"t":1},{"d":7,"t":3},{"d":14,"t":5},{"d":21,"t":7},{"d":30,"t":10},{"d":50,"t":15},{"d":100,"t":30}],"dailyGoal":{"min":480,"t":1},"weeklyGoal":{"min":2400,"t":3},"spin":[{"label":"꽝","tickets":0,"weight":55},{"label":"+1장","tickets":1,"weight":35},{"label":"+2장","tickets":2,"weight":8},{"label":"+5장","tickets":5,"weight":2}]}'::jsonb)
on conflict (id) do update set data = excluded.data;
commit;

select (select count(*) from slots) as 판_장수,
       (select coalesce(sum(total),0) from prizes where grade not like '꽝%') as 상품_장수,
       (select coalesce(sum(total),0) from prizes where grade like '꽝%') as 꽝_장수;
