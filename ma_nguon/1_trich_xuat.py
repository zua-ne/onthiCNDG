"""Trích xuất ngân hàng câu hỏi từ hai file Word -> src/bank.json. Chỉ dùng thư viện chuẩn.
Nội dung câu hỏi/phương án/đáp án/giải thích lấy nguyên văn từ document.xml, không chỉnh sửa."""
import zipfile, re, json, sys, pathlib
import xml.etree.ElementTree as ET
sys.stdout.reconfigure(encoding='utf8')
HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE.parent.parent
F1 = SRC / 'Bộ câu hỏi ôn tập - Chương 1 Tích hợp công nghệ trong đánh giá lớp học.docx'
F2 = SRC / 'De_on_tap_EAM4004_Chuong_2_130_cau_tai_lai.docx'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

def txt(p):
    o = ''
    for e in p.iter():
        if e.tag == W+'t': o += e.text or ''
        elif e.tag in (W+'tab', W+'br') and e.tag == W+'br': o += '\n'
    return o.strip()

def blocks(path):
    body = ET.fromstring(zipfile.ZipFile(path).read('word/document.xml')).find(W+'body')
    out = []
    for c in body:
        if c.tag == W+'p':
            st = c.find(W+'pPr/'+W+'pStyle')
            t = txt(c)
            if t: out.append(('p', st.get(W+'val') if st is not None else '', t))
        elif c.tag == W+'tbl':
            out.append(('t', '', [[' '.join(txt(p) for p in tc.iter(W+'p')).strip() for tc in r.findall(W+'tc')] for r in c.findall(W+'tr')]))
    return out

mcq, ess, warn = [], [], []
def opt_match(t): return re.match(r'^([A-D])\.\s+(.*)$', t, re.S)

# ---------- Chương 1 ----------
b1 = blocks(F1)
T1 = {}          # nhóm -> tên
part, grp, cur, e1, sol, quick = None, None, None, {}, {}, {}
ans1 = {}
for kind, st, t in b1:
    if kind == 'p' and st == 'Heading1':
        part = 'I' if t.startswith('PHẦN I.') else 'II' if t.startswith('PHẦN II.') else 'III' if t.startswith('PHẦN III') else part
        continue
    if part == 'I':
        if st == 'Heading2':
            m = re.match(r'Nhóm (\d+)\. (.*)', t); grp = int(m[1]); T1[grp] = m[2]; continue
        m = re.match(r'^Câu (\d+) \((NB|TH|VD|VDC)\)\. (.*)$', t, re.S)
        if m:
            cur = dict(id=f'C1-Q{int(m[1]):02d}', ch=1, topic=f'1.{grp}', no=int(m[1]), label=f'Câu {m[1]}', level=m[2], stem=m[3], opts={}); mcq.append(cur); continue
        m = opt_match(t)
        if m: cur['opts'][m[1]] = m[2]
        else: warn.append(('C1 dòng lạ phần I', t))
    elif part == 'II':
        m = re.match(r'^Câu (\d+) \((NB|TH|VDC|VD) – ([^)]*)\)\. (.*)$', t, re.S)
        if m: e1[int(m[1])] = dict(level=m[2], crit=m[3], stem=m[4])
        else: warn.append(('C1 dòng lạ phần II', t))
    elif part == 'III':
        if kind == 'p' and st == 'Heading2': sub = t[0]; continue
        if sub == 'A' and kind == 't':
            for r in t[1:]:
                for i in range(0, len(r), 2): quick[int(r[i])] = r[i+1]
        elif sub == 'B' and st != 'Heading3':
            m = re.match(r'^Câu (\d+) – ([A-D])\. (.*)$', t, re.S); sol[int(m[1])] = (m[2], m[3])
        elif sub == 'C':
            if st == 'Heading3':
                m = re.match(r'^Câu (\d+) \((\w+)\)\. (.*)$', t); ce = int(m[1]); ans1[ce] = dict(level=m[2], title=m[3], blocks=[])
            elif t == '' or (kind == 'p' and t.startswith('Gợi ý ôn tập:')): tips1 = t
            elif 'ce' in dir(): ans1[ce]['blocks'].append({'tbl': t} if kind == 't' else {'p': t})
