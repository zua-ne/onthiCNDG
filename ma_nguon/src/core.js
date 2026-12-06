/* LOGIC THUẦN — không đụng DOM, không đụng localStorage.
   Nguyên tắc: bài làm chỉ lưu CHỮ CÁI GỐC (A–D theo tài liệu) mà người học chọn.
   Đúng/sai luôn được tính lại từ khóa đáp án hiện hành, nên đảo phương án hay sửa đáp án đều không làm lệch dữ liệu. */
const L4 = ['A', 'B', 'C', 'D'];
const LEVELS = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' };
const Q = new Map(BANK.mcq.map(q => [q.id, q]));
const ES = new Map(BANK.essays.map(e => [e.id, e]));
const TP = new Map(BANK.topics.map(t => [t.id, { ...t, qs: BANK.mcq.filter(q => q.topic === t.id), es: BANK.essays.filter(e => e.topic === t.id) }]));
const CH = { 1: 'Khái quát về tích hợp công nghệ trong đánh giá lớp học', 2: 'Xây dựng và lưu trữ ngân hàng đề thi' };
const DAY = 864e5;

const pad = n => String(n).padStart(2, '0');
const dkey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dayStart = k => new Date(k + 'T00:00:00').getTime();
const addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return dkey(d.getTime()); };

