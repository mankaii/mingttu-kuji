-- =====================================================================
-- 밍뚜쿠지 기본 세팅 (SQL Editor에 붙여넣고 Run, schema.sql 실행 후)
-- 상품 24종(꽝 800장 포함) · 판 1000장 섞기 · 규칙 · 라스트원상 8개를 한 번에 넣음
-- 주의: 테스트로 만든 인증·쿠지권·뽑기 기록도 전부 지우고 새로 시작함
-- =====================================================================
begin;
delete from draws where true; delete from slots where true; delete from spins where true;
delete from grants where true; delete from requests where true; delete from events where true; delete from prizes where true;

insert into prizes (grade, name, total, sort) values
('SSS', '갖고 싶은 거 하나 사주기 (20만원까지)', 2, 0),
('S', '시험 끝나면 1박 2일 여행 (계획·결제 전부 내가)', 1, 1),
('S', '데이트 하루 풀코스 (코스·결제 전부 내가)', 2, 2),
('A', '원하는 선물 택배로 보내주기 (5만원까지)', 3, 3),
('A', '네가 고른 맛집 데이트 (결제 내가)', 2, 4),
('B', '먹고 싶은 거 배달 시켜주기 (메뉴 아무거나)', 8, 5),
('B', '치킨 한 마리 쏘기', 4, 6),
('C', '카페 음료 + 디저트 기프티콘', 12, 7),
('C', '협곡 듀오 5판 (내 포지션 네가 정함)', 6, 8),
('C', '다음 데이트 메뉴·장소 결정권', 7, 9),
('D', '편의점 기프티콘 5천원', 15, 10),
('D', '같이 운동 가기 (종목·시간 네가 정함)', 10, 11),
('D', '협곡 1판 (내 챔프 네가 골라줌)', 15, 12),
('E', '원하는 시간에 영상통화 30분', 18, 13),
('E', '원하는 말 녹음해서 음성메시지', 12, 14),
('E', '네가 정한 포즈로 내 셀카 보내기', 10, 15),
('E', '대리 운동: 내가 대신 운동하고 인증 (스쿼트 100개 등)', 10, 16),
('F', '칭찬 10개 카톡으로 보내기', 15, 17),
('F', '5분 안에 되는 부탁 하나 들어주기', 12, 18),
('F', '"공부 끝났어" 하면 바로 전화', 12, 19),
('F', '노래 한 곡 불러서 녹음', 8, 20),
('F', '벌칙권: 하루 동안 나 존댓말 쓰기', 8, 21),
('F', '손편지 써서 사진 보내기', 8, 22),
('꽝', '아쉽지만 꽝! 다음 쿠지를 노려봐', 800, 23);

insert into slots (slot, prize_id)
select row_number() over (order by random()), p.id
from prizes p, generate_series(1, p.total);

insert into settings (id, data) values (1, '{"title":"밍뚜쿠지","welcome":"밍뚜 오늘도 공부 화이팅!","examName":"공무원 시험","examDate":"","perHour":1,"boardSize":1000,"lastOnes":[{"at":100,"name":"치킨 + 디저트 세트 쏘기"},{"at":250,"name":"원하는 선물 택배로 보내주기 (5만원까지)"},{"at":350,"name":"네가 하자는 거 하루 종일 다 하기 (협곡·운동·통화)"},{"at":500,"name":"반환점 기념 데이트 풀코스 + 꽃다발"},{"at":600,"name":"갖고 싶은 거 사주기 (10만원까지)"},{"at":750,"name":"하루 소원권 (하루 동안 뭐든 다 들어주기)"},{"at":850,"name":"커플 아이템 맞추기 (네가 고름)"},{"at":1000,"name":"합격 기념 데이트 풀코스 + 선물"}],"milestones":[{"h":10,"t":2},{"h":30,"t":3},{"h":50,"t":5},{"h":100,"t":10},{"h":200,"t":15},{"h":300,"t":20},{"h":500,"t":30},{"h":700,"t":40},{"h":1000,"t":50}],"streaks":[{"d":3,"t":1},{"d":7,"t":3},{"d":14,"t":5},{"d":21,"t":7},{"d":30,"t":10},{"d":50,"t":15},{"d":100,"t":30}],"dailyGoal":{"min":480,"t":1},"weeklyGoal":{"min":2400,"t":3},"spin":[{"label":"꽝","tickets":0,"weight":55},{"label":"+1장","tickets":1,"weight":35},{"label":"+2장","tickets":2,"weight":8},{"label":"+5장","tickets":5,"weight":2}]}'::jsonb)
on conflict (id) do update set data = excluded.data;
commit;

select (select count(*) from slots) as 판_장수, (select count(*) from prizes) as 상품_종류;
