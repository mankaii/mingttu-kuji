-- ---------- 테이블 권한 (새 Supabase 프로젝트는 자동으로 안 열어줌) ----------
-- 실제로 누가 무엇을 할 수 있는지는 위의 RLS 정책이 막음
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert on requests to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