for q in mcq:
    n = q['no']; k, ex = sol[n]
    if quick[n] != k: warn.append(('C1 đáp án mâu thuẫn', f'Câu {n}: bảng {quick[n]} / giải thích {k}'))
    q.update(key=quick[n], src='doc', exp=ex)
assert len(quick) == 60 and len(sol) == 60

# ---------- Chương 2 ----------
b2 = blocks(F2); part = None; T2 = {}; sol2 = {}; tl = {}
for kind, st, t in b2:
    if st == 'Heading1':
        part = {'III': 'dist', 'PHẦN A': 'A', 'PHẦN B. T': 'TL', 'PHẦN D': 'D', 'PHẦN B. B': 'BS', 'ĐÁP ÁN': 'KEY'}[next(k for k in ('PHẦN B. T','PHẦN B. B','PHẦN A','PHẦN D','ĐÁP ÁN','III') if t.startswith(k))]; tp = '2.4' if part == 'BS' else None; continue
    if part == 'dist' and kind == 't': dist = t
    elif part in ('A', 'BS'):
        if st == 'Heading2': tp = t[:3]; T2[tp] = t[5:]; continue
        m = re.match(r'^Câu (2\.4-BS)?(\d+)\. (.*)$', t, re.S)
        if m:
            n = int(m[2]); bs = bool(m[1])
            cur = dict(id=f'C2-BS{n:02d}' if bs else f'C2-Q{n:03d}', ch=2, topic=tp, no=n, label=f'Câu 2.4-BS{n}' if bs else f'Câu {n}', level=None, stem=m[3], opts={})
            if bs: cur['calc'] = 1
            mcq.append(cur); continue
        m = opt_match(t)
        if m: cur['opts'][m[1]] = m[2]
        else: warn.append(('C2 dòng giới thiệu', t))
    elif part == 'TL':
        m = re.match(r'^Câu TL(\d+)\. (.*)$', t, re.S)
        if m: ct = int(m[1]); tl[ct] = dict(stem=m[2])
        else: tl[ct]['hint'] = re.match(r'^Định hướng nội dung: (.*)$', t, re.S)[1]
    elif part == 'D': warn.append(('C2 trọng tâm', t))
    elif part == 'KEY':
        m = re.match(r'^Câu 2\.4-BS(\d+)\. Đáp án ([A-D])\. (.*)$', t, re.S); sol2[int(m[1])] = (m[2], m[3])
exec((HERE / 'dap_an_de_xuat.py').read_text('utf8'))   # PROPOSED: {số câu: (đáp án, mức căn cứ, nguồn, ghi chú)}
for q in mcq:
    if q['ch'] == 2:
        if q.get('calc'): q.update(key=sol2[q['no']][0], src='doc', exp=sol2[q['no']][1])
        else:
            k, lv, refs, note = PROPOSED[q['no']]
            q.update(key=k, src='proposed', exp=None, basis=dict(lv=lv, refs=refs, note=note))
    q['opts'] = [q['opts'][x] for x in 'ABCD']      # thiếu phương án -> KeyError
    assert q['key'] in 'ABCD'
next(q for q in mcq if q['id'] == 'C1-Q11')['ctx'] = 'C1-Q10'

# ---------- Tự luận ----------
ET1 = {1:'1.1',2:'1.2',3:'1.4',4:'1.4',5:'1.3',6:'1.6',7:'1.7',8:'1.7',9:'1.4',10:'1.7',11:'1.9',12:'1.10',13:'1.9',14:'1.10'}
def pts(bl):
    out = []
    for b in bl:
        if 'p' in b:
            s = b['p']
            if '(1) ' in s:
                head, rest = s.split('(1) ', 1)
                for x in re.split(r';?\s*\(\d\) ', '(1) ' + rest):
                    if x.strip(): out.append(head.strip() + ' ' + x.strip(' ;'))
            else: out.append(s)
        else:
            h = b['tbl'][0]
            for r in b['tbl'][1:]: out.append(r[0] + ': ' + '; '.join(f'{h[i]} – {r[i]}' if len(h) > 2 else r[i] for i in range(1, len(r))))
    return out
