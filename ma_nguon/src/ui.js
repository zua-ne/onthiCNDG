/* THÀNH PHẦN GIAO DIỆN DÙNG CHUNG */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* chỉ đổi cách hiển thị chỉ số dưới (p_i -> p với i ở dưới), không đổi nội dung */
const fmt = s => esc(s).replace(/([A-Za-zσρ])_(i|H|L|X|T|E|cũ|mới)/g, '<span class="mv">$1<sub>$2</sub></span>').replace(/\n/g, '<br>');
const tex = (s, d) => katex.renderToString(s, { throwOnError: false, strict: false, displayMode: !!d });
const mix = s => s.split('$').map((p, i) => i % 2 ? tex(p) : fmt(p)).join('');
const pct = x => x == null ? '–' : num(x * 100, 1) + '%';
const sc = x => x == null ? '–' : num(x, 2);
const hms = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
const dur = s => { s = Math.floor(s); if (s < 60) return s + ' giây'; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} giờ ${m} phút` : `${m} phút`; };
const dt = t => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dd = k => k.split('-').reverse().join('/');
const wd = k => ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date(k + 'T12:00').getDay()];
const tname = id => `${TP.get(id).ch === 1 ? 'Nhóm ' + id.slice(2) : id}. ${TP.get(id).name}`;

const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', book: '<path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.500 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.500v14"/>',
  quiz: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1.200 1.200L6.500 5M3 12l1.200 1.200L6.500 11M3 18l1.200 1.200L6.500 17"/>', pen: '<path d="M4 20h4L19.500 8.500a2.100 2.100 0 0 0-3-3L5 17z"/><path d="m14.500 7.500 3 3M13 20h8"/>',
  timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.500M9.500 3h5"/>', sigma: '<path d="M18 7V4H6l7 8-7 8h12v-3"/>', cards: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v12"/>',
  wrong: '<path d="M6 3h12a1 1 0 0 1 1 1v17H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="m9.500 8.500 5 5M14.500 8.500l-5 5"/>', chart: '<path d="M4 20V4M4 20h16M8.500 16v-4M13 16V8M17.500 16v-6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  plan: '<rect x="3.500" y="5" width="17" height="16" rx="2"/><path d="M3.500 10h17M8 3v4M16 3v4M8.500 15l2.200 2.200 4.300-4.200"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
  flag: '<path d="M5 21V4h12l-2 4 2 4H5"/>', flagOn: '<path d="M5 21V4h12l-2 4 2 4H5" fill="currentColor"/>', left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  side: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><path d="M9.500 4.500v15"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>', moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
  play: '<path d="M7 4.500v15l12-7.500z"/>', redo: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>', down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15"/>', up: '<path d="M12 16V5M7.500 9 12 4.500 16.500 9M4.500 20h15"/>', trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13"/>', warn: '<path d="M12 4 2.500 20h19zM12 10v4.500M12 17.300v.2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.600v.2"/>', bulb: '<path d="M9.500 18h5M10 21h4M8.500 15c-1.500-1.200-2.500-3-2.500-5a6 6 0 0 1 12 0c0 2-1 3.800-2.500 5z"/>', minus: '<path d="M6 12h12"/>', note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* tên hành động + tham số -> thuộc tính */
const act = (n, o = {}) => `data-act="${n}"` + Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (label, n, o = {}, cls = '', icon = '') => `<button type="button" class="btn ${cls}" ${act(n, o)}>${icon ? ic(icon) : ''}<span>${label}</span></button>`;
const link = (label, href, cls = '', icon = '') => `<a class="btn ${cls}" href="#/${href}">${icon ? ic(icon) : ''}<span>${label}</span></a>`;
const bar = (v, label, cls = '') => `<div class="bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((v || 0) * 100)}" aria-label="${esc(label)}"><i style="width:${(v || 0) * 100}%"></i></div>`;
const empty = (t, d, a = '') => `<div class="empty"><h3>${t}</h3><p>${d}</p>${a ? `<div class="row">${a}</div>` : ''}</div>`;
const head = (t, d = '', a = '') => `<header class="ph"><div><h1>${t}</h1>${d ? `<p>${d}</p>` : ''}</div>${a ? `<div class="row">${a}</div>` : ''}</header>`;
const tag = (t, c = '') => `<span class="tag ${c}">${t}</span>`;
const lvTag = q => q.level ? tag(LEVELS[q.level]) : '';
const keyTag = q => ({ proposed: tag('Đáp án đề xuất', 'amber'), verified: tag('Đáp án bạn đã xác nhận', 'blue'), edited: tag('Đáp án bạn đã sửa', 'blue'), doc: '' }[Core.keyStatus(Store.st, q)]);
const sel = (name, val, opts, attrs = '') => `<select id="${name}" ${attrs}>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const chk = (label, on, attrs) => `<label class="chk"><input type="checkbox" ${on ? 'checked' : ''} ${attrs}><span>${label}</span></label>`;
const topicOpts = (all = 'Tất cả chủ đề') => [['', all], ['c1', 'Chương 1 (tất cả)'], ...BANK.topics.filter(t => t.ch === 1).map(t => [t.id, tname(t.id)]), ['c2', 'Chương 2 (tất cả)'], ...BANK.topics.filter(t => t.ch === 2).map(t => [t.id, tname(t.id)])];
const inTopic = (t, f) => !f || (f === 'c1' && t[0] === '1') || (f === 'c2' && t[0] === '2') || t === f;

