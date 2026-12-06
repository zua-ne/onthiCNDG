/* LƯU TRỮ — localStorage. Khóa cố định nên cập nhật website không làm mất tiến độ. */
const KEY = 'eam4004:state', SNAP = 'eam4004:snaps';
const Store = {
  st: null, ok: true, dirty: false, timer: null, cache: null, notice: '',
  raw(k) { try { return localStorage.getItem(k); } catch (e) { Store.ok = false; return null; } },
  put(k, v) {
    try { localStorage.setItem(k, v); Store.ok = true; return true; }
    catch (e) { try { localStorage.removeItem(SNAP); localStorage.setItem(k, v); return true; } catch (e2) { Store.ok = false; return false; } }
  },
  load() {
    const r = Store.raw(KEY);
    if (!r) { Store.st = Core.emptyState(); if (Store.ok) Store.ok = Store.put('eam4004:test', '1'); return; }
    try { const o = JSON.parse(r); if (!Array.isArray(o.sessions)) throw 0; Store.st = Core.migrate(o); Store.autoSnap(r); }
    catch (e) {
      Store.put('eam4004:hong-' + Date.now(), r);                 // giữ lại bản hỏng, không xóa
      const s = Store.snaps()[0]; Store.st = s ? Core.migrate(JSON.parse(s.data)) : Core.emptyState();
      Store.notice = s ? 'Dữ liệu chính bị hỏng. Đã khôi phục từ bản sao lưu gần nhất.' : 'Dữ liệu cũ không đọc được. Bản gốc vẫn được giữ lại trong trình duyệt.'; Store.dirty = true;
    }
  },
  snaps() { try { return JSON.parse(Store.raw(SNAP) || '[]'); } catch (e) { return []; } },
  snap(label, data) { const l = Store.snaps(); l.unshift({ at: Date.now(), label, data: data || JSON.stringify(Store.st) }); for (let n = 4; n > 0; n--) try { localStorage.setItem(SNAP, JSON.stringify(l.slice(0, n))); return true; } catch (e) { /* thiếu chỗ: bớt bản cũ */ } return false; },
  autoSnap(raw) { const l = Store.snaps(); if (!l.some(s => s.label === 'Tự động' && dkey(s.at) === dkey())) Store.snap('Tự động', raw); },
  /* gọi sau mỗi thay đổi trạng thái */
  touch(now) { Store.dirty = true; Store.cache = null; if (now) return Store.flush(); clearTimeout(Store.timer); Store.timer = setTimeout(Store.flush, 250); },
  tickSave() { Store.dirty = true; },                            // chỉ cộng thời gian: không cần tính lại thống kê
  flush() { if (!Store.dirty) return; clearTimeout(Store.timer); if (Store.put(KEY, JSON.stringify(Store.st))) Store.dirty = false; else if (window.UI) UI.storageWarn(); },
  stats() { if (!Store.cache) { const atts = Core.attempts(Store.st); Store.cache = { atts, qst: Core.qstats(atts) }; } return Store.cache; },
  replace(st) { Store.st = st; Store.touch(true); },
  session: id => Store.st.sessions.find(s => s.id === id),
  drafts: () => Store.st.sessions.filter(s => !s.finished).sort((a, b) => b.updated - a.updated),
  done: () => Store.st.sessions.filter(s => s.finished).sort((a, b) => b.finished - a.finished),
  submit(id, auto) {
    const i = Store.st.sessions.findIndex(s => s.id === id), s = Store.st.sessions[i]; if (!s || s.finished) return s;
    const r = Core.finish(s, Date.now(), auto);
    if (r.kind === 'practice' && !r.items.length) { Store.st.sessions.splice(i, 1); Store.touch(true); return null; }
    Store.st.sessions[i] = r;
    for (const e of r.essays) if (e.text.trim()) Essay.complete(e.q, e.text, r.id);
    Store.touch(true); return r;
  },
};
const Essay = {
  get(id) { return Store.st.essays[id] = Store.st.essays[id] || { text: '', status: '', checks: {}, self: 0, history: [], at: 0 }; },
  archive(id) { const e = Essay.get(id); if (e.text.trim()) e.history.unshift({ text: e.text, checks: e.checks, self: e.self, at: e.at || Date.now(), done: e.status === 'done', from: e.from || null }); },
  complete(id, text, from) { const e = Essay.get(id); if (text !== undefined) { Essay.archive(id); e.text = text; e.checks = {}; e.self = 0; e.from = from; } e.status = 'done'; e.doneAt = e.at = Date.now(); },
  redo(id) { Essay.archive(id); Object.assign(Essay.get(id), { text: '', status: '', checks: {}, self: 0, at: Date.now(), from: null }); },
};
