/* 밍뚜쿠지 공용 코어: 백엔드(Supabase/데모), 날짜·계산 도우미 */
(function () {
  const CFG = window.KUJI_CONFIG || {};
  const DEMO = !CFG.supabaseUrl || !CFG.supabaseAnonKey;

  /* ---------- 기본값 ---------- */
  const DEFAULT_SETTINGS = {
    title: '밍뚜쿠지',
    welcome: '밍뚜 오늘도 공부 화이팅!',
    examName: '공무원 시험',
    examDate: '',
    perHour: 1,
    boardSize: 0,
    lastOne: '',
    lastOnes: [
      { at: 100, name: '치킨 + 디저트' },
      { at: 250, name: '원하는 선물 택배로 보내주기' },
      { at: 350, name: '공부 응원 꾸러미 택배 (간식·문구·영양제)' },
      { at: 500, name: '깜짝 이벤트 (밍뚜의 비밀)' },
      { at: 600, name: '유지성이 가자는 곳 어디든 데이트 (놀이공원 등)' },
      { at: 750, name: '하루 소원권 (뭐든지 들어주기)' },
      { at: 850, name: '커플 아이템 맞추기' },
      { at: 1000, name: '해외여행 가기' }
    ],
    blankEvery: 10,
    bonus: { first: 3, bestDay: 1, weekend: { min: 360, t: 1 }, bigDay: { min: 600, t: 2 }, monthly: { min: 9600, t: 10 }, ddays: [100, 50, 30, 7], ddayT: 3 },
    milestones: [{ h: 10, t: 2 }, { h: 30, t: 3 }, { h: 50, t: 5 }, { h: 100, t: 10 }, { h: 200, t: 15 }, { h: 300, t: 20 }, { h: 500, t: 30 }, { h: 700, t: 40 }, { h: 1000, t: 50 }],
    streaks: [{ d: 3, t: 1 }, { d: 7, t: 3 }, { d: 14, t: 5 }, { d: 21, t: 7 }, { d: 30, t: 10 }, { d: 50, t: 15 }, { d: 100, t: 30 }],
    dailyGoal: { min: 480, t: 1 },
    weeklyGoal: { min: 2400, t: 3 },
    spin: [{ label: '꽝', tickets: 0, weight: 55 }, { label: '+1장', tickets: 1, weight: 35 }, { label: '+2장', tickets: 2, weight: 8 }, { label: '+5장', tickets: 5, weight: 2 }]
  };
  const DEFAULT_PRIZES = [
    { grade: '1등', name: '놀이공원 가기 (에버랜드)', total: 1 },
    { grade: '1등', name: '놀이공원 가기 (롯데월드)', total: 1 },
    { grade: '1등', name: '놀이공원 가기 (경주월드)', total: 1 },
    { grade: '2등', name: '콘서트 가기', total: 1 },
    { grade: '2등', name: '원하는 거 5만원짜리 사주기', total: 1 },
    { grade: '3등', name: '유지성이 원하는 밍뚜 피규어 팔아버리기', total: 5 },
    { grade: '4등', name: '모바일 가챠 10회권', total: 5 },
    { grade: '5등', name: '밍뚜의 누드사진 보내주기', total: 5 },
    { grade: '5등', name: '협곡 듀오하기', total: 10 },
    { grade: '6등', name: '손편지 써주기', total: 5 },
    { grade: '7등', name: '무조건 사과권', total: 20 },
    { grade: '8등', name: '유지성 먹고 싶을 때 배달 시켜주기', total: 30 },
    { grade: '9등', name: '밍뚜 운동 가기', total: 45 },
    { grade: '10등', name: '내 셀카 보내주기', total: 10 },
    { grade: '10등', name: '칭찬 카톡으로 보내기', total: 10 },
    { grade: '10등', name: '5분 안에 되는 부탁 하나 들어주기', total: 10 },
    { grade: '10등', name: '전화권', total: 10 },
    { grade: '10등', name: '노래 한 소절 불러주기', total: 10 },
    { grade: '10등', name: '1시간 동안 존댓말 해주기', total: 10 },
    { grade: '10등', name: '영상통화 하기', total: 10 },
    { grade: '꽝', name: '아쉽지만 꽝! 꽝 10장 모으면 쿠지권 1장', total: 800 }
  ];

  /* ---------- 도우미 ---------- */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
  const weekStart = s => { const d = parseDay(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ymd(d); };
  const fmtMin = m => { m = Math.max(0, Math.round(m || 0)); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}시간 ${r}분` : `${h}시간`) : `${r}분`; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isBlankGrade = g => /^꽝/.test(String(g || ''));
  const gradeLabel = g => esc(String(g).replace(/상$/, ''));
  const gradeText = g => isBlankGrade(g) ? '꽝' : gradeLabel(g) + '상';
  const gradeRank = (prizes, id) => { const gs = [...new Set(prizes.map(p => p.grade))], p = prizes.find(x => x.id === id); return p ? gs.indexOf(p.grade) : -1; };
  const lastOneAt = (S, no) => (S.lastOnes || []).find(x => x.at === no) || null;
  const settingsOf = data => Object.assign({}, DEFAULT_SETTINGS, data.settings || {});

  const calc = {
    balance: d => d.grants.reduce((a, g) => a + (g.tickets || 0), 0) - d.draws.length,
    earned: d => d.grants.reduce((a, g) => a + (g.tickets || 0), 0),
    totalMinutes: d => d.grants.filter(g => g.kind === 'study').reduce((a, g) => a + (g.minutes || 0), 0),
    carry: d => calc.totalMinutes(d) - 60 * d.grants.filter(g => g.kind === 'study').reduce((a, g) => a + (g.hours || 0), 0),
    approvedDates: d => new Set(d.requests.filter(r => r.status === 'approved').map(r => r.study_date)),
    dayMinutes: (d, day) => d.requests.filter(r => r.status === 'approved' && r.study_date === day).reduce((a, r) => a + (r.approved_minutes || 0), 0),
    weekMinutes: (d, day) => { const ws = weekStart(day), we = addDays(ws, 6); return d.requests.filter(r => r.status === 'approved' && r.study_date >= ws && r.study_date <= we).reduce((a, r) => a + (r.approved_minutes || 0), 0); },
    runAt(dates, day) { if (!dates.has(day)) return { len: 0, start: day }; let s = day, len = 1; while (dates.has(addDays(s, -1))) { s = addDays(s, -1); len++; } return { len, start: s }; },
    currentStreak(d) { const ds = calc.approvedDates(d), t = today(); if (ds.has(t)) return calc.runAt(ds, t).len; const y = addDays(t, -1); return ds.has(y) ? calc.runAt(ds, y).len : 0; },
    activeEvent: (d, day) => (d.events || []).filter(e => e.starts <= day && day <= e.ends).sort((a, b) => b.mult - a.mult)[0] || null,
    remaining(d) { const used = {}; d.draws.forEach(x => used[x.prize_id] = (used[x.prize_id] || 0) + 1); return Object.fromEntries(d.prizes.map(p => [p.id, Math.max(0, p.total - (used[p.id] || 0))])); },
    /* 승인하면 지급될 쿠지권 계산 (관리자) */
    plan(d, req, minutes, day) {
      const S = settingsOf(d), keys = new Set(d.grants.map(g => g.key).filter(Boolean)), rows = [];
      minutes = Math.max(0, Math.round(minutes));
      const pool = calc.carry(d) + minutes, hours = Math.floor(pool / 60), base = hours * (S.perHour || 1);
      rows.push({ kind: 'study', tickets: base, hours, minutes, study_date: day, request_id: req.id, reason: `공부 ${fmtMin(minutes)} 인증`, key: `study:${req.id}` });
      const ev = calc.activeEvent(d, day);
      if (ev && base > 0) { const extra = Math.floor(base * (Number(ev.mult) - 1)); if (extra > 0) rows.push({ kind: 'multiplier', tickets: extra, study_date: day, request_id: req.id, reason: `${ev.title} x${ev.mult}`, key: `mult:${req.id}` }); }
      const tb = calc.totalMinutes(d), ta = tb + minutes;
      (S.milestones || []).forEach(m => { const k = `milestone:${m.h}`; if (tb < m.h * 60 && m.h * 60 <= ta && !keys.has(k)) rows.push({ kind: 'milestone', tickets: m.t, study_date: day, request_id: req.id, reason: `누적 ${m.h}시간 달성`, key: k }); });
      const g = S.dailyGoal; if (g && g.min > 0) { const b = calc.dayMinutes(d, day), k = `daily:${day}`; if (b < g.min && g.min <= b + minutes && !keys.has(k)) rows.push({ kind: 'daily', tickets: g.t, study_date: day, request_id: req.id, reason: `하루 ${fmtMin(g.min)} 목표 달성`, key: k }); }
      const w = S.weeklyGoal; if (w && w.min > 0) { const b = calc.weekMinutes(d, day), k = `weekly:${weekStart(day)}`; if (b < w.min && w.min <= b + minutes && !keys.has(k)) rows.push({ kind: 'weekly', tickets: w.t, study_date: day, request_id: req.id, reason: `주간 ${fmtMin(w.min)} 미션 달성`, key: k }); }
      const B = S.bonus || {}, add = (k, t, reason, kind) => { if (t > 0 && !keys.has(k)) { rows.push({ kind: kind || 'bonus_auto', tickets: t, study_date: day, request_id: req.id, reason, key: k }); keys.add(k); } };
      if (minutes > 0) {
        const appr = d.requests.filter(r => r.status === 'approved');
        if (!appr.length) add('first', B.first, '첫 공부 인증 축하');
        const dayB = calc.dayMinutes(d, day), dayA = dayB + minutes, days = {};
        appr.forEach(r => { if (r.study_date !== day) days[r.study_date] = (days[r.study_date] || 0) + (r.approved_minutes || 0); });
        const best = Math.max(0, ...Object.values(days));
        if (best > 0 && dayA > best && dayB <= best) add(`best:${day}`, B.bestDay, `하루 최고 기록 경신 (${fmtMin(dayA)})`);
        const wd = parseDay(day).getDay();
        if (B.weekend && (wd === 0 || wd === 6) && dayB < B.weekend.min && dayA >= B.weekend.min) add(`weekend:${day}`, B.weekend.t, `주말 ${fmtMin(B.weekend.min)} 공부`);
        if (B.bigDay && dayB < B.bigDay.min && dayA >= B.bigDay.min) add(`big:${day}`, B.bigDay.t, `하루 ${fmtMin(B.bigDay.min)} 돌파`);
        if (B.monthly) { const m = day.slice(0, 7), mb = appr.filter(r => r.study_date.slice(0, 7) === m).reduce((a, r) => a + (r.approved_minutes || 0), 0); if (mb < B.monthly.min && mb + minutes >= B.monthly.min) add(`monthly:${m}`, B.monthly.t, `${+m.slice(5)}월 ${fmtMin(B.monthly.min)} 달성`); }
        if (S.examDate && B.ddays) { const dd = Math.round((parseDay(S.examDate) - parseDay(day)) / 864e5); if (B.ddays.includes(dd)) add(`dday:${dd}`, B.ddayT, `D-${dd} 공부 인증`); }
        const ds = calc.approvedDates(d); ds.add(day); const run = calc.runAt(ds, day);
        (S.streaks || []).forEach(s => { const k = `streak:${run.start}:${s.d}`; if (run.len >= s.d && !keys.has(k)) rows.push({ kind: 'streak', tickets: s.t, study_date: day, request_id: req.id, reason: `${s.d}일 연속 공부`, key: k }); });
      }
      return rows.filter((r, i) => i === 0 || r.tickets > 0);
    }
  };

  /* ---------- 이미지 ---------- */
  async function shrink(file, max, q) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
    } finally { URL.revokeObjectURL(url); }
  }
  const blobToDataURL = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });

  /* 열품타 캡처에서 시간 읽기 (브라우저 안에서 OCR, 무료) */
  let tessLoading;
  async function readStudyMinutes(src) {
    if (!window.Tesseract) {
      tessLoading = tessLoading || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      await tessLoading;
    }
    const worker = await Tesseract.createWorker('eng');
    try {
      await worker.setParameters({ tessedit_char_whitelist: '0123456789:' });
      const { data } = await worker.recognize(src);
      const t = data.text || '', found = [];
      for (const m of t.matchAll(/(\d{1,2})\s*:\s*(\d{2})\s*:\s*(\d{2})/g)) {
        const h = +m[1], mi = +m[2], se = +m[3];
        if (h < 24 && mi < 60 && se < 60) found.push(h * 60 + mi + se / 60);
      }
      if (!found.length) for (const m of t.matchAll(/(\d{1,2})\s*:\s*(\d{2})/g)) { const h = +m[1], mi = +m[2]; if (h < 24 && mi < 60) found.push(h * 60 + mi); }
      return found.length ? Math.floor(Math.max(...found)) : null;
    } finally { worker.terminate(); }
  }

  /* ---------- 데모 백엔드 (이 브라우저 localStorage) ---------- */
  function demoApi() {
    const KEY = 'mingttu-kuji-demo';
    const blank = () => ({ seq: 1, prizes: DEFAULT_PRIZES.map((p, i) => ({ id: i + 1, sort: i, ...p })), settings: {}, slots: [], requests: [], grants: [], draws: [], events: [], spins: [] });
    let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    if (!S || !S.prizes) S = blank();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { throw new Error('브라우저 저장공간이 가득 찼어요'); } };
    const id = () => ++S.seq;
    const now = () => new Date().toISOString();
    const reload = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.prizes) S = x; } catch (e) { } };
    const clone = o => JSON.parse(JSON.stringify(o));
    const balance = () => S.grants.reduce((a, g) => a + g.tickets, 0) - S.draws.length;
    return {
      mode: 'demo',
      async load(admin) { reload(); const o = clone(S); if (!admin) delete o.slots; return o; },
      async uploadProof(file) { return await blobToDataURL(await shrink(file, 900, 0.7)); },
      proofUrl: p => p,
      async submitRequest(r) { reload(); S.requests.push({ id: id(), status: 'pending', approved_minutes: null, admin_note: '', created_at: now(), ...r }); save(); },
      async draw(slot) {
        reload();
        if (balance() <= 0) throw new Error('NO_TICKET');
        const s = S.slots.find(x => x.slot === slot && !x.opened_at); if (!s) throw new Error('ALREADY_OPENED');
        s.opened_at = now(); const no = S.draws.length + 1, last = !S.slots.some(x => !x.opened_at);
        S.draws.push({ id: id(), slot, prize_id: s.prize_id, draw_no: no, last_one: last, delivered: false, created_at: now() });
        const isBl = id_ => { const p = S.prizes.find(x => x.id === id_); return p && /^꽝/.test(p.grade); };
        let bc = 0, bonus = false;
        if (isBl(s.prize_id)) { bc = S.draws.filter(x => isBl(x.prize_id)).length; if (bc % 10 === 0 && !S.grants.some(g => g.key === 'blank10:' + bc)) { S.grants.push({ id: id(), kind: 'blank10', tickets: 1, hours: 0, minutes: 0, reason: `꽝 ${bc}장 모음 보너스`, message: '', key: 'blank10:' + bc, created_at: now() }); bonus = true; } }
        save();
        return { slot, prize_id: s.prize_id, draw_no: no, last_one: last, blank_count: bc, bonus };
      },
      async spin(day) {
        reload();
        if (!S.requests.some(r => r.study_date === day && r.status === 'approved')) throw new Error('NOT_APPROVED');
        if (S.spins.some(x => x.study_date === day)) throw new Error('ALREADY_SPUN');
        const opts = settingsOf(S).spin, tot = opts.reduce((a, o) => a + Math.max(0, +o.weight || 0), 0); let r = Math.random() * tot, pick = { label: '꽝', tickets: 0 };
        for (const o of opts) { r -= Math.max(0, +o.weight || 0); if (r < 0) { pick = o; break; } }
        S.spins.push({ study_date: day, result: pick.label, tickets: +pick.tickets || 0, created_at: now() });
        if (pick.tickets > 0) S.grants.push({ id: id(), kind: 'spin', tickets: +pick.tickets, hours: 0, minutes: 0, study_date: day, reason: '인증 룰렛 ' + pick.label, message: '', key: 'spin:' + day, created_at: now() });
        save(); return { label: pick.label, tickets: +pick.tickets || 0 };
      },
      /* 관리자 */
      async session() { return { demo: true }; }, async signIn() { }, async signOut() { },
      async insertGrants(rows) { reload(); rows.forEach(r => { if (r.key && S.grants.some(g => g.key === r.key)) return; S.grants.push({ id: id(), hours: 0, minutes: 0, message: '', reason: '', created_at: now(), ...r }); }); save(); },
      async updateRequest(rid, patch) { reload(); Object.assign(S.requests.find(r => r.id === rid) || {}, patch); save(); },
      async savePrizes(list) { reload(); S.prizes = list.map((p, i) => ({ id: p.id || id(), grade: p.grade, name: p.name, total: p.total, sort: i })); save(); },
      async saveSettings(data) { reload(); S.settings = data; save(); },
      async deal(force) {
        reload(); if (S.draws.length && !force) throw new Error('HAS_DRAWS');
        const pool = []; S.prizes.forEach(p => { for (let i = 0; i < p.total; i++) pool.push(p.id); });
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        S.draws = []; S.slots = pool.map((p, i) => ({ slot: i + 1, prize_id: p, opened_at: null })); save(); return pool.length;
      },
      async saveEvent(e) { reload(); if (e.id) Object.assign(S.events.find(x => x.id === e.id), e); else S.events.push({ id: id(), created_at: now(), ...e }); save(); },
      async deleteEvent(eid) { reload(); S.events = S.events.filter(e => e.id !== eid); save(); },
      async deleteGrant(gid) { reload(); S.grants = S.grants.filter(g => g.id !== gid); save(); },
      async markDelivered(did, v) { reload(); const x = S.draws.find(d => d.id === did); if (x) x.delivered = v; save(); },
      async resetAll() { S = blank(); save(); }
    };
  }

  /* ---------- Supabase 백엔드 ---------- */
  function supaApi() {
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    const chk = r => { if (r.error) { const e = new Error(r.error.message); e.raw = r.error; throw e; } return r.data; };
    const rpcErr = e => { const m = String(e.message || ''); for (const k of ['NO_TICKET', 'ALREADY_OPENED', 'NOT_APPROVED', 'ALREADY_SPUN', 'HAS_DRAWS', 'NOT_ADMIN']) if (m.includes(k)) return new Error(k); return e; };
    const all = async (t, order) => chk(await sb.from(t).select('*').order(order || 'id').limit(10000));
    return {
      mode: 'supabase', sb,
      async load(admin) {
        const [prizes, st, requests, grants, draws, events, spins] = await Promise.all([all('prizes', 'sort'), sb.from('settings').select('data').eq('id', 1).maybeSingle(), all('requests'), all('grants'), all('draws'), all('events'), all('spins', 'study_date')]);
        const o = { prizes, settings: (chk(st) || {}).data || {}, requests, grants, draws, events, spins };
        if (admin) o.slots = await all('slots', 'slot');
        return o;
      },
      async uploadProof(file) {
        const blob = await shrink(file, 1400, 0.85);
        const path = `${today()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        chk(await sb.storage.from('proofs').upload(path, blob, { contentType: 'image/jpeg' }));
        return path;
      },
      proofUrl: p => p ? sb.storage.from('proofs').getPublicUrl(p).data.publicUrl : '',
      async submitRequest(r) { chk(await sb.from('requests').insert(r)); },
      async draw(slot) { try { return chk(await sb.rpc('draw_ticket', { p_slot: slot })); } catch (e) { throw rpcErr(e); } },
      async spin(day) { try { return chk(await sb.rpc('daily_spin', { p_date: day })); } catch (e) { throw rpcErr(e); } },
      async session() { const { data } = await sb.auth.getSession(); return data.session; },
      async signIn(email, password) { chk(await sb.auth.signInWithPassword({ email, password })); },
      async signOut() { await sb.auth.signOut(); },
      async isAdmin() { return chk(await sb.rpc('is_admin')); },
      async insertGrants(rows) {
        const norm = rows.map(r => ({ kind: r.kind, tickets: r.tickets || 0, hours: r.hours || 0, minutes: r.minutes || 0, study_date: r.study_date || null, request_id: r.request_id || null, reason: r.reason || '', message: r.message || '', key: r.key || null }));
        if (norm.length) chk(await sb.from('grants').upsert(norm, { onConflict: 'key', ignoreDuplicates: true }));
      },
      async updateRequest(rid, patch) { chk(await sb.from('requests').update(patch).eq('id', rid)); },
      async savePrizes(list) {
        const cur = await all('prizes'); const keep = new Set(list.filter(p => p.id).map(p => p.id));
        const del = cur.filter(p => !keep.has(p.id)).map(p => p.id);
        if (del.length) chk(await sb.from('prizes').delete().in('id', del));
        for (const [i, p] of list.entries()) {
          const row = { grade: p.grade, name: p.name, total: p.total, sort: i };
          if (p.id) chk(await sb.from('prizes').update(row).eq('id', p.id)); else chk(await sb.from('prizes').insert(row));
        }
      },
      async saveSettings(data) { chk(await sb.from('settings').upsert({ id: 1, data })); },
      async deal(force) { try { return chk(await sb.rpc('deal_board', { p_force: !!force })); } catch (e) { throw rpcErr(e); } },
      async saveEvent(e) { const { id, ...row } = e; if (id) chk(await sb.from('events').update(row).eq('id', id)); else chk(await sb.from('events').insert(row)); },
      async deleteEvent(eid) { chk(await sb.from('events').delete().eq('id', eid)); },
      async deleteGrant(gid) { chk(await sb.from('grants').delete().eq('id', gid)); },
      async markDelivered(did, v) { chk(await sb.from('draws').update({ delivered: v }).eq('id', did)); },
      async seedPrizesIfEmpty() { const cur = await all('prizes'); if (!cur.length) chk(await sb.from('prizes').insert(DEFAULT_PRIZES.map((p, i) => ({ ...p, sort: i })))); }
    };
  }

  const ERR = {
    NO_TICKET: '쿠지권이 없어요. 공부 인증하고 받아요!',
    ALREADY_OPENED: '이미 열린 쿠지예요. 다른 걸 골라주세요',
    NOT_APPROVED: '승인된 공부 인증이 있는 날만 돌릴 수 있어요',
    ALREADY_SPUN: '이 날은 이미 룰렛을 돌렸어요',
    HAS_DRAWS: '이미 뽑은 쿠지가 있어요',
    NOT_ADMIN: '관리자 계정이 아니에요'
  };
  const errText = e => ERR[e && e.message] || (e && e.message) || '문제가 생겼어요';

  let api;
  try { api = DEMO ? demoApi() : supaApi(); } catch (e) { api = demoApi(); }

  window.Kuji = { api, DEMO, DEFAULT_SETTINGS, DEFAULT_PRIZES, settingsOf, gradeRank, lastOneAt, isBlankGrade, gradeText, calc, today, addDays, weekStart, parseDay, fmtMin, esc, gradeLabel, readStudyMinutes, errText };
})();
