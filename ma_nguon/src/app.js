/* ĐIỀU KHIỂN — định tuyến, sự kiện, đồng hồ */
const $ = (s, r = document) => r.querySelector(s);
const route = () => { const [r = '', p = ''] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/'); return [V[r] ? r : '', p]; };
const go = h => { const t = '#/' + h; if (location.hash === t) render(); else location.hash = t; };
const mark = s => { s.updated = Date.now(); Store.touch(); };
let lastRoute = null;

function applySettings() {
  const s = Store.st.settings, dark = s.theme === 'dark' || (s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const d = document.documentElement; d.dataset.theme = dark ? 'dark' : 'light'; d.dataset.font = s.font; d.dataset.side = s.side;
  $('#thb').innerHTML = ic(dark ? 'sun' : 'moon'); $('#thb').title = $('#thb').ariaLabel = dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối';
  $('#sdb').title = $('#sdb').ariaLabel = s.side === 'mini' ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'; $('#sdb').setAttribute('aria-expanded', s.side !== 'mini');
}
function render(keep) {
  const [r, p] = route(), m = $('#main'), same = lastRoute === r + '/' + p, ae = document.activeElement, sig = ae && m.contains(ae) ? (ae.id ? '#' + CSS.escape(ae.id) : ae.dataset.act ? `[data-act="${ae.dataset.act}"]` + ['p', 'l', 'id', 's'].filter(k => ae.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(ae.dataset[k])}"]`).join('') : ae.dataset.chg ? `[data-chg="${ae.dataset.chg}"]` + ['v', 'k', 'id'].filter(k => ae.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(ae.dataset[k])}"]`).join('') : '') : '';
  const y = scrollY, open = same ? [...m.querySelectorAll('details')].map(d => d.open) : null;
  m.innerHTML = V[r](p); m.dataset.r = r;
  if (open) { const n = m.querySelectorAll('details'); if (n.length === open.length) n.forEach((d, i) => d.open = open[i]); }
  const top = { 'lam-bai': 'trac-nghiem', 'ket-qua': 'lich-su', 'du-lieu': 'cai-dat' }[r] || r, s = r === 'lam-bai' && Store.session(p), cur = s && s.kind === 'exam' ? 'thi-thu' : top;
  document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === '#/' + cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = (NAV.find(n => n[0] === top) || NAV[0])[1] + ' · Ôn thi EAM4004';
  if (same || keep) { scrollTo(0, y); if (sig) { const e = m.querySelector(sig); if (e) e.focus({ preventScroll: true }); } } else { scrollTo(0, 0); if (lastRoute !== null) m.focus({ preventScroll: true }); document.body.classList.remove('nav-open'); const c = $('.toc a[aria-current]'); if (c) c.scrollIntoView({ block: 'nearest' }); scrollTo(0, 0); }
  lastRoute = r + '/' + p; tip(null); examBar();
}
const start = o => { const s = Core.newSession(o); Store.st.sessions.push(s); Store.touch(true); go('lam-bai/' + s.id); };
const practice = (qids, title, src = 'custom', extra = {}) => { if (!qids.length) return UI.toast('Không có câu nào để luyện.'); const o = Store.st.settings.quiz; start({ qids, title, src, kind: 'practice', shQ: o.shQ, shO: o.shO, ...extra }); };

/* ----- hành động khi bấm nút ----- */
const A = {
  ref({ id }) { const q = Q.get(id); if (q) UI.show(`${q.ch === 1 ? 'Chương 1' : 'Chương 2'} · ${q.label}`, reviewQ(q, L4, null)); else { const e = ES.get(id); UI.show(`Chương ${e.ch} · ${e.label}`, `<p class="stem">${fmt(e.stem)}</p><h3>${e.model ? 'Đáp án gợi ý của tài liệu' : 'Định hướng nội dung của tài liệu'}</h3>${e.model ? modelBlocks(e.model) : `<p>${fmt(e.hint)}</p>`}`); } },
  hideKeyNote() { Store.st.settings.hideKeyNote = true; Store.touch(); render(); },
  smart({ n }) { const r = Core.recommend(Store.st, Store.stats().qst, +n); practice(r.ids, `${r.ids.length} câu đề xuất`, 'smart', { shQ: false }); },
  wrongAll() { practice(openWrong().map(q => q.id), 'Luyện lại câu sai', 'wrong'); },
  wrongStart() { practice(wrongList().map(x => x[0].id), 'Luyện lại câu sai', 'wrong'); },
  wfReset() { LOCAL.wf = { t: '', n: '1', s: 'all' }; render(); },
  startTopic({ t }) { const d = Store.drafts().find(s => s.scope === 'q:' + t && s.kind === 'practice'); if (d) return go('lam-bai/' + d.id); practice(TP.get(t).qs.map(q => q.id), tname(t), 'topic', { scope: 'q:' + t }); },
  startIds({ ids, title }) { practice(ids.split(' '), title); },
  startCalc() { practice(BANK.mcq.filter(q => q.calc).map(q => q.id), '20 câu tính toán CTT'); },
  async startQuiz({ s }) {
    const o = Store.st.settings.quiz, p = quizPool(s), d = draftOf(s); if (!p.length) return UI.toast('Không có câu phù hợp. Hãy đổi bộ lọc câu hỏi hoặc mức độ.');
    if (d) { const pr = d.kind === 'practice'; if (!await UI.confirm('Bắt đầu bài mới?', `<p>${draftTitle(d)}.</p><p>${pr ? 'Các câu đã xác nhận sẽ được lưu vào lịch sử.' : 'Bài dở chưa nộp sẽ bị bỏ và không tính vào kết quả.'}</p>`, 'Bắt đầu bài mới')) return; if (pr) Store.submit(d.id); else Store.st.sessions = Store.st.sessions.filter(x => x !== d); }
    start({ qids: p.map(q => q.id), title: scopeName(s), src: s && s[0] !== 'c' ? 'topic' : 'bank', scope: 'q:' + s, kind: o.mode, shQ: o.shQ, shO: o.shO });
  },
  /* làm bài */
  go({ p }) { const s = cur(); if (!s) return; p = +p; if (p < 0 || p >= s.items.length + s.essays.length) return; s.pos = p; mark(s); render(); const h = $('.rh'); if (h && h.getBoundingClientRect().top < -40) scrollTo(0, 0); },
  pick({ l }) { const s = cur(), i = item(s); if (!i || i.c) return; i.s = s.kind !== 'practice' && i.s === l ? null : l; i.at = i.s ? Date.now() : null; mark(s); render(); },
  check() { const s = cur(), i = item(s); if (!i || i.c) return; if (!i.s) return UI.toast('Chọn một phương án trước khi kiểm tra.'); i.c = 1; i.at = Date.now(); mark(s); Store.flush(); render(); },
  mark({ id }) { if (Store.st.marks[id]) delete Store.st.marks[id]; else Store.st.marks[id] = Date.now(); Store.touch(); render(); },
  flag({ id }) { const s = cur(), i = [...s.items, ...s.essays].find(x => x.q === id); i.m = i.m ? 0 : 1; mark(s); render(); },
  async submit({ id }) {
    const s = Store.session(id); if (!s || s.finished) return;
    const pr = s.kind === 'practice', b = s.items.filter(i => pr ? !i.c : !i.s).length, eb = s.essays.filter(e => !e.text.trim()).length;
    if (pr && b === s.items.length) { if (await UI.confirm('Thoát bài luyện tập?', '<p>Bạn chưa kiểm tra đáp án câu nào nên bài này sẽ không được lưu.</p>', 'Thoát')) { Store.submit(id); go('trac-nghiem'); } return; }
    if (b || eb || !pr) if (!await UI.confirm(pr ? 'Kết thúc bài luyện tập?' : 'Nộp bài?', `<p>${b || eb ? `Còn <b>${[b ? b + ' câu trắc nghiệm' : '', eb ? eb + ' câu tự luận' : ''].filter(Boolean).join(' và ')}</b> chưa ${pr ? 'làm' : 'trả lời'}.${pr ? ' Các câu này không tính vào kết quả.' : ' Câu trắc nghiệm bỏ trống không có điểm.'}` : 'Bạn đã trả lời tất cả các câu.'}</p>`, pr ? 'Kết thúc' : 'Nộp bài')) return;
    { const z = Store.session(id); if (!z || z.finished) return; }
    Store.submit(id); LOCAL.rf = 'all'; go('ket-qua/' + id);
  },
  retry({ id }) { const s = Store.session(id), root = s.parent || s.id; start({ qids: s.items.map(i => i.q), essays: s.essays.map(e => e.q), kind: s.kind, src: s.src, title: s.title, shQ: s.shQ, shO: s.shO, limit: s.limit, parent: root }); },
  retryWrong({ id }) { const s = Store.session(id); practice(s.items.filter(i => i.s && !Core.isRight(Store.st, i.q, i.s)).map(i => i.q), 'Câu sai: ' + s.title.replace(/^Câu sai: /, ''), 'wrong'); },
  retryBlank({ id }) { const s = Store.session(id); practice(s.items.filter(i => !i.s).map(i => i.q), 'Câu bỏ trống: ' + s.title); },
  /* đáp án */
  keyOk({ id }) { Store.st.keys[id] = { key: Core.keyOf(Store.st, Q.get(id)), at: Date.now() }; Store.touch(); closeDlg(); render(1); UI.toast('Đã xác nhận đáp án.'); },
  async keyEdit({ id }) {
    const q = Q.get(id), k = Core.keyOf(Store.st, q), d = UI.dlg(`<form method="dialog"><h2>Sửa đáp án ${refLabel(id)}</h2><div class="db"><p>${fmt(q.stem)}</p><fieldset class="kopts"><legend>Đáp án đúng (thứ tự gốc)</legend>${L4.map((l, i) => `<label class="chk"><input type="radio" name="k" value="${l}" ${l === k ? 'checked' : ''}><span><b>${l}.</b> ${fmt(q.opts[i])}</span></label>`).join('')}</fieldset><p class="mut sm">Toàn bộ bài đã làm sẽ được chấm lại theo đáp án mới.</p></div><div class="row end">${Store.st.keys[id] ? '<button class="btn ghost" value="reset">Về đáp án ban đầu</button>' : ''}<button class="btn" value="no">Quay lại</button><button class="btn pri" value="yes">Lưu đáp án</button></div></form>`, 'wide');
    d.addEventListener('close', () => { if (d.returnValue === 'yes') Store.st.keys[id] = { key: d.querySelector('[name=k]:checked').value, at: Date.now() }; else if (d.returnValue === 'reset') delete Store.st.keys[id]; else return; Store.touch(); render(1); UI.toast('Đã cập nhật đáp án và chấm lại các bài liên quan.'); }, { once: true });
  },
  async keyBulk() {
    const r = Core.parseKeys($('#kt').value), ns = Object.keys(r.keys); if (!ns.length) return UI.toast('Chưa đọc được đáp án nào. Dùng dạng 1A 2B 3C.');
    const qid = n => 'C2-Q' + String(n).padStart(3, '0'), diff = ns.filter(n => r.keys[n] !== Core.keyOf(Store.st, Q.get(qid(n))));
    if (!await UI.confirm(`Áp dụng ${ns.length} đáp án?`, `<p>${ns.length - diff.length} câu trùng với đáp án đang dùng, ${diff.length} câu khác.</p>${diff.length ? table(['Câu', 'Đang dùng', 'Đáp án mới'], diff.map(n => [n, Core.keyOf(Store.st, Q.get(qid(n))), r.keys[n]])) : ''}${r.bad.length ? `<p class="err">Bỏ qua mục không hợp lệ hoặc mâu thuẫn: ${esc(r.bad.join('; '))}</p>` : ''}`, 'Áp dụng và chấm lại')) return;
    Store.snap('Trước khi nhập đáp án'); for (const n of ns) Store.st.keys[qid(n)] = { key: r.keys[n], at: Date.now() }; Store.touch(true); render(); UI.toast(`Đã áp dụng ${ns.length} đáp án.`);
  },
  /* tự luận */
  esDone({ id }) { const e = Essay.get(id); if (!e.text.trim()) { UI.toast('Viết câu trả lời trước khi hoàn thành.'); return $('#es').focus(); } Essay.complete(id); Store.touch(true); render(); },
  async esSee({ id }) { if (!await UI.confirm('Xem đáp án ngay?', '<p>Câu này chưa được tính là hoàn thành. Bạn vẫn có thể viết tiếp sau khi xem.</p>', 'Xem đáp án')) return; Essay.get(id).seen = true; Store.touch(); render(); },
  esHint({ id }) { UI.show('Định hướng nội dung của tài liệu', `<p>${fmt(ES.get(id).hint)}</p>`); },
  esRedo({ id }) { Essay.redo(id); Essay.get(id).seen = false; Store.touch(true); render(); $('#es').focus(); },
  esEdit({ id }) { const e = Essay.get(id); e.history.unshift({ text: e.text, checks: e.checks, self: e.self, at: e.at, done: true }); e.status = ''; e.seen = true; Store.touch(); render(); $('#es').focus(); },
  /* thi thử */
  async examStart() {
    const c = examCfg(), pool = examPool(c), n = c.n === 'x' ? Core.parseNum(c.cn) : +c.n, min = Core.parseNum(c.min), er = m => { $('#exErr').textContent = m; };
    if (!Number.isInteger(n) || n < 1) return er('Nhập số câu là số nguyên từ 1 trở lên.'); if (n > pool.length) return er(`Phạm vi đang chọn chỉ có ${pool.length} câu. Giảm số câu hoặc mở rộng phạm vi.`);
    if (!(min > 0 && min <= 600)) return er('Nhập thời gian từ 1 đến 600 phút.'); const ep = examEs(c), ne = +c.es; if (ne > ep.length) return er(`Phạm vi đang chọn chỉ có ${ep.length} câu tự luận.`);
    const live = Store.drafts().find(s => s.kind === 'exam'); if (live) { if (!await UI.confirm('Bỏ bài thi đang làm?', '<p>Bạn đang có một bài thi chưa nộp. Bắt đầu bài mới sẽ xóa bài đó.</p>', 'Bỏ bài cũ và bắt đầu', 1)) return; Store.st.sessions = Store.st.sessions.filter(x => x !== live); }
    let q = pool.map(x => x.id); if (c.order === 'rand') q = Core.shuffle(q); q = q.slice(0, n);
    let e = ep.map(x => x.id); if (c.order === 'rand') e = Core.shuffle(e); e = e.slice(0, ne);
    start({ qids: q, essays: e, kind: 'exam', src: 'exam', title: `Thi thử ${c.topics.length ? c.topics.length + ' chủ đề' : c.ch === '0' ? 'cả hai chương' : 'Chương ' + c.ch}, ${n} câu`, shO: c.shO, limit: Math.round(min * 60) });
  },
  /* flashcard */
  fcTopic({ t }) { LOCAL.fcT = t; LOCAL.fc = null; go('flashcard'); },
  fcStart({ m }) { const cs = CARDS.filter(c => inTopic(c.topic, LOCAL.fcT) && (m === 'all' || (Store.st.cards[c.id] && Store.st.cards[c.id].l < 2))); if (!cs.length) { LOCAL.fc = null; render(); return UI.toast('Không còn thẻ chưa chắc trong bộ này.'); } LOCAL.fc = { q: Core.deck(Store.st, cs, LOCAL.fcS), flip: false, seen: 0, r: [0, 0, 0, 0], m }; render(); },
  fcFlip() { const d = LOCAL.fc; d.flip = !d.flip; const c = $('.fcard'); c.classList.toggle('fl1', d.flip); setTimeout(() => { if (LOCAL.fc === d && route()[0] === 'flashcard') render(); }, 260); },
  fcRate({ l }) { const d = LOCAL.fc; if (!d || !d.flip) return; l = +l; const id = d.q.shift(), x = Store.st.cards[id]; Store.st.cards[id] = { l, at: Date.now(), n: (x ? x.n : 0) + 1 }; Store.st.cardLog[dkey()] = (Store.st.cardLog[dkey()] || 0) + 1; d.seen++; d.r[l]++; if (l < 2) d.q.splice(l ? 7 : 3, 0, id); d.flip = false; Store.touch(); render(); const c = $('.fcard'); if (c) c.focus({ preventScroll: true }); },
  fcEnd() { LOCAL.fc = null; render(); },
  /* lịch sử */
  async delS({ id }) { const s = Store.session(id); if (!s || !await UI.confirm('Xóa bài làm này?', `<p><b>${esc(s.title)}</b>, ${dt(s.finished || s.updated)}.</p><p>${s.finished || s.kind === 'practice' ? 'Các lượt trả lời trong bài sẽ bị bỏ khỏi thống kê và sổ tay câu sai.' : 'Bài chưa nộp nên không ảnh hưởng thống kê.'}</p>`, 'Xóa bài làm', 1)) return; Store.st.sessions = Store.st.sessions.filter(x => x.id !== id); LOCAL.cmp = LOCAL.cmp.filter(x => x !== id); Store.touch(true); render(); },
  cmpClear() { LOCAL.cmp = []; render(); },
  csvAll() { UI.download(`eam4004-lich-su-${dkey()}.csv`, csv([['Thời điểm', 'Tên bài', 'Loại', 'Chương', 'Chủ đề', 'Số câu', 'Đúng', 'Sai', 'Bỏ trống', 'Điểm /10', 'Tỷ lệ đúng trên câu đã trả lời', 'Thời gian (giây)'], ...Store.done().map(s => { const g = Core.grade(Store.st, s); return [dt(s.finished), s.title, KIND[s.kind], s.chs.join(', '), s.topics.map(tname).join(' | '), g.total, g.right, g.wrong, g.blank, sc(g.score), pct(g.acc), s.elapsed]; })]), 'text/csv;charset=utf-8'); },
  csvOne({ id }) { const s = Store.session(id); UI.download(`eam4004-ket-qua-${dkey(s.finished)}.csv`, csv([['STT', 'Mã câu', 'Chủ đề', 'Câu hỏi', 'Bạn chọn (gốc)', 'Đáp án (gốc)', 'Kết quả', 'Nguồn đáp án'], ...s.items.map((i, k) => { const q = Q.get(i.q); return [k + 1, i.q, tname(q.topic), q.stem, i.s || '', Core.keyOf(Store.st, q), !i.s ? 'Bỏ trống' : Core.isRight(Store.st, i.q, i.s) ? 'Đúng' : 'Sai', { doc: 'Tài liệu', proposed: 'Đề xuất', verified: 'Người dùng xác nhận', edited: 'Người dùng sửa' }[Core.keyStatus(Store.st, q)]]; })]), 'text/csv;charset=utf-8'); },
  /* kế hoạch */
  planMake() {
    const o = LOCAL.po, er = m => { $('#poErr').textContent = m; }, [m, q, e] = [o.minutes, o.perQ, o.perE].map(Core.parseNum);
    if (!(m >= 15 && m <= 900)) return er('Nhập số phút học mỗi ngày từ 15 đến 900.'); if (!(q >= .25 && q <= 10)) return er('Nhập thời gian mỗi câu trắc nghiệm từ 0,25 đến 10 phút.'); if (!(e >= 1 && e <= 60)) return er('Nhập thời gian mỗi câu tự luận từ 1 đến 60 phút.');
    const p = Core.buildPlan(Store.st, Store.stats().qst, { minutes: m, perQ: q, perE: e, from: o.from }); if (!p) return er('Không còn ngày nào trước ngày thi.'); Store.st.plan = p; Store.touch(true); render(); scrollTo(0, 0); UI.toast('Đã lập kế hoạch.');
  },
  taskGo({ id }) {
    const p = Store.st.plan, t = p.days.flatMap(d => d.tasks).find(x => x.id === id), { atts } = Store.stats();
    if (t.type === 'mcq') { const d = new Set(atts.filter(a => a.at >= p.created).map(a => a.q)), dr = Store.drafts().find(s => s.scope === 'task:' + id); if (dr) return go('lam-bai/' + dr.id); return practice(t.qs.filter(q => !d.has(q)), tname(t.topic), 'topic', { scope: 'task:' + id }); }
    if (t.type === 'essay') return go('tu-luan/' + t.essay); if (t.type === 'cards') { LOCAL.fcT = ''; LOCAL.fc = null; return go('flashcard'); }
    if (t.type === 'exam') { LOCAL.exam = null; examCfg(); Object.assign(LOCAL.exam, { n: String(t.n), ch: '0', topics: [], levels: [], min: String(t.n) }); return go('thi-thu'); }
    if (t.type === 'smart') return A.smart({ n: t.n }); const w = openWrong().map(q => q.id).slice(0, t.n); if (!w.length) return UI.toast('Hiện không có câu sai nào cần luyện lại.'); practice(w, 'Luyện lại câu sai', 'wrong');
  },
  /* dữ liệu */
  expJson() { Store.flush(); UI.download(`eam4004-sao-luu-${dkey()}.json`, JSON.stringify({ app: 'EAM4004', exported: new Date().toISOString(), state: Store.st }, null, 1), 'application/json'); },
  impJson() { $('#impF').click(); },
  snapMake() { if (Store.snap('Tự tạo')) UI.toast('Đã tạo điểm khôi phục.'); else UI.toast('Trình duyệt không đủ chỗ lưu. Hãy xuất file JSON.'); render(); },
  async snapUse({ i }) { const s = Store.snaps()[+i]; if (!s || !await UI.confirm('Khôi phục dữ liệu?', `<p>Dữ liệu hiện tại sẽ được thay bằng bản lúc ${dt(s.at)}. Website tạo một điểm khôi phục từ dữ liệu hiện tại trước khi thay.</p>`, 'Khôi phục')) return; Store.snap('Trước khi khôi phục'); Store.replace(Core.migrate(JSON.parse(s.data))); applySettings(); render(); UI.toast('Đã khôi phục.'); },
  async wipe() { const n = Store.st.sessions.length, e = Object.values(Store.st.essays).filter(x => x.text.trim()).length; if (!await UI.confirm('Xóa toàn bộ dữ liệu học tập?', `<p>Sẽ xóa ${n} bài làm, ${e} bài tự luận, ghi chú, đánh dấu, trạng thái flashcard, đáp án đã chỉnh và kế hoạch.</p><p>Website giữ một điểm khôi phục trong phần Cài đặt để bạn có thể lấy lại.</p>`, 'Xóa dữ liệu', 1)) return; Store.snap('Trước khi xóa'); const d = Core.emptyState(); d.settings = Store.st.settings; Store.replace(d); LOCAL.po = LOCAL.fc = null; LOCAL.cmp = []; render(); UI.toast('Đã xóa dữ liệu học tập.'); },
};
const closeDlg = () => { const d = $('#dlg'); if (d.open) d.close('x'); };
const cur = () => { const [r, p] = route(); const s = r === 'lam-bai' ? Store.session(p) : null; return s && !s.finished ? s : null; };
const item = s => s && s.items[runPos(s)];
const csv = rows => '﻿' + rows.map(r => r.map(c => { c = String(c); if (/^[=+@]/.test(c)) c = "'" + c; return `"${c.replace(/"/g, '""')}"`; }).join(',')).join('\r\n');

/* ----- ô chọn, ô nhập ----- */
const toggle = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
const C = {
  goTheory: e => go('ly-thuyet/' + e.value), goF: e => go('cong-thuc/' + e.value),
  qz(e) { Store.st.settings.quiz[e.dataset.k] = e.type === 'checkbox' ? e.checked : e.value; Store.touch(); render(); }, qzLv(e) { const o = Store.st.settings.quiz; o.levels = toggle(o.levels, e.dataset.v); Store.touch(); render(); },
  ex(e) { const c = examCfg(), k = e.dataset.k; c[k] = e.type === 'checkbox' ? e.checked : e.value.trim(); if (k === 'ch') c.topics = []; if (k === 'n' && c.n !== 'x') c.min = c.n; saveEx(); }, exT(e) { const c = examCfg(); c.topics = toggle(c.topics, e.dataset.v); saveEx(); }, exL(e) { const c = examCfg(); c.levels = toggle(c.levels, e.dataset.v); saveEx(); },
  rf(e) { LOCAL.rf = e.value; render(); }, hf(e) { LOCAL.hf = e.value; render(); }, wf(e) { LOCAL.wf[e.dataset.k] = e.value; render(); }, au(e) { LOCAL.au[e.dataset.k] = e.value; render(); },
  cmp(e) { const id = e.dataset.id; LOCAL.cmp = LOCAL.cmp.includes(id) ? LOCAL.cmp.filter(x => x !== id) : [...LOCAL.cmp, id].slice(-2); render(); },
  fcT(e) { LOCAL.fcT = e.value; render(); }, fcS(e) { LOCAL.fcS = e.checked; },
  esChk(e) { const x = Essay.get(e.dataset.id); x.checks = { ...x.checks, [e.dataset.k]: e.checked }; Store.touch(); $('#ckn').textContent = Object.values(x.checks).filter(Boolean).length; }, esSelf(e) { Essay.get(e.dataset.id).self = +e.value; Store.touch(); UI.toast('Đã lưu tự đánh giá.'); },
  fcalc: e => I.fcalc(e), po(e) { LOCAL.po[e.dataset.k] = e.value.trim(); },
  task(e) { const t = Store.st.plan.days.flatMap(d => d.tasks).find(x => x.id === e.dataset.id); t.man = e.checked; Store.touch(); render(); },
  set(e) { const k = e.dataset.k; if (k === 'examDate' && !e.value) { render(); return UI.toast('Chọn một ngày thi hợp lệ.'); } Store.st.settings[k] = k === 'fixN' ? +e.value : e.value; if (k === 'examDate') LOCAL.po = null; Store.touch(true); applySettings(); render(); if (k === 'examDate' && Store.st.plan) UI.toast('Ngày thi đã đổi. Hãy lập lại kế hoạch ôn thi.'); },
  async impFile(e) {
    const f = e.files[0]; e.value = ''; if (!f) return; let r; try { r = Core.validate(JSON.parse(await f.text())); } catch (x) { r = { err: 'Không đọc được file. Hãy chọn file JSON đã xuất từ website này.' }; }
    if (r.err) return UI.toast(r.err, 'bad'); const s = r.state;
    if (!await UI.confirm('Nhập dữ liệu từ file?', `<p>File có ${s.sessions.length} bài làm và ${Object.values(s.essays).filter(x => x.text && x.text.trim()).length} bài tự luận. Dữ liệu hiện tại (${Store.st.sessions.length} bài làm) sẽ bị thay thế; website tạo điểm khôi phục trước khi thay.</p>`, 'Nhập dữ liệu')) return;
    Store.snap('Trước khi nhập'); Store.replace(s); LOCAL.po = LOCAL.exam = null; applySettings(); render(); UI.toast('Đã nhập dữ liệu.');
  },
};
const saveEx = () => { Store.st.settings.exam = { ...LOCAL.exam }; Store.touch(); render(); };
const I = {
  note(e) { const v = e.value; if (v.trim()) Store.st.notes[e.dataset.id] = v; else delete Store.st.notes[e.dataset.id]; Store.touch(); },
  essay(e) { const x = Essay.get(e.dataset.id); x.text = e.value; x.at = Date.now(); Store.touch(); $('#esi').textContent = `${e.value.trim() ? e.value.trim().split(/\s+/).length : 0} từ · đã lưu`; },
  examEssay(e) { const s = cur(); if (!s) return; s.essays[runPos(s) - s.items.length].text = e.value; mark(s); },
  fcalc(e) { const id = route()[1], f = FORMULAS.find(x => x.id === id) || FORMULAS[2]; LOCAL.fv[f.id][e.dataset.k] = e.value; $('#fout').innerHTML = calcOut(f, LOCAL.fv[f.id]); },
};

/* ----- chú giải biểu đồ ----- */
function tip(e) { const b = $('#tip'); if (!e) return b.hidden = true; const p = e.target.dataset.tip.split('|'); b.innerHTML = p.map((x, i) => i ? `<span>${esc(x)}</span>` : `<b>${esc(x)}</b>`).join(''); b.hidden = false; const w = b.offsetWidth; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + 'px'; b.style.top = Math.max(8, e.clientY - b.offsetHeight - 14) + 'px'; }

/* ----- đồng hồ: thời gian học thật, đếm ngược, tự nộp bài ----- */
const STUDY = ['ly-thuyet', 'lam-bai', 'ket-qua', 'tu-luan', 'cong-thuc', 'flashcard', 'cau-sai'];
let lastT = Date.now(), active = Date.now(), acc = 0, saveN = 0;
function examBar() {
  const e = Store.drafts().find(s => s.kind === 'exam'), b = $('#exbar'), on = e && !(route()[0] === 'lam-bai' && route()[1] === e.id); b.hidden = !on;
  if (on) { b.href = '#/lam-bai/' + e.id; b.textContent = `Bài thi đang chạy, còn ${hms((e.deadline - Date.now()) / 1000)}. Quay lại bài thi`; }
}
function tick() {
  const now = Date.now(), dtm = Math.min(now - lastT, 2500); lastT = now;
  for (const s of Store.drafts()) if (s.deadline && now >= s.deadline) { const here = route()[1] === s.id; Store.submit(s.id, true); UI.toast('Hết giờ. Bài thi đã được tự động nộp.'); closeDlg(); if (here) { LOCAL.rf = 'all'; go('ket-qua/' + s.id); } else render(1); }
  const [r, p] = route();
  if (!document.hidden && now - active < 3e5 && STUDY.includes(r)) {
    acc += dtm; if (acc >= 1000) { const n = Math.floor(acc / 1000); acc -= n * 1000; const k = dkey(now); Store.st.time[k] = (Store.st.time[k] || 0) + n; const s = cur(); if (s && !s.deadline) s.elapsed += n; Store.tickSave(); if (++saveN % 10 === 0) Store.flush(); }
  }
  const s = r === 'lam-bai' && cur(), c = $('#clk'); if (s && c) { c.textContent = s.deadline ? hms(Math.ceil((s.deadline - now) / 1000)) : hms(s.elapsed); if (s.deadline) c.parentNode.classList.toggle('low', s.deadline - now < 3e5 && s.deadline - now < s.limit * 200); }
  const cd = $('#cd'); if (cd) cd.innerHTML = cdHtml(); examBar();
}

/* ----- khởi động ----- */
function boot() {
  Store.load();
  $('#nav').innerHTML = NAV.map(([h, t, i]) => `<a href="#/${h}" title="${t}">${ic(i)}<span>${t}</span></a>`).join(''); $('#sdb').innerHTML = ic('side'); $('#mnb').innerHTML = ic('menu');
  applySettings(); if (!Store.ok) UI.storageWarn(); if (Store.notice) UI.toast(Store.notice);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (b) { if (b.classList.contains('off') && b.dataset.act !== 'startQuiz' && b.dataset.act !== 'check') return; e.preventDefault(); return A[b.dataset.act](b.dataset); }
    if (e.target.id === 'dlg') closeDlg();
  });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.chg; if (k) C[k](e.target); });
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.inp; if (k) I[k](e.target); });
  document.addEventListener('pointermove', e => { active = Date.now(); if (e.target.dataset && e.target.dataset.tip) tip(e); else if (!$('#tip').hidden) tip(null); }, { passive: true });
  for (const n of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(n, e => { active = Date.now(); if (n === 'pointerdown' && e.target.dataset && e.target.dataset.tip) tip(e); }, { passive: true });
  $('#sdb').onclick = () => { const s = Store.st.settings; s.side = s.side === 'mini' ? 'full' : 'mini'; Store.touch(); applySettings(); };
  $('#thb').onclick = () => { Store.st.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; Store.touch(); applySettings(); if (route()[0] === 'cai-dat') render(); };
  $('#mnb').onclick = () => { const o = document.body.classList.toggle('nav-open'); $('#mnb').setAttribute('aria-expanded', o); if (o) $('#nav a').focus(); }; $('#scrim').onclick = () => document.body.classList.remove('nav-open');
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
  document.addEventListener('keydown', keys);
  addEventListener('hashchange', () => { closeDlg(); render(); }); addEventListener('pagehide', Store.flush); document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); else { lastT = Date.now(); tick(); } });
  addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || Store.dirty) return; try { Store.st = Core.migrate(JSON.parse(e.newValue)); Store.cache = null; applySettings(); if (!['TEXTAREA', 'INPUT'].includes((document.activeElement || {}).tagName)) render(1); } catch (x) { /* bỏ qua */ } });
  tick(); render(); setInterval(tick, 1000);
}
function keys(e) {
  if (e.key === 'Escape') document.body.classList.remove('nav-open');
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || $('#dlg').open) return;
  const t = e.target, tn = t.tagName; if (tn === 'TEXTAREA' || tn === 'SELECT' || (tn === 'INPUT' && !['checkbox', 'radio'].includes(t.type))) return;
  const s = cur(), r = route()[0];
  if (s) {
    const k = e.key.toLowerCase(), p = runPos(s), i = s.items[p];
    if (/^[a-d]$/.test(k) && i && !i.c) { e.preventDefault(); const l = i.o['abcd'.indexOf(k)]; if (i.s !== l) A.pick({ l }); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); A.go({ p: p + 1 }); } else if (e.key === 'ArrowLeft') { e.preventDefault(); A.go({ p: p - 1 }); }
    else if (k === 'm') { const x = i || s.essays[p - s.items.length]; s.kind === 'practice' ? A.mark({ id: x.q }) : A.flag({ id: x.q }); }
    else if (e.key === 'Enter' && !e.repeat && s.kind === 'practice' && i && (['BODY', 'MAIN'].includes(tn) || t.classList.contains('opt') || t.dataset.act === 'go')) { if (!i.c && i.s) { e.preventDefault(); A.check(); } else if (i.c) { e.preventDefault(); p < s.items.length - 1 ? A.go({ p: p + 1 }) : A.submit({ id: s.id }); } }
  } else if (r === 'flashcard' && LOCAL.fc && LOCAL.fc.q.length) {
    if (e.key === ' ' && (tn !== 'BUTTON' || t.classList.contains('fcard')) && tn !== 'A') { e.preventDefault(); A.fcFlip(); } else if (/^[1-4]$/.test(e.key) && LOCAL.fc.flip) A.fcRate({ l: e.key - 1 });
  }
}
boot();
