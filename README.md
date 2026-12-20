# 밍뚜쿠지

공부 1시간마다 쿠지권 1장. 열품타 캡처로 인증하면 관리자가 승인하고, 쿠지권으로 1000장 판에서 한 장씩 오픈하는 사이트입니다.

- `index.html`: 여자친구용 화면 (쿠지 / 공부 인증 / 이벤트 / 보관함)
- `admin.html`: 관리자 화면 (승인 / 판·상품 / 이벤트·규칙 / 깜짝 선물 / 기록)
- `supabase/schema.sql`: DB 만드는 SQL
- `config.js`: Supabase 주소와 키 넣는 곳

`config.js`가 비어 있으면 **데모 모드**로 동작합니다. 이때는 그 브라우저에만 저장되니까, 셋업하기 전에 흐름을 미리 테스트해볼 때 쓰면 됩니다.

---

## 셋업 (처음 한 번, 20분 정도)

### 1. Supabase 프로젝트 만들기 (무료)
1. https://supabase.com 에서 GitHub 계정으로 가입
2. **New project** → 이름 `mingttu-kuji`, Region은 **Northeast Asia (Seoul)**, DB 비밀번호는 아무거나 길게 정해서 저장
3. 프로젝트가 만들어질 때까지 1~2분 기다리기

### 2. DB 만들기
1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. `supabase/schema.sql` 내용을 통째로 붙여넣고 **Run**
3. 마지막에 `Success` 나오면 끝 (다시 실행해도 괜찮게 짜여 있음)

### 3. 관리자 계정 만들기
1. 왼쪽 **Authentication → Users → Add user → Create new user**
2. 내 이메일과 비밀번호 입력, **Auto Confirm User** 체크하고 만들기
3. 다시 **SQL Editor**에서 이메일만 바꿔서 실행:
   ```sql
   insert into admins (uid) select id from auth.users where email = '내이메일@example.com';
   ```
4. **Authentication → Sign In / Providers**에서 **Allow new users to sign up**을 끄기
   (다른 사람이 계정을 만들 수 없게 막는 것. 꺼도 내 계정 로그인은 됨)

### 4. config.js 채우기
1. **Project Settings → API Keys** (또는 **API**)
2. **Project URL**과 **anon public** 키를 복사
   (화면에 `publishable` 키(`sb_publishable_...`)만 보이면 그걸 넣어도 됩니다)
3. `config.js`에 붙여넣기:
   ```js
   window.KUJI_CONFIG = {
     supabaseUrl: "https://xxxx.supabase.co",
     supabaseAnonKey: "eyJ..."
   };
   ```
   이 키는 공개용이라 깃허브에 올라가도 괜찮습니다. 쓰기 권한은 DB 정책으로 막혀 있어요.
   **service_role / secret 키는 절대 넣지 마세요.**

### 5. GitHub Pages에 올리기
1. GitHub에서 **New repository** → 이름 예: `mingttu-kuji` → **Public** → Create
2. **Add file → Upload files**로 이 폴더 안의 파일을 전부 드래그해서 올리기
   (`index.html`이 저장소 맨 위에 있어야 함, `assets`, `supabase` 폴더 포함)
3. 저장소 **Settings → Pages** → Source: **Deploy from a branch**, Branch: **main / (root)** → Save
4. 1~2분 뒤 `https://내아이디.github.io/mingttu-kuji/` 로 접속됨

### 6. 첫 세팅
**빠른 방법**: SQL Editor에 `supabase/setup-default.sql`을 붙여넣고 Run 하면 추천 상품 1000장, 판 섞기, 규칙, 라스트원상이 한 번에 들어가요. (테스트 기록도 같이 지워짐)

**직접 하는 방법**
1. `https://내아이디.github.io/mingttu-kuji/admin.html` 접속 → 로그인
2. **판·상품** 탭: **추천 상품 1000장 불러오기** 또는 직접 수정 → **상품 저장** → **판 만들기**
3. **이벤트·규칙** 탭: 시험 날짜(D-day), 하루 목표, 보상 등 확인 → **규칙 저장**
4. 여자친구한테는 `https://내아이디.github.io/mingttu-kuji/` 링크만 보내기
   (admin.html은 로그인해야 쓸 수 있지만 굳이 알려줄 필요 없음)

---

## 쓰는 법

**여자친구**
1. 공부 인증 탭에서 열품타 캡처 올리기 → 시간이 자동으로 채워짐 (틀리면 직접 수정) → 인증 보내기
2. 승인되면 쿠지권이 들어오고, 쿠지 탭에서 한 장 골라 화살표를 밀어서 오픈
3. 승인된 날마다 이벤트 탭에서 인증 룰렛 1회

**나 (관리자)**
1. 승인 탭에서 캡처 확인 → 필요하면 **사진에서 시간 읽기** → 아래 "승인하면 지급" 미리보기 확인 → 승인
2. 날짜 순서대로 승인해야 연속 공부 보상이 정확하게 계산됨
3. 기록 탭에서 당첨 상품 전달하면 체크 → 여자친구 보관함에 "받음"으로 바뀜
4. 깜짝 선물 탭에서 쿠지권 + 편지 보내면, 여자친구가 다음에 접속할 때 편지가 팝업으로 뜸

## 쿠지권 규칙 (전부 관리자 화면에서 수정 가능)

| 항목 | 기본값 |
|---|---|
| 공부 시간 | 1시간당 1장, 남는 분은 다음 인증으로 이월 |
| 배수 이벤트 | 기간 동안 인증한 공부 시간 x1.5 / x2 / x3 |
| 하루 목표 | 하루 8시간 인증하면 +1 |
| 주간 미션 | 월~일 합계 40시간이면 +3 |
| 연속 공부 | 3일 +1, 7일 +3, 14일 +5, 21일 +7, 30일 +10, 50일 +15, 100일 +30 |
| 누적 시간 | 10h +2, 30h +3, 50h +5, 100h +10 … 1000h +50 |
| 인증 룰렛 | 승인된 날마다 1회: 꽝 55%, +1 35%, +2 8%, +5 2% |

## 알아둘 점
- **Supabase 무료 플랜**은 7일 동안 아무도 안 쓰면 프로젝트가 일시정지돼요. 매일 쓰면 괜찮고, 멈췄으면 대시보드에서 Restore 누르면 됩니다.
- 스크린샷은 1400px JPG로 줄여서 저장해요. 무료 저장공간 1GB면 수천 장은 충분합니다.
- 링크를 아는 사람은 누구나 인증을 *올릴* 수는 있지만, 쿠지권은 관리자가 승인해야만 나가요.
- 뽑기 결과는 서버에서 정해지고, 판 배치(어느 칸에 뭐가 있는지)는 여자친구 화면에서 볼 수 없어요.
- 사진에서 시간 읽기(OCR)는 브라우저 안에서 무료로 돌아가요. 캡처에서 `05:32:10`처럼 생긴 시간 중 가장 큰 값을 읽습니다. 틀릴 수 있으니 승인 전에 한 번 보세요.
