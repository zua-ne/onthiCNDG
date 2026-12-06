/* Kiểm thử tự động: chạy trong chính website, bấm nút thật. Dùng qua 3_kiem_thu.py (Chrome ẩn, hồ sơ tạm). */
(async () => {
  const log = [], ok = (n, c, x = '') => log.push((c ? 'ĐẠT  ' : 'LỖI  ') + n + (c ? '' : ' :: ' + x));
  const wait = (ms = 30) => new Promise(r => setTimeout(r, ms)), T = async (n, f) => { try { await f(); } catch (e) { ok(n, false, e.stack.split('\n').slice(0, 3).join(' | ')); } };
  const nav = async h => { location.hash = '#/' + h; await wait(60); }, click = async s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) throw Error('không thấy ' + s); e.click(); await wait(); };
  const main = () => document.querySelector('#main'), dlg = () => document.querySelector('#dlg'), yes = async () => { document.querySelector('#dlg button[value=yes]').click(); await wait(150); };
  const key = async k => { (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await wait(); };
  const sess = () => Store.session(route()[1]), errs = []; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
  const reset = () => { Store.replace(Core.emptyState()); LOCAL.exam = LOCAL.po = LOCAL.fc = null; LOCAL.cmp = []; LOCAL.rf = 'all'; LOCAL.wf = { t: '', n: '1', s: 'open' }; };
  const chg = async (s, v) => { const e = document.querySelector(s); if (e.type === 'checkbox' || e.type === 'radio') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await wait(); };
  const type = (s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  const saved = () => JSON.parse(localStorage.getItem(KEY)), wrongOf = q => L4.find(l => l !== q.key);
  let seed = 7; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  await T('ngân hàng', () => {
    ok('180 trắc nghiệm (60 + 120), 24 tự luận (14 + 10)', BANK.mcq.length === 180 && BANK.mcq.filter(q => q.ch === 1).length === 60 && BANK.essays.length === 24 && BANK.essays.filter(q => q.ch === 1).length === 14);
    ok('Mã câu không trùng', new Set([...Q.keys(), ...ES.keys()]).size === 204);
    ok('Mỗi câu đủ 4 phương án, có khóa A–D', BANK.mcq.every(q => q.opts.length === 4 && q.opts.every(Boolean) && L4.includes(q.key)));
    ok('80 câu có đáp án và giải thích gốc, 100 câu đề xuất có căn cứ', BANK.mcq.filter(q => q.src === 'doc' && q.exp).length === 80 && BANK.mcq.filter(q => q.src === 'proposed' && q.basis.note && !q.exp).length === 100);
    const th = Object.values(THEORY).flatMap(t => [...[...t.concepts, ...t.confuse].map(x => x[2]), ...[...(t.ex || []), ...t.tips].map(x => x[1]), ...(t.tables || []).map(x => x.refs || x.e)]);
    const rs = [...th, ...CARDS.map(c => c.refs), ...FORMULAS.flatMap(f => [f.refs, ...f.ex, ...f.errs.map(e => e[1])]), ...BANK.mcq.flatMap(q => q.basis ? q.basis.refs : [])].join(' ').split(' ').filter(Boolean);
    ok('Mọi nguồn trích dẫn đều tồn tại (' + rs.length + ')', rs.every(r => Q.has(r) || ES.has(r)), rs.filter(r => !Q.has(r) && !ES.has(r)).join());
    ok('15 chủ đề đều có lý thuyết và flashcard, mã thẻ không trùng', BANK.topics.length === 15 && BANK.topics.every(t => THEORY[t.id] && CARDS.some(c => c.topic === t.id)) && new Set(CARDS.map(c => c.id)).size === CARDS.length);
  });

  await T('đảo câu và phương án', () => {
    const st = Core.emptyState(); let bad = 0, n = 0; const pos = [0, 0, 0, 0];
    for (let r = 0; r < 200; r++) {
      const s = Core.newSession({ qids: BANK.mcq.map(q => q.id), kind: 'set', title: 't', shQ: 1, shO: 1 }, 1e12 + r, rng); if (new Set(s.items.map(i => i.q)).size !== 180) bad++;
      for (const i of s.items) { n++; const q = Q.get(i.q); if (i.o.slice().sort().join('') !== 'ABCD') bad++; const p = i.o.indexOf(q.key); pos[p]++; i.s = i.o[p]; }
      const g = Core.grade(st, Core.finish(s, 1e12 + r + 5)); if (g.right !== 180 || g.score !== 10) bad++;
    }
    ok(`Đảo ${n} lượt câu: đáp án luôn đi theo nội dung phương án`, !bad, bad); ok('Vị trí đáp án phân bố đều sau khi đảo', pos.every(p => Math.abs(p / n - .25) < .015), pos.join());
  });

  await T('chấm điểm', () => {
    const st = Core.emptyState(), s = Core.newSession({ qids: BANK.mcq.slice(0, 7).map(q => q.id), kind: 'set', title: 't' });
    s.items.forEach((i, k) => { const q = Q.get(i.q); i.s = k < 4 ? q.key : k < 6 ? wrongOf(q) : null; }); st.sessions.push(s);
    ok('Bài chưa nộp không tính vào thống kê', Core.attempts(st).length === 0); st.sessions[0] = Core.finish(s); const g = Core.grade(st, st.sessions[0]);
    ok('4 đúng, 2 sai, 1 trống trên 7 câu = 5,71 điểm, tỷ lệ 4/6', g.right === 4 && g.wrong === 2 && g.blank === 1 && g.score === 5.71 && Math.abs(g.acc - 4 / 6) < 1e-9, JSON.stringify(g));
    const a = Core.agg(st, Core.qstats(Core.attempts(st)), BANK.mcq); ok('Câu bỏ trống không tính là đã làm hay sai', a.done === 6 && a.wrong === 2);
    st.sessions.push(Core.finish({ ...s, id: 'x', items: s.items.map(i => ({ ...i, s: Q.get(i.q).key, at: Date.now() + 5 })) })); const b = Core.agg(st, Core.qstats(Core.attempts(st)), BANK.mcq);
    ok('Làm lại không cộng trùng số câu đã làm', b.done === 7 && b.right === 7 && b.wrong === 0 && b.n === 13, JSON.stringify(b));
    const id = s.items[0].q; st.keys[id] = { key: wrongOf(Q.get(id)) }; ok('Sửa đáp án thì bài cũ được chấm lại', Core.grade(st, st.sessions[0]).right === 3); delete st.keys[id]; ok('Bỏ sửa thì điểm trở lại', Core.grade(st, st.sessions[0]).right === 4);
  });

  await T('đọc bảng đáp án', () => { const r = Core.parseKeys('1A 2-b\n3. C; 100 D 2.4-BS1. B 101A 5A 5B Câu 7: D'); ok('Đọc bảng đáp án, bỏ qua mục sai và mâu thuẫn', JSON.stringify(r.keys) === JSON.stringify({ 1: 'A', 2: 'B', 3: 'C', 5: 'A', 7: 'D', 100: 'D' }) && r.bad.length === 2, JSON.stringify(r)); });

  await T('công thức', () => {
    const E = { p: .65, q: .28, var: .24, svar: .2625, d: .375, rho: .8, alpha: .742857, sumpq: 1.1, kr20: .533333, sem: 6, sb: .75, sbm: 2.428571, xte: 6.5, err: -.5 }, f = id => FORMULAS.find(x => x.id === id), near = (a, b) => Math.abs(a - b) < 1e-5;
    for (const k in E) { const x = { ...f(k).demo }; if (k === 'sumpq') x.list = [.6, .5, .4, .7, .8]; const r = f(k).calc(x); ok(`${f(k).name} = ${num(E[k])}`, near(r.value, E[k]), r.value); }
    const c = f('ci').calc({ X: 72, s: 3 }).value; ok('Khoảng điểm [66,12; 77,88]', near(c[0], 66.12) && near(c[1], 77.88));
    ok('Khớp BS7, BS9, BS14, BS18', near(f('d').calc({ a: 14, nH: 20, b: 16, nL: 20 }).value, -.1) && f('rho').calc({ kind: 'E', v: 9, x: 36 }).value === .75 && near(f('sem').calc({ s: 8, r: .84 }).value, 3.2) && near(f('alpha').calc({ k: 10, s: 2, x: 6.25 }).value, .755556));
    const bad = [['p', { c: 5, N: 0 }], ['p', { c: 9, N: 5 }], ['p', { c: 1.5, N: 5 }], ['q', { p: 1.2 }], ['svar', { p: .5, N: 1 }], ['d', { a: 5, nH: 4, b: 1, nL: 4 }], ['rho', { kind: 'T', v: 30, x: 25 }], ['rho', { kind: 'T', v: 1, x: 0 }], ['alpha', { k: 1, s: 1, x: 1 }], ['alpha', { k: 2, s: 0, x: 1 }], ['kr20', { k: 4, s: 3, x: 1 }], ['sem', { s: 5, r: 1.1 }], ['ci', { X: 1, s: -1 }], ['sb', { r: .5, m: 0 }], ['sbm', { a: .5, b: 1 }]];
    const pass = bad.filter(([k, x]) => { try { f(k).calc(x); return true; } catch (e) { return false; } }); ok('Chặn 15 bộ số liệu không hợp lệ', !pass.length, JSON.stringify(pass));
    ok('Đọc số kiểu Việt và kiểu Anh', Core.parseNum('0,65') === .65 && Core.parseNum('−0.1') === -.1 && ['1,2,3', 'abc', ''].every(x => Number.isNaN(Core.parseNum(x))));
    let kt = 0; const t = s => { try { katex.renderToString(s, { strict: false }); } catch (e) { kt++; } };
    FORMULAS.forEach(x => { t(x.tex); x.sym.forEach(y => t(y[0])); const d = { ...x.demo }; if (d.list) d.list = [.6]; x.calc(d).steps.forEach(t); }); CARDS.forEach(c => [c.f, c.b].forEach(z => z.split('$').forEach((p, i) => i % 2 && t(p)))); ok('KaTeX hiển thị mọi công thức không lỗi', !kt, kt);
  });

  /* ----- qua giao diện ----- */
  reset();
  await T('luyện tập', async () => {
    await nav('trac-nghiem'); await click('[data-act=startQuiz][data-s="1.1"]'); await wait(60); const s = sess(); ok('Mở bài luyện tập 4 câu', s && s.items.length === 4 && s.kind === 'practice');
    ok('Chưa xác nhận thì không lộ đáp án', !main().querySelector('.exp,.opt.ok')); await key('a'); ok('Phím A chọn phương án', s.items[0].s === 'A'); ok('Chọn chưa phải là trả lời', Store.stats().atts.length === 0); await key('Enter');
    ok('Enter xác nhận; sai tô đỏ, đúng tô xanh, có giải thích gốc', s.items[0].c && main().querySelector('.opt.no .k').textContent === 'A' && main().querySelector('.opt.ok .k').textContent === 'B' && main().querySelector('.exp').textContent.includes('A sai vì quá hẹp')); ok('Không tự chuyển câu', s.pos === 0);
    await key('b'); ok('Đã xác nhận thì không đổi được', s.items[0].s === 'A'); await key('Enter'); ok('Enter sang câu tiếp', s.pos === 1); await key('c'); await key('Enter'); await key('ArrowRight'); await key('ArrowLeft'); ok('Phím mũi tên chuyển câu', s.pos === 1);
    await click('[data-act=mark]'); ok('Đánh dấu xem lại', !!Store.st.marks['C1-Q02']); type('#nt', 'ghi chú <b>thử</b>'); ok('Lưu ghi chú', Store.st.notes['C1-Q02'] === 'ghi chú <b>thử</b>');
    await nav(''); ok('Tổng quan có nút tiếp tục bài dở', main().innerHTML.includes('lam-bai/' + s.id) && main().textContent.includes('đã làm 2/4')); await nav('lam-bai/' + s.id); await click('.rh [data-act=submit]'); ok('Cảnh báo câu chưa làm', dlg().textContent.includes('2 câu trắc nghiệm')); await yes();
    const d = Store.session(s.id); ok('Kết thúc sớm chỉ lưu 2 câu đã làm, điểm 5', d.finished && d.items.length === 2 && route()[0] === 'ket-qua' && main().querySelector('.score b').textContent === '5');
    await nav('cau-sai'); ok('Sổ câu sai có đúng 1 câu, hiện đáp án đã chọn', main().querySelectorAll('.wq').length === 1 && main().querySelector('.wq .opt.no .k').textContent === 'A');
  });
  await T('khắc phục câu sai', async () => {
    for (let k = 0; k < 2; k++) {
      await nav('cau-sai'); await click('[data-act=wrongStart]'); await wait(60); await key('b'); await key('Enter'); await key('Enter'); await wait(60); ok(`Luyện lại câu sai lần ${k + 1}`, route()[0] === 'ket-qua', location.hash);
      if (!k) { await nav('cau-sai'); ok('Đúng 1 lần chưa coi là khắc phục', main().querySelectorAll('.wq').length === 1); }
    }
    await nav('cau-sai'); ok('Đúng 2 lần liên tiếp: đã khắc phục', !main().querySelector('.wq')); await chg('#ws', 'fixed'); ok('Vẫn giữ lịch sử sai', main().querySelector('.wq').textContent.includes('Sai 1 lần, đúng 2 lần')); ok('Số câu đã làm vẫn là 2', cAgg().done === 2, cAgg().done);
  });

  await T('làm theo bộ', async () => {
    reset(); await nav('trac-nghiem'); render(); await chg('[name=qm][value=set]', true); await chg('[data-chg=qz][data-k=shO]', true); ok('Lưu tùy chọn', Store.st.settings.quiz.mode === 'set' && Store.st.settings.quiz.shO); await click('[data-act=startQuiz][data-s="1.2"]'); await wait(60); const s = sess(); ok('Bộ 7 câu', s.kind === 'set' && s.items.length === 7);
    let good = 0; for (let k = 0; k < 6; k++) { await click(`.qg [data-p="${k}"]`); const i = s.items[k], q = Q.get(i.q), l = k < 5 ? q.key : wrongOf(q); await key('abcd'[i.o.indexOf(l)]); if (i.s === l && main().querySelector('.opt.on .t').textContent === q.opts[L4.indexOf(l)]) good++; } ok('Phím chọn theo vị trí sau khi đảo phương án', good === 6, good);
    ok('Không lộ đáp án khi đang làm', !main().querySelector('.exp,.opt.ok,.opt.no,.qg .ok')); const w = s.items[5], other = L4.find(x => x !== w.s && x !== Q.get(w.q).key); await click(`.opt[data-l="${other}"]`); ok('Đổi đáp án trước khi nộp', w.s === other); ok('Chưa nộp: thống kê vẫn 0', Store.stats().atts.length === 0);
    await click('.rh [data-act=submit]'); ok('Cảnh báo còn 1 câu', dlg().textContent.includes('1 câu trắc nghiệm')); await yes(); const g = Core.grade(Store.st, Store.session(s.id)); ok('5 đúng, 1 sai, 1 trống = 7,14', g.right === 5 && g.wrong === 1 && g.blank === 1 && main().querySelector('.score b').textContent === '7,14', JSON.stringify(g));
    ok('Trang kết quả đánh dấu đúng', main().querySelectorAll('.rq').length === 7 && main().querySelectorAll('.rq .opt.no').length === 1 && main().querySelectorAll('.rq .opt.ok').length === 7); await chg('#rf', 'blank'); ok('Lọc câu bỏ trống', main().querySelectorAll('.rq').length === 1);
    await click('[data-act=retry]'); await wait(60); const r = sess(); ok('Làm lại: bài mới, đáp án trống, có liên kết', r.id !== s.id && r.parent === s.id && r.items.every(i => !i.s)); for (const i of r.items) i.s = Q.get(i.q).key; await click('.rh [data-act=submit]'); await yes(); ok('Lần 2 đạt 10, có bảng các lần làm', main().querySelector('.score b').textContent === '10' && main().textContent.includes('Các lần làm bài này')); ok('Tổng câu đã làm vẫn là 7', cAgg().done === 7);
    await nav('lich-su'); ok('Lịch sử có 2 bài', main().querySelectorAll('[data-chg=cmp]').length === 2); await click(main().querySelectorAll('[data-chg=cmp]')[0]); await click(main().querySelectorAll('[data-chg=cmp]')[1]); ok('So sánh hai bài', main().textContent.includes('So sánh hai bài') && main().textContent.includes('2 câu từ chưa đúng thành đúng'), main().textContent.slice(0, 500));
    ok('CSV thoát ký tự đúng', csv([['a"b', '=1+1', 'x,y']]) === '﻿"a""b","\'=1+1","x,y"'); await click('[data-act=delS]'); ok('Xóa bài có xác nhận', dlg().open); await yes(); ok('Xóa một bài', Store.done().length === 1);
  });

  await T('thi thử', async () => {
    reset(); await nav('thi-thu'); await chg('#exn', 'x'); await chg('#excn', '999'); await click('[data-act=examStart]'); ok('Chặn số câu vượt ngân hàng', route()[0] === 'thi-thu' && document.querySelector('#exErr').textContent.includes('180')); await chg('#excn', '12'); await chg('#exmin', '0'); await click('[data-act=examStart]'); ok('Chặn thời gian 0', document.querySelector('#exErr').textContent.includes('thời gian')); await chg('#exmin', '10'); await chg('#exes', '2'); await click('[data-act=examStart]'); await wait(60);
    const s = sess(); ok('Đề 12 câu + 2 tự luận, 600 giây', s.items.length === 12 && s.essays.length === 2 && s.limit === 600 && new Set(s.items.map(i => i.q)).size === 12); ok('Không có gợi ý, không lộ đáp án', !main().querySelector('.exp')); const t1 = document.querySelector('#clk').textContent; await wait(2200); ok('Đồng hồ đếm lùi', document.querySelector('#clk').textContent < t1 || t1 === '10:00', t1 + ' -> ' + document.querySelector('#clk').textContent);
    s.items.slice(0, 3).forEach(i => i.s = Q.get(i.q).key); await click('[data-act=flag]'); ok('Đánh dấu phân vân', s.items[0].m === 1); await click('.qg [data-p="12"]'); type('#exE', 'bài viết thử'); Store.flush();
    ok('Bài thi được lưu vào trình duyệt', saved().sessions[0].items.filter(i => i.s).length === 3 && saved().sessions[0].essays[0].text === 'bài viết thử'); Store.load(); render(); ok('Nạp lại: còn nguyên đáp án, vị trí, hạn giờ', sess().items.filter(i => i.s).length === 3 && sess().pos === 12 && sess().deadline === s.deadline);
    await nav('ly-thuyet'); ok('Rời bài thi có thanh nhắc', !document.querySelector('#exbar').hidden); await nav('lam-bai/' + s.id); await click('.rh [data-act=submit]'); ok('Cảnh báo 9 câu và 1 tự luận chưa trả lời', /9 câu trắc nghiệm.*1 câu tự luận/.test(dlg().textContent)); closeDlg(); await wait();
    sess().deadline = Date.now() - 1; sess().created = sess().deadline - 600000; tick(); await wait(80); const d = Store.session(s.id); ok('Hết giờ tự nộp, sang trang kết quả', d.finished && d.auto && route()[0] === 'ket-qua' && d.elapsed === 600, d.elapsed); const g = Core.grade(Store.st, d); ok('3 đúng, 9 trống = 2,5 điểm', g.right === 3 && g.blank === 9 && g.score === 2.5); ok('Bài tự luận trong đề chuyển sang mục tự luận', Store.st.essays[d.essays[0].q].text === 'bài viết thử' && !Store.st.essays[d.essays[1].q]);
    await nav('thi-thu'); await chg('#exch', '1'); await click('[data-chg=exL][data-v=VDC]'); ok('Lọc mức độ: Chương 1 có 8 câu Vận dụng cao', examPool(examCfg()).length === 8); await chg('#exorder', 'doc'); await chg('#exn', 'x'); await chg('#excn', '8'); await chg('#exes', '0'); await click('[data-act=examStart]'); await wait(60); ok('Đề theo thứ tự tài liệu', sess().items.map(i => i.q).join() === BANK.mcq.filter(q => q.level === 'VDC').map(q => q.id).join());
  });

  await T('tự luận', async () => {
    reset(); await nav('tu-luan/C2-E02'); ok('Chưa hoàn thành thì ẩn đáp án', !main().querySelector('.pts')); await click('[data-act=esHint]'); ok('Gợi ý từ tài liệu', dlg().textContent.includes('Xác định lĩnh vực đánh giá')); closeDlg(); await click('[data-act=esDone]'); ok('Bài trống không được tính hoàn thành', !Core.essayDone(Store.st, 'C2-E02'));
    type('#es', 'Bước 1...'); Store.flush(); ok('Tự lưu bài viết', saved().essays['C2-E02'].text === 'Bước 1...'); await click('[data-act=esDone]'); ok('Hoàn thành: checklist 7 ý', main().querySelectorAll('.pts input').length === 7); await click(main().querySelector('.pts input')); ok('Đếm ý đã có', document.querySelector('#ckn').textContent === '1'); await chg('#slf', '3'); ok('Tự đánh giá', Store.st.essays['C2-E02'].self === 3);
    await click('[data-act=esRedo]'); ok('Làm lại: giữ bản cũ, vẫn tính 1 câu', document.querySelector('#es').value === '' && Store.st.essays['C2-E02'].history.length === 1 && cAgg().esDone === 1);
    let n = 0; for (const x of BANK.essays) { await nav('tu-luan/' + x.id); Essay.get(x.id).seen = true; render(); if (main().querySelectorAll('.pts input').length === x.points.length) n++; } ok('24 câu tự luận đều có đề, đáp án/định hướng và checklist', n === 24, n);
  });

  await T('flashcard', async () => {
    await nav('flashcard'); await click('[data-act=fcStart][data-m=all]'); const id = LOCAL.fc.q[0], n = LOCAL.fc.q.length; await key(' '); await wait(320); ok('Phím cách lật thẻ', LOCAL.fc.flip && main().querySelector('.rate .r0')); await key('1'); ok('“Chưa nhớ” quay lại sau 3 thẻ', LOCAL.fc.q[3] === id && LOCAL.fc.q.length === n && Store.st.cards[id].l === 0);
    await click('[data-act=fcFlip]'); await wait(320); await click('[data-act=fcRate][data-l="3"]'); ok('“Thành thạo” rời bộ', LOCAL.fc.q.length === n - 1); await click('[data-act=fcEnd]'); const dk = Core.deck(Store.st, CARDS, true, rng); ok('Lần sau thẻ chưa nhớ lên đầu, thẻ thành thạo xuống cuối', dk[0] === id && Store.st.cards[dk[n - 1]].l === 3); ok('Nhật ký thẻ theo ngày', Store.st.cardLog[dkey()] === 2);
  });

  await T('sửa đáp án', async () => {
    reset(); await nav('du-lieu'); ok('Danh sách 100 câu cần rà soát', main().querySelectorAll('.exq').length === 100); document.querySelector('#kt').value = BANK.mcq.filter(q => q.src === 'proposed').slice(0, 10).map(q => q.no + (q.no === 3 ? 'A' : q.key)).join(' '); await click('[data-act=keyBulk]'); ok('Xem trước khác biệt', dlg().textContent.includes('1 câu khác')); await yes(); ok('Áp dụng 10 đáp án', Object.keys(Store.st.keys).length === 10 && Core.keyOf(Store.st, Q.get('C2-Q003')) === 'A' && nProposed() === 90);
    await chg('#as', 'verified'); await click('[data-act=keyEdit][data-id="C2-Q003"]'); document.querySelector('#dlg button[value=reset]').click(); await wait(60); ok('Trả về đáp án ban đầu', Core.keyStatus(Store.st, Q.get('C2-Q003')) === 'proposed' && Core.keyOf(Store.st, Q.get('C2-Q003')) === 'C');
  });

  await T('phân tích và đề xuất', async () => {
    reset(); const { qst } = Store.stats(), sw = Core.strongWeak(Store.st, qst); ok('Chưa có dữ liệu thì không kết luận mạnh yếu', !sw.strong && !sw.weak); await nav('phan-tich'); ok('Trang phân tích trống khi chưa làm bài', main().textContent.includes('Chưa có dữ liệu')); ok('Đề xuất ban đầu toàn câu mới', Object.keys(Core.recommend(Store.st, qst, 20).why).join() === '1');
    const mk = (ids, right, at) => Store.st.sessions.push(Core.finish({ ...Core.newSession({ qids: ids, kind: 'set', title: 't' }, at, rng), items: ids.map(q => ({ q, o: L4, s: right ? Q.get(q).key : wrongOf(Q.get(q)), at })) }, at + 1000)), now = Date.now(), ids = t => TP.get(t).qs.map(q => q.id);
    mk(ids('1.1').slice(0, 3), false, now - 9e6); Store.touch(); ok('3 lượt sai: chưa đủ để kết luận yếu', !Core.strongWeak(Store.st, Store.stats().qst).weak); mk(ids('1.2'), true, now - 8e6); mk(ids('1.4'), false, now - 7e6); Store.touch(); const w = Core.strongWeak(Store.st, Store.stats().qst); ok('Đủ dữ liệu: mạnh 1.2, yếu 1.4', w.strong.t.id === '1.2' && w.weak.t.id === '1.4');
    const r = Core.recommend(Store.st, Store.stats().qst, 20); ok('Đề xuất trộn câu mới và câu sai, không trùng', r.why[1] >= 10 && r.why[2] >= 5 && new Set(r.ids).size === 20, JSON.stringify(r.why)); render(); ok('Trang phân tích có biểu đồ', main().querySelectorAll('svg.chart').length === 2);
  });

  await T('kế hoạch', async () => {
    reset(); const now = new Date(2026, 11, 7, 8).getTime(), st = Store.st, mk = (minutes, t = now) => Core.buildPlan(st, new Map(), { minutes, perQ: 1, perE: 10 }, t), p = mk(240); ok('Từ 07/12: kế hoạch gồm ngày 07 và 08/12', p.days.map(d => d.date).join() === '2026-12-07,2026-12-08'); const tot = p.days.map(d => d.tasks.reduce((a, t) => a + t.min, 0)); ok('Không vượt số phút mỗi ngày', tot.every(x => x <= 242), tot.join());
    const tk = x => x.days.flatMap(d => d.tasks).filter(t => t.type === 'mcq'), qs = tk(p).flatMap(t => t.qs); ok('Câu trong kế hoạch không trùng, khớp số phủ', new Set(qs).size === qs.length && qs.length === p.cover.placedQ); const s2 = mk(60); ok('Ít thời gian: báo chưa phủ hết, vẫn chia cho nhiều chủ đề', s2.cover.placedQ < 180 && new Set(tk(s2).map(t => t.topic)).size >= 10, JSON.stringify(s2.cover) + tk(s2).map(t => t.topic)); const full = mk(p.cover.needPerDay + 10); ok('Số phút gợi ý đủ phủ gần hết', full.cover.placedQ >= 170, JSON.stringify([p.cover, full.cover]));
    ok('Sau ngày thi không lập kế hoạch', mk(60, new Date(2026, 11, 10).getTime()) === null); ok('Đúng ngày thi vẫn có kế hoạch 1 ngày', mk(60, new Date(2026, 11, 9, 6).getTime()).days.length === 1);
    st.settings.examDate = addDays(dkey(), 3); LOCAL.po = null; await nav('ke-hoach'); await chg('#pf', dkey()); await chg('#pm', '5'); await click('[data-act=planMake]'); ok('Chặn số phút quá nhỏ', !st.plan && !!document.querySelector('#poErr').textContent); await chg('#pm', '120'); await click('[data-act=planMake]'); ok('Tạo kế hoạch', Store.st.plan.days.length === 3); const t = Store.st.plan.days[0].tasks.find(x => x.type === 'mcq'); await click(`[data-act=taskGo][data-id="${t.id}"]`); await wait(60); const s = sess(); ok('Làm nhiệm vụ mở đúng câu', s.items.map(i => i.q).join() === t.qs.join());
    for (const i of s.items) { i.s = 'A'; i.c = 1; i.at = Date.now(); } Store.submit(s.id); await nav('ke-hoach'); const box = document.querySelector(`[data-chg=task][data-id="${t.id}"]`); ok('Nhiệm vụ tự hoàn thành sau khi làm bài', box.checked && box.disabled); const m = document.querySelector('[data-chg=task]:not(:disabled):not(:checked)'), mid = m.dataset.id; await click(m); ok('Tự tích nhiệm vụ', Store.st.plan.days.flatMap(d => d.tasks).find(x => x.id === mid).man === true);
  });

  await T('sao lưu', async () => {
    const before = JSON.stringify(Store.st), V2 = x => Core.validate(x), r = V2(JSON.parse(JSON.stringify({ app: 'EAM4004', state: Store.st }))); ok('Xuất rồi nhập giữ nguyên dữ liệu', JSON.stringify(r.state) === before); ok('Từ chối file lạ và file hỏng', [{}, null, { app: 'EAM4004', state: { sessions: [{ id: 1 }] } }, { app: 'EAM4004', state: { v: 1, sessions: [], keys: { zzz: { key: 'A' } } } }].every(x => V2(x).err));
    let blob; const cr = URL.createObjectURL, ac = HTMLAnchorElement.prototype.click; URL.createObjectURL = b => { blob = b; return cr(b); }; HTMLAnchorElement.prototype.click = function () { }; A.expJson(); HTMLAnchorElement.prototype.click = ac; URL.createObjectURL = cr; const file = new File([await blob.text()], 'a.json'), n = Store.st.sessions.length;
    await nav('cai-dat'); await click('[data-act=wipe]'); ok('Xóa dữ liệu có hộp xác nhận', dlg().open && Store.st.sessions.length === n); await yes(); ok('Đã xóa', Store.st.sessions.length === 0 && !Store.st.plan); C.impFile({ files: [file], value: '' }); await wait(200); await yes(); ok('Nhập lại từ file JSON', Store.st.sessions.length === n && !!Store.st.plan); ok('Có điểm khôi phục trước khi xóa', Store.snaps().some(s => s.label === 'Trước khi xóa'));
    localStorage.setItem(KEY, '{hỏng'); Store.load(); ok('Dữ liệu hỏng: khôi phục từ bản sao, giữ bản hỏng', Array.isArray(Store.st.sessions) && Object.keys(localStorage).some(k => k.startsWith('eam4004:hong-'))); const m = Core.migrate({ v: 1, sessions: [], settings: { theme: 'dark' }, marks: { 'C1-Q01': 1 }, truongLa: 5 }); ok('Bản cũ thiếu trường: bổ sung, không xóa dữ liệu', m.settings.theme === 'dark' && !!m.settings.examDate && m.marks['C1-Q01'] === 1 && m.truongLa === 5 && !!m.cards);
  });

  await T('mọi trang', async () => {
    reset(); const pages = ['', 'trac-nghiem', 'tu-luan', 'thi-thu', 'flashcard', 'cau-sai', 'phan-tich', 'lich-su', 'ke-hoach', 'cai-dat', 'du-lieu', ...BANK.topics.map(t => 'ly-thuyet/' + t.id), ...FORMULAS.map(f => 'cong-thuc/' + f.id)], over = [], dead = [], un = [];
    const scan = p => {
      if (document.documentElement.scrollWidth > innerWidth + 1) over.push(p); for (const [a, o] of [['act', A], ['chg', C], ['inp', I]]) main().querySelectorAll(`[data-${a}]`).forEach(b => o[b.dataset[a]] || dead.push(p + ':' + b.dataset[a]));
      main().querySelectorAll('a[href^="#/"]').forEach(a => { const r = a.getAttribute('href').slice(2).split('/')[0]; if (!V[r]) dead.push(p + ':' + r); }); if (/undefined|NaN|\[object/.test(main().innerText)) un.push(p);
    };
    for (const p of pages) { await nav(p); scan(p); }
    const s = Core.newSession({ qids: BANK.mcq.map(q => q.id), kind: 'practice', title: 'Quét 180 câu', shO: 1 }); Store.st.sessions.push(s); await nav('lam-bai/' + s.id); for (let k = 0; k < 180; k++) { s.pos = k; s.items[k].s = 'A'; s.items[k].c = k % 2; s.items[k].at = Date.now(); render(); scan('câu ' + (k + 1)); } Store.touch(); Store.submit(s.id); await nav('ket-qua/' + s.id); scan('kết quả'); for (const p of ['', 'cau-sai', 'phan-tich', 'lich-su', 'ke-hoach', 'trac-nghiem']) { await nav(p); scan(p + ' (có dữ liệu)'); }
    ok(`Không tràn ngang ở ${pages.length} trang, 180 câu và trang có dữ liệu (rộng ${innerWidth}px)`, !over.length, over.join()); ok('Mọi nút và liên kết đều có xử lý', !dead.length, dead.join()); ok('Không có giá trị undefined, NaN', !un.length, un.join()); ok('Không lỗi JavaScript', !errs.length, errs.join());
  });
  const p = document.createElement('pre'); p.textContent = log.join('\n') + `\n\nTỔNG: ${log.filter(x => x[0] === 'Đ').length} đạt, ${log.filter(x => x[0] === 'L').length} lỗi`; document.body.append(p); fetch('http://127.0.0.1:8766/', { method: 'POST', mode: 'no-cors', body: p.textContent });
})();