const Core = {
  MIN_N: 5,                       // số lượt trả lời tối thiểu trước khi kết luận về một chủ đề

  emptyState: () => ({
    v: 1, created: Date.now(),
    settings: { theme: 'system', side: 'full', examDate: '2026-12-09', examTime: '', fixN: 2, font: 'm', quiz: { mode: 'practice', shQ: false, shO: false, levels: [], status: 'all', sure: false }, exam: {}, hideKeyNote: false },
    sessions: [], essays: {}, marks: {}, notes: {}, keys: {}, cards: {}, cardLog: {}, time: {}, plan: null,
  }),

  /* ----- đáp án ----- */
  keyOf: (st, q) => (st.keys[q.id] && st.keys[q.id].key) || q.key,
  keyStatus: (st, q) => q.src === 'doc' ? (st.keys[q.id] && st.keys[q.id].key !== q.key ? 'edited' : 'doc') : st.keys[q.id] ? 'verified' : 'proposed',
  isRight: (st, qid, sel) => sel != null && Core.keyOf(st, Q.get(qid)) === sel,

  parseKeys(text) {                // "1A 2-B 3. C" -> {1:'A',2:'B',3:'C'}; báo trùng/mâu thuẫn
    const out = {}, bad = []; let m; const re = /(?<![\p{L}\d])(\d{1,3})\s*[.\-:)–=]?\s*([A-Da-d])(?![\p{L}\d])/gu;
    while ((m = re.exec(text))) { const n = +m[1], k = m[2].toUpperCase(); if (n < 1 || n > 100) bad.push(m[0]); else if (out[n] && out[n] !== k) bad.push(`${n}: ${out[n]} và ${k}`); else out[n] = k; }
    return { keys: out, bad };
  },

  /* ----- tạo bài ----- */
  shuffle(a, rng = Math.random) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; },
  newSession({ qids, essays = [], kind, src = 'custom', scope = '', title, shQ, shO, limit = null, parent = null }, now = Date.now(), rng = Math.random) {
    const ids = shQ ? Core.shuffle(qids, rng) : qids.slice();
    const tops = [...new Set([...ids.map(i => Q.get(i).topic), ...essays.map(i => ES.get(i).topic)])];
    return { id: 's' + now.toString(36) + Math.floor(rng() * 1e6).toString(36), kind, src, scope, title, topics: tops, chs: [...new Set(tops.map(t => TP.get(t).ch))].sort(), shQ: !!shQ, shO: !!shO,
      created: now, updated: now, finished: null, limit, deadline: limit ? now + limit * 1000 : null, elapsed: 0, pos: 0, parent, planned: ids.length,
      items: ids.map(q => ({ q, o: shO ? Core.shuffle(L4, rng) : L4.slice(), s: null, c: 0, at: null, m: 0 })), essays: essays.map(q => ({ q, text: '', m: 0 })) };
  },
  finish(s, now = Date.now(), auto = false) {     // trả về bài đã nộp (không sửa bản cũ)
    const r = { ...s, items: s.items.map(i => ({ ...i })), finished: s.deadline ? Math.min(now, s.deadline) : now, auto };
    if (s.kind === 'practice') { r.items = r.items.filter(i => i.c); r.pos = 0; }       // luyện tập: chỉ tính câu đã xác nhận
    else r.items.forEach(i => { if (i.s && !i.at) i.at = r.finished; });
    if (s.deadline) r.elapsed = Math.round((r.finished - s.created) / 1000);
    return r;
  },
  grade(st, s) {
    let right = 0, wrong = 0, blank = 0; const by = {};
    for (const i of s.items) {
      const t = Q.get(i.q).topic, b = by[t] = by[t] || { total: 0, right: 0, wrong: 0, blank: 0 };
      b.total++;
      const answered = i.s && (s.kind !== 'practice' || i.c);
      if (!answered) { blank++; b.blank++; } else if (Core.isRight(st, i.q, i.s)) { right++; b.right++; } else { wrong++; b.wrong++; }
    }
    const total = s.items.length;
    return { total, right, wrong, blank, by, score: total ? Math.round(right / total * 1000) / 100 : null, acc: right + wrong ? right / (right + wrong) : null };
  },

  /* ----- thống kê từ bài làm thật ----- */
  attempts(st) {                   // luyện tập: tính ngay khi xác nhận; bộ câu hỏi/thi thử: chỉ tính sau khi nộp
    const out = [];
    for (const s of st.sessions) for (const i of s.items)
      if (i.s && Q.has(i.q) && (s.kind === 'practice' ? i.c : s.finished)) out.push({ q: i.q, s: i.s, ok: Core.isRight(st, i.q, i.s), at: i.at || s.finished || s.updated, sid: s.id, src: s.src, kind: s.kind });
    return out.sort((a, b) => a.at - b.at);
  },
  qstats(atts) {
    const m = new Map();
    for (const a of atts) {
      const x = m.get(a.q) || { n: 0, right: 0, wrong: 0, streak: 0, lastWrongSel: null, lastWrongAt: null };
      x.n++; if (a.ok) { x.right++; x.streak++; } else { x.wrong++; x.streak = 0; x.lastWrongSel = a.s; x.lastWrongAt = a.at; }
      x.lastOk = a.ok; x.lastAt = a.at; x.lastSel = a.s; m.set(a.q, x);
    }
    return m;
  },
  essayDone: (st, id) => { const e = st.essays[id]; return !!e && (e.status === 'done' || (e.history || []).some(h => h.done)); },
  agg(st, qst, qs, es = []) {      // gộp cho một nhóm câu: mỗi câu chỉ đếm một lần, theo lần làm gần nhất
    const r = { total: qs.length, done: 0, right: 0, wrong: 0, n: 0, es: es.length, esDone: es.filter(e => Core.essayDone(st, e.id)).length, last: 0 };
    for (const q of qs) { const x = qst.get(q.id); if (!x) continue; r.done++; r.n += x.n; x.lastOk ? r.right++ : r.wrong++; r.last = Math.max(r.last, x.lastAt); }
    r.acc = r.done ? r.right / r.done : null;
    r.all = r.total + r.es; r.allDone = r.done + r.esDone; r.prog = r.all ? r.allDone / r.all : 0;
    r.needDone = Math.min(Math.ceil(r.total / 2), 10);
    r.enough = r.n >= Core.MIN_N && r.done >= r.needDone;
    return r;
  },
  fixed: (st, x) => x.wrong > 0 && x.streak >= st.settings.fixN,

  /* ----- đề xuất câu hỏi -----
     Nhóm ưu tiên: 1 chưa từng làm, 2 hay sai (chưa khắc phục), 3 đánh dấu xem lại, 4 chủ đề có tỷ lệ đúng thấp, 5 lâu chưa ôn (>= 2 ngày). */
  tier(st, qst, topicAgg, q, now) {
    const x = qst.get(q.id);
    if (!x) return 1;
    if (x.wrong && !Core.fixed(st, x)) return 2;
    if (st.marks[q.id]) return 3;
    const t = topicAgg.get(q.topic); if (t.enough && t.acc < 0.8) return 4;
    if (now - x.lastAt >= 2 * DAY) return 5;
    return 9;
  },
  recommend(st, qst, n, now = Date.now(), pool = BANK.mcq) {
    const ta = new Map([...TP.values()].map(t => [t.id, Core.agg(st, qst, t.qs)]));
    const g = { 1: [], 2: [], 3: [], 4: [], 5: [], 9: [] };
    for (const q of pool) g[Core.tier(st, qst, ta, q, now)].push(q);
    // câu mới: chủ đề có tỷ lệ phủ thấp hơn đi trước, giữ thứ tự tài liệu trong chủ đề
    const cover = t => { const a = ta.get(t); return a.done / a.total; };
    g[1].sort((a, b) => cover(a.topic) - cover(b.topic) || BANK.mcq.indexOf(a) - BANK.mcq.indexOf(b));
    g[2].sort((a, b) => qst.get(b.id).wrong - qst.get(a.id).wrong || qst.get(a.id).lastAt - qst.get(b.id).lastAt);
    for (const k of [3, 4, 5, 9]) g[k].sort((a, b) => qst.get(a.id).lastAt - qst.get(b.id).lastAt);
    const quota = { 1: .5, 2: .25, 3: .1, 4: .1, 5: .05 }, pick = [], why = {};
    const take = (k, m) => { while (m-- > 0 && g[k].length && pick.length < n) { const q = g[k].shift(); pick.push(q.id); why[k] = (why[k] || 0) + 1; } };
    for (const k of [1, 2, 3, 4, 5]) take(k, Math.round(n * quota[k]));
    for (const k of [1, 2, 3, 4, 5, 9]) take(k, n);
    return { ids: pick, why };
  },
  strongWeak(st, qst) {            // chỉ xét chủ đề đủ dữ liệu
    const l = [...TP.values()].map(t => ({ t, a: Core.agg(st, qst, t.qs, t.es) })), ok = l.filter(x => x.a.enough).sort((x, y) => y.a.acc - x.a.acc || y.a.n - x.a.n);
    const w = ok[ok.length - 1], diff = ok.length > 1 && ok[0].a.acc > w.a.acc;   // "nhất" cần ít nhất hai chủ đề có kết quả khác nhau
    return { list: l, enough: ok, strong: diff ? ok[0] : null, weak: diff ? w : null };
  },

  /* ----- kế hoạch ôn thi ----- */
  buildPlan(st, qst, { minutes, perQ = 1, perE = 10, from }, now = Date.now()) {
    const today = dkey(now), exam = st.settings.examDate, start = from && from >= today ? from : today;
    const days = []; for (let d = start; d < exam && days.length < 400; d = addDays(d, 1)) days.push(d);
    if (!days.length && start === exam) days.push(exam);
    if (!days.length) return null;
    const sw = Core.strongWeak(st, qst), weakIds = sw.enough.filter(x => x.a.acc < .8).sort((a, b) => a.a.acc - b.a.acc).map(x => x.t.id);
    const order = [...weakIds, ...[...TP.keys()].filter(t => !weakIds.includes(t))];
    const unseen = order.map(t => ({ t, qs: TP.get(t).qs.filter(q => !qst.has(q.id)).map(q => q.id) })).filter(x => x.qs.length);
    const uE = order.flatMap(t => TP.get(t).es.filter(e => !Core.essayDone(st, e.id)).map(e => e.id));
    const nU = unseen.reduce((a, x) => a + x.qs.length, 0), wrongNow = [...qst.values()].filter(x => x.wrong && !Core.fixed(st, x)).length;
    const out = days.map((date, i) => {
      const last = i === days.length - 1, tasks = []; let left = minutes;
      const add = (t, m) => { m = Math.min(m, left); if (m <= 0) return; left -= m; tasks.push({ id: `${date}-${tasks.length}`, date, min: Math.round(m), ...t }); };
      if (last && minutes >= 40) { const n = minutes >= 80 ? 40 : 20; add({ type: 'exam', n }, n * perQ); }
      if (i > 0 || wrongNow) { const n = Math.max(5, Math.min(20, Math.round(minutes * .15 / perQ))); add({ type: 'wrong', n }, n * perQ); }
      const nc = Math.max(5, Math.min(30, Math.round(minutes * .1 * 3))); add({ type: 'cards', n: nc }, nc / 3);
      return { date, tasks, get left() { return left; }, add };
    });
    const R = out.reduce((a, d) => a + d.left, 0);
    const keepE = Math.min(uE.length, Math.floor(R * .3 / perE));
    const nQ = Math.min(nU, Math.floor((R - keepE * perE) / perQ)), nE = Math.min(uE.length, Math.floor((R - nQ * perQ) / perE));
    // chia số câu theo tỷ lệ để chủ đề nào cũng được phủ
    let quota = unseen.map(x => ({ ...x, k: nU ? Math.floor(x.qs.length * nQ / nU) : 0 })), spare = nQ - quota.reduce((a, x) => a + x.k, 0);
    for (const x of quota) if (spare > 0 && x.k < x.qs.length) { const m = Math.min(spare, x.qs.length - x.k); x.k += m; spare -= m; }
    const queue = quota.filter(x => x.k).map(x => ({ t: x.t, qs: x.qs.slice(0, x.k) })), eq = uE.slice(0, nE);
    let placedQ = 0, placedE = 0;
    out.forEach((d, i) => {
      const rest = out.length - i; let e = Math.ceil(eq.length / rest);
      while (e-- > 0 && eq.length && d.left >= perE) { d.add({ type: 'essay', essay: eq.shift() }, perE); placedE++; }
      while (queue.length && d.left >= perQ) { const x = queue[0], k = Math.min(x.qs.length, Math.floor(d.left / perQ)); d.add({ type: 'mcq', topic: x.t, qs: x.qs.splice(0, k) }, k * perQ); placedQ += k; if (!x.qs.length) queue.shift(); }
      while (eq.length && d.left >= perE && !queue.length) { d.add({ type: 'essay', essay: eq.shift() }, perE); placedE++; }
      if (!queue.length && !eq.length && d.left >= 10) { const n = Math.min(40, Math.floor(d.left / perQ)); d.add({ type: 'smart', n }, n * perQ); }
    });
    const reserved = out.length * minutes - R;
    return { created: now, opts: { minutes, perQ, perE, from: start }, days: out.map(({ date, tasks }) => ({ date, tasks })), cover: { unseen: nU, placedQ, essays: uE.length, placedE, needPerDay: Math.ceil((nU * perQ + uE.length * perE + reserved) / out.length / 5) * 5 } };
  },
  taskProgress(st, atts, qst, plan, t) {       // tiến độ tính từ dữ liệu làm bài, không tự nhận hoàn thành
    const onDay = x => dkey(x) === t.date; let cur = 0, goal = 1;
    if (t.type === 'mcq') { const set = new Set(atts.filter(a => a.at >= plan.created).map(a => a.q)); goal = t.qs.length; cur = t.qs.filter(q => set.has(q)).length; }
    else if (t.type === 'essay') { const e = st.essays[t.essay]; cur = e && e.doneAt && e.doneAt >= plan.created ? 1 : 0; }
    else if (t.type === 'wrong') { goal = t.n; cur = new Set(atts.filter(a => a.src === 'wrong' && onDay(a.at)).map(a => a.q)).size; const open = [...qst.values()].filter(x => x.wrong && !Core.fixed(st, x)).length; if (cur && !open) goal = cur; }
    else if (t.type === 'exam') cur = st.sessions.some(s => s.kind === 'exam' && s.finished && onDay(s.finished)) ? 1 : 0;
    else if (t.type === 'cards') { goal = t.n; cur = st.cardLog[t.date] || 0; }
    else if (t.type === 'smart') { goal = t.n; cur = atts.filter(a => a.src === 'smart' && onDay(a.at)).length; }
    cur = Math.min(cur, goal); return { cur, goal, auto: cur >= goal, done: !!t.man || cur >= goal };
  },

  /* ----- flashcard ----- */
  deck(st, cards, shuffle, rng = Math.random) {
    const w = c => { const x = st.cards[c.id]; return !x ? 2 : [0, 1, 3, 4][x.l]; };
    const base = shuffle ? Core.shuffle(cards, rng) : cards.slice();
    return base.map((c, i) => [c, w(c), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0].id);
  },

  parseNum(s) { s = String(s).trim().replace(/−/g, '-').replace(/\s/g, ''); return /^-?\d+([.,]\d+)?$/.test(s) ? parseFloat(s.replace(',', '.')) : NaN; },

  /* ----- kiểm tra file sao lưu ----- */
  validate(o) {
    const st = o && o.app === 'EAM4004' ? o.state : null;
    if (!st || typeof st !== 'object' || !Array.isArray(st.sessions)) return { err: 'File không phải bản sao lưu của website này.' };
    if (st.v > 1) return { err: 'File được tạo từ phiên bản mới hơn của website.' };
    for (const s of st.sessions) if (!s.id || !Array.isArray(s.items) || !['practice', 'set', 'exam'].includes(s.kind) || s.items.some(i => !Q.has(i.q) || !Array.isArray(i.o) || i.o.slice().sort().join('') !== 'ABCD' || (i.s !== null && !L4.includes(i.s)))) return { err: 'File có bài làm bị hỏng hoặc không khớp ngân hàng câu hỏi.' };
    for (const k in st.keys || {}) if (!Q.has(k) || !L4.includes(st.keys[k].key)) return { err: 'File có đáp án chỉnh sửa không hợp lệ.' };
    return { state: Core.migrate(st) };
  },
  migrate(st) {                    // bổ sung trường còn thiếu, không xóa dữ liệu đã có
    const d = Core.emptyState(), r = { ...d, ...st };
    for (const k of ['essays', 'marks', 'notes', 'keys', 'cards', 'cardLog', 'time']) if (!r[k] || typeof r[k] !== 'object') r[k] = {};
    r.settings = { ...d.settings, ...(st.settings || {}) }; r.settings.quiz = { ...d.settings.quiz, ...((st.settings || {}).quiz || {}) };
    for (const s of r.sessions) { s.essays = s.essays || []; s.topics = s.topics || []; s.chs = s.chs || []; }
    return r;
  },
};