for n in sorted(e1):
    assert e1[n]['level'] == ans1[n]['level'], n
    ess.append(dict(id=f'C1-E{n:02d}', ch=1, topic=ET1[n], no=n, label=f'Câu tự luận {n}', **e1[n], title=ans1[n]['title'], model=ans1[n]['blocks'], points=pts(ans1[n]['blocks'])))
TT = {1:'2.1',2:'2.2',3:'2.3',4:'2.3',5:'2.4',6:'2.4',7:'2.4',8:'2.4',9:'2.5',10:'2.5'}
for n in sorted(tl):
    h = tl[n]['hint']; sep = r',\s+|;\s+' if n in (3, 9, 10) else r';\s+'
    ps = [x.strip(' .') for x in re.split(sep, h)]
    assert all(x in h for x in ps)
    ps = [re.sub(r'^(Nêu|Có|Phân biệt) (?!cách)', '', x) for x in ps]
    ess.append(dict(id=f'C2-E{n:02d}', ch=2, topic=TT[n], no=n, label=f'Câu TL{n}', level=None, stem=tl[n]['stem'], hint=h, model=None, points=[x[0].upper()+x[1:] if not re.match(r'^(p_i|D_i|p cao)', x) else x for x in ps]))

topics = [dict(id=f'1.{k}', ch=1, name=v) for k, v in T1.items()] + [dict(id=k, ch=2, name=v) for k, v in T2.items()]
ids = [q['id'] for q in mcq+ess]; assert len(ids) == len(set(ids))
bank = dict(topics=topics, mcq=mcq, essays=ess, tips1=tips1, focus2=[t for k, t in warn if k == 'C2 trọng tâm'])
(HERE/'src'/'bank.json').write_text(json.dumps(bank, ensure_ascii=False, indent=1), 'utf8')

# ---------- Đối chiếu ----------
from collections import Counter
c = Counter((q['topic']) for q in mcq); ce = Counter(e['topic'] for e in ess)
for t in topics: print(t['id'], t['name'], c[t['id']], ce[t['id']])
print('MCQ', len(mcq), 'TL', len(ess), 'Tổng', len(ids))
print('Mức độ C1', Counter(q['level'] for q in mcq if q['ch']==1), Counter(e['level'] for e in ess if e['ch']==1))
print('Số liên tục:', [q['no'] for q in mcq if q['ch']==1]==list(range(1,61)), [q['no'] for q in mcq if q['ch']==2 and not q.get('calc')]==list(range(1,101)), [q['no'] for q in mcq if q.get('calc')]==list(range(1,21)), list(e1)==list(range(1,15)), list(tl)==list(range(1,11)))
norm = lambda s: re.sub(r'\W+', ' ', s.lower()).strip()
print('Trùng đề:', [k for k, v in Counter(norm(q['stem']) for q in mcq).items() if v > 1], 'Trùng phương án:', [q['id'] for q in mcq if len(set(map(norm, q['opts']))) < 4 and not q.get('calc')])
print('Bảng phân bố C2:', dist)
for w in warn: print('!', w)
# kiểm ngược: mọi đoạn/ô của 2 file phải có mặt trong bank
blob = norm(json.dumps(bank, ensure_ascii=False).replace('\\"', '"').replace('\\n', ' '))
miss = []
for f, bl in ((1, b1), (2, b2)):
    for k, st, t in bl:
        for s in ([t] if k == 'p' else [x for r in t for x in r]):
            s2 = re.sub(r'^(Câu [^ ]+( \([^)]*\))?( – [A-D])?\.( Đáp án [A-D]\.)?|[A-D]\.|Định hướng nội dung:|Nhóm \d+\.|2\.\d\.)\s*', '', s)
            if norm(s2) and norm(s2) not in blob: miss.append((f, st, s[:110]))
print('Đoạn không nằm trong bank (phải chỉ là tiêu đề/giới thiệu):', len(miss))
for m in miss: print('  ', m)
