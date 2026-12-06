"""Đối chiếu độc lập: ngân hàng nhúng trong file HTML bàn giao <-> chữ gốc trong hai file Word (không dùng lại mã trích xuất)."""
import zipfile, re, json, pathlib, sys, unicodedata, collections
import xml.etree.ElementTree as ET
sys.stdout.reconfigure(encoding='utf8')
H = pathlib.Path(__file__).resolve().parent; D = H.parent.parent
html = (H.parent/'On_thi_EAM4004.html').read_text('utf8')
j = html.index('{"topics":')
B = json.JSONDecoder().raw_decode(html[j:].replace('<' + chr(92) + '/', '</'))[0]
def text(p):
    r = ET.fromstring(zipfile.ZipFile(p).read('word/document.xml')); L = lambda e: e.tag.split('}')[1]; out = []
    for q in r.iter():
        if L(q) == 'p': out.append(''.join((e.text or '') if L(e) == 't' else ' ' if L(e) in ('tab', 'br') else '' for e in q.iter()))
    return out
n = lambda s: re.sub(r'\s+', '', unicodedata.normalize('NFC', s))
f1 = next(D.glob('Bộ câu hỏi*.docx')); f2 = next(D.glob('De_on_tap*.docx')); P = {1: text(f1), 2: text(f2)}; J = {c: n(''.join(v)) for c, v in P.items()}; bad = []
for q in B['mcq']:
    for k, s in [('đề', q['stem'])] + [('ABCD'[a], o) for a, o in enumerate(q['opts'])] + ([('giải thích', q['exp'])] if q['src'] == 'doc' else []):
        if n(s) not in J[q['ch']]: bad.append((q['id'], k, s[:80]))
    # Bốn phương án phải đứng liền sau đúng câu dẫn, đúng thứ tự A, B, C, D
    seq = n(q['stem']) + ''.join(x + '.' + n(o) for x, o in zip('ABCD', q['opts']))
    if seq not in J[q['ch']]: bad.append((q['id'], 'thứ tự phương án', ''))
def strs(v):
    if isinstance(v, str): yield v
    elif isinstance(v, list):
        for x in v: yield from strs(x)
    elif isinstance(v, dict):
        for k, x in v.items():
            if k not in ('id', 'topic', 'label', 'level', 'src'): yield from strs(x)
for q in B['mcq']:   # đáp án gốc: Chương 1 "Câu N – X.", Chương 2 phần tính toán đứng sau bốn phương án
    if q['src'] == 'doc':
        k = f"Câu{q['no']}–{q['key']}.{n(q['exp'])}" if q['ch'] == 1 else n(q['key'] + '.')
        if q['ch'] == 1 and k not in J[1]: bad.append((q['id'], 'đáp án', q['key']))
        if q['ch'] == 2:
            a = J[2].index(n(q['stem'])); seg = J[2][a:J[2].index(n(q['exp']), a)]; m = re.findall(r'[Đđ]ápán[^:]*:?([ABCD])', seg)
            if m != [q['key']]: bad.append((q['id'], 'đáp án', q['key'], m))
    if q['ch'] == 1 and f"Câu{q['no']}({q['level']}).{n(q['stem'])}" not in J[1]: bad.append((q['id'], 'số câu / mức độ', q['level']))
for e in B['essays']:
    for s in strs({k: v for k, v in e.items() if k != 'points'}):   # 'points' là ô tự kiểm, tách từ chính đáp án mẫu
        if n(s) not in J[e['ch']]: bad.append((e['id'], 'tự luận', s[:90]))
c = collections.Counter((q['ch'], q.get('calc', 0), q['src']) for q in B['mcq'])
print('Trắc nghiệm:', len(B['mcq']), dict(c)); print('Tự luận:', len(B['essays']), collections.Counter(e['ch'] for e in B['essays']))
print('ID trùng:', len(B['mcq']) + len(B['essays']) - len({x['id'] for x in B['mcq'] + B['essays']}))
print('Sai khác so với Word:', len(bad)); [print('  ', *b, sep=' | ') for b in bad]
allb = {c: n(' '.join(strs([x for x in B['mcq'] + B['essays'] if x['ch'] == c] + [B['tips1'], B['focus2'], [t for t in B['topics']]]))) for c in (1, 2)}
strip = lambda s: re.sub(r'^(Câu(tựluận)?(2\.4-)?(BS|TL)?\d+(–[ABCD])?[.:]?(\((NB|TH|VDC?)[^)]*\)\.)?|[ABCD]\.|Câutựluận\d+[.:]|Địnhhướngnộidung:|Giảithích:|Đápán:?[ABCD][.:]?)+', '', n(s))
for c, v in P.items():
    left = [s for s in v if len(n(s)) > 2 and strip(s).strip('.:–') not in allb[c]]
    print(f'\nChương {c}: {len(left)} đoạn Word không nằm trong ngân hàng (cần là tiêu đề, hướng dẫn, bảng đáp án)'); [print('  -', s[:200]) for s in left]
sys.exit(bool(bad))