/* nguồn: bấm để xem câu gốc */
const refLabel = id => { const x = Q.get(id) || ES.get(id); return (x.ch === 1 ? 'Ch.1 ' : 'Ch.2 ') + (x.ch === 1 && ES.has(id) ? 'TL' + x.no : x.label.replace('Câu ', '').replace('2.4-', '').replace(/^(\d)/, 'Câu $1')); };
const refs = s => (s || '').split(' ').filter(Boolean).length ? `<span class="refs">${s.split(' ').filter(Boolean).map(id => { const p = Q.has(id) && Core.keyStatus(Store.st, Q.get(id)) === 'proposed'; return `<button type="button" class="ref${p ? ' p' : ''}" ${act('ref', { id })} title="${p ? 'Câu này chỉ có đáp án đề xuất, cần kiểm tra' : 'Xem câu gốc'}">${refLabel(id)}</button>`; }).join('')}</span>` : '';
const table = (h, rows, r = '') => `<div class="tw"><table><thead><tr>${h.map(x => `<th scope="col">${fmt(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(w => `<tr>${w.map((c, i) => i ? `<td>${fmt(c)}</td>` : `<th scope="row">${fmt(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>${refs(r)}`;

/* phần giải thích + trạng thái đáp án của một câu (chỉ gọi khi được phép lộ đáp án) */
function explain(q, order) {
  const st = Store.st, ks = Core.keyStatus(st, q), key = Core.keyOf(st, q), moved = order && order.join('') !== 'ABCD', pos = order ? L4[order.indexOf(key)] : key;
  let h = `<div class="exp"><h4>${ic('bulb')}Giải thích</h4>`;
  h += `<p><b>${ks === 'proposed' ? 'Đáp án đề xuất' : 'Đáp án đúng'}: ${pos}</b>${moved ? ` <span class="mut">(phương án ${key} theo thứ tự gốc)</span>` : ''}</p>`;
  if (q.exp) h += `<p>${fmt(q.exp)}</p>` + (moved && /(^|[^\p{L}])[A-D]([^\p{L}]|$)/u.test(q.exp) ? '<p class="mut sm">Các chữ A, B, C, D trong lời giải thích là thứ tự gốc của tài liệu, ghi ở cuối mỗi phương án.</p>' : '');
  if (ks === 'edited') h += `<p class="note">Tài liệu ghi đáp án ${q.key}. Bạn đã sửa thành ${key}.</p>`;
  if (q.src === 'proposed') h += `<div class="note ${ks === 'proposed' ? 'amber' : ''}"><p><b>${ks === 'proposed' ? 'Tài liệu gốc không kèm đáp án và giải thích cho câu này.' : `Bạn đã xác nhận đáp án ${key}.`}</b> ${ks === 'proposed' ? `Đáp án ${q.key} là đề xuất, cần đối chiếu với bài giảng.` : ''}</p>${key === q.key ? `<p>Căn cứ (${{ T: 'có trong tài liệu', G: 'suy ra gián tiếp từ tài liệu', L: 'chỉ dựa vào loại trừ' }[q.basis.lv]}): ${fmt(q.basis.note)} ${refs(q.basis.refs.join(' '))}</p>` : `<p>Đáp án đề xuất ban đầu là ${q.key}.</p>`}</div>`;
  h += `<div class="row sm">${ks === 'proposed' ? btn('Xác nhận đáp án', 'keyOk', { id: q.id }, 'sm', 'check') : ''}${btn('Sửa đáp án', 'keyEdit', { id: q.id }, 'sm ghost', 'pen')}</div>`;
  return h + '</div>';
}
const optRow = (q, l, i, cls, extra = '', attrs = '', tagName = 'div') => `<${tagName} class="opt ${cls}" ${attrs}><b class="k">${L4[i]}</b><span class="t">${fmt(q.opts[L4.indexOf(l)])}</span>${extra}</${tagName}>`;
/* câu đã lộ đáp án, dùng cho kết quả, sổ câu sai, nguồn */
function reviewQ(q, order, sel, o = {}) {
  const key = Core.keyOf(Store.st, q), moved = order.join('') !== 'ABCD';
  return `<div class="stem">${ctxBox(q)}${fmt(q.stem)}</div><div class="opts">${order.map((l, i) => optRow(q, l, i, l === key ? 'ok' : l === sel ? 'no' : '', `<span class="st">${l === key ? ic('check') + (Core.keyStatus(Store.st, q) === 'proposed' ? 'Đáp án đề xuất' : 'Đáp án đúng') : ''}${l === sel && l !== key ? ic('x') + 'Bạn chọn' : l === sel ? ' · Bạn chọn' : ''}${moved ? ` <em>gốc: ${l}</em>` : ''}</span>`)).join('')}</div>${o.noexp ? '' : explain(q, order)}`;
}
const ctxBox = q => q.ctx ? `<details class="ctx" open><summary>Tình huống ở ${Q.get(q.ctx).label}</summary><p>${fmt(Q.get(q.ctx).stem)}</p></details>` : '';
const modelBlocks = m => m.map(b => b.p ? `<p>${fmt(b.p)}</p>` : table(b.tbl[0], b.tbl.slice(1))).join('');

/* ----- biểu đồ SVG ----- */
function dayChart(atts, days = 14) {
  const today = dkey(), keys = Array.from({ length: days }, (_, i) => addDays(today, i - days + 1)), m = {};
  for (const a of atts) { const k = dkey(a.at); (m[k] = m[k] || [0, 0])[a.ok ? 0 : 1]++; }
  const rows = keys.map(k => [k, ...(m[k] || [0, 0])]), max = Math.max(5, ...rows.map(r => r[1] + r[2])), step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(s => max / s <= 5) || 1000, top = Math.ceil(max / step) * step;
  const W = 640, H = 220, L = 34, B = 26, T = 10, y = v => T + (H - T - B) * (1 - v / top), bw = (W - L) / days, w = Math.min(24, bw * .6);
  let g = ''; for (let v = 0; v <= top; v += step) g += `<line class="grid" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  rows.forEach(([k, r, w2], i) => {
    const x = L + bw * i + (bw - w) / 2, n = r + w2, hR = (H - T - B) * r / top, hW = (H - T - B) * w2 / top, gap = r && w2 ? 2 : 0;
    if (r) g += `<rect class="s-ok" x="${x}" y="${y(0) - hR}" width="${w}" height="${hR}" rx="${Math.min(3, hR / 2)}"/>`;
    if (w2) g += `<rect class="s-no" x="${x}" y="${y(n)}" width="${w}" height="${Math.max(1, hW - gap)}" rx="${Math.min(3, hW / 2)}"/>`;
    if (i % 2 === (days - 1) % 2) g += `<text x="${x + w / 2}" y="${H - 7}" text-anchor="middle">${k.slice(8)}/${k.slice(5, 7)}</text>`;
    g += `<rect class="hit" x="${L + bw * i}" y="${T}" width="${bw}" height="${H - T - B}" data-tip="${dd(k)}|${n ? `${r} đúng, ${w2} sai|Tỷ lệ đúng ${pct(r / n)}` : 'Không làm bài'}"/>`;
  });
  const has = rows.filter(r => r[1] + r[2]);
  return `<div class="legend"><span><i class="ok"></i>Đúng</span><span><i class="no"></i>Sai</span></div><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Số lượt trả lời đúng và sai trong ${days} ngày gần nhất">${g}</svg><details class="sm"><summary>Xem dạng bảng</summary>${table(['Ngày', 'Đúng', 'Sai', 'Tỷ lệ đúng'], has.map(r => [dd(r[0]), String(r[1]), String(r[2]), pct(r[1] / (r[1] + r[2]))]))}</details>`;
}
function lineChart(pts, label) {       // pts: [{v:0..1, t:tiêu đề, d:phụ đề}]
  const W = 640, H = 210, L = 42, B = 24, T = 14, R = 14, x = i => pts.length < 2 ? (L + W - R) / 2 : L + (W - L - R) * i / (pts.length - 1), y = v => T + (H - T - B) * (1 - v);
  let g = [0, .25, .5, .75, 1].map(v => `<line class="grid" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('');
  g += `<polyline class="ln" points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}"/>` + pts.map((p, i) => `<circle class="pt" cx="${x(i)}" cy="${y(p.v)}" r="4.500"/>${i === pts.length - 1 ? `<text class="dl" x="${Math.min(x(i), W - 22)}" y="${y(p.v) > 30 ? y(p.v) - 10 : y(p.v) + 20}" text-anchor="middle">${pct(p.v)}</text>` : ''}<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${pts.length <= 12 || i % 2 === 0 ? i + 1 : ''}</text><rect class="hit" x="${x(i) - 14}" y="${T}" width="28" height="${H - T - B}" data-tip="${esc(p.t)}|${esc(p.d)}"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}</svg>`;
}
const hbar = (label, a, sub) => `<div class="hb" ><span class="hl">${esc(label)}</span><div class="ht">${a.done ? `<i style="width:${a.acc * 100}%"></i>` : ''}</div><span class="hv">${a.done ? `<b>${pct(a.acc)}</b> <small>${a.right}/${a.done} câu</small>` : '<small>Chưa làm</small>'}${sub ? `<small class="hs">${sub}</small>` : ''}</span></div>`;

/* ----- hộp thoại, thông báo ----- */
const UI = window.UI = {
  dlg(html, cls = '') { const d = document.getElementById('dlg'); if (d.open) d.close('x'); d.className = cls; d.innerHTML = html; d.returnValue = ''; d.showModal(); return d; },
  confirm(title, body, yes, danger) {
    return new Promise(res => { const d = UI.dlg(`<form method="dialog"><h2>${title}</h2><div class="db">${body}</div><div class="row end"><button class="btn" value="no">Quay lại</button><button class="btn ${danger ? 'danger' : 'pri'}" value="yes">${yes}</button></div></form>`); d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }); });
  },
  show(title, body) { UI.dlg(`<form method="dialog"><h2>${title}</h2><div class="db">${body}</div><div class="row end"><button class="btn" value="no">Đóng</button></div></form>`, 'wide'); },
  toast(t, c = '') { const b = document.getElementById('toasts'), e = document.createElement('div'); e.className = 'toast ' + c; e.textContent = t; b.append(e); setTimeout(() => e.remove(), 4200); },
  storageWarn() { document.getElementById('swarn').hidden = false; },
  download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
