"""Gộp mã nguồn, dữ liệu, KaTeX và font thành một file HTML chạy offline."""
import json, base64, re, pathlib
H = pathlib.Path(__file__).resolve().parent; S = H/'src'; N = H/'vendor'
rd = lambda p: p.read_text('utf8')
b64 = lambda p: 'data:font/woff2;base64,' + base64.b64encode(p.read_bytes()).decode()
RANGE = {'vietnamese':'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
 'latin-ext':'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
 'greek':'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF',
 'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'}
css = ''.join(f"@font-face{{font-family:Manrope;font-style:normal;font-display:swap;font-weight:200 800;src:url({b64(N/f'manrope-{k}-wght-normal.woff2')}) format('woff2');unicode-range:{r}}}" for k, r in (('latin-ext',RANGE['latin-ext']),('vietnamese',RANGE['vietnamese']),('greek',RANGE['greek']),('latin',RANGE['latin'])))
k = rd(N/'katex.min.css')
def face(m):
    f = re.search(r'fonts/([\w-]+)\.woff2', m[0])[1]; p = N/(f+'.woff2')
    return re.sub(r'src:.*?(?=[;}])', f"src:url({b64(p)}) format('woff2')", m[0]) if p.exists() else ''
css += re.sub(r'@font-face\{.*?\}', face, k, flags=re.S) + rd(S/'style.css')
bank = json.dumps(json.loads(rd(S/'bank.json')), ensure_ascii=False, separators=(',', ':')).replace('</', '<' + chr(92) + '/')
app = "'use strict';\nconst BANK=" + bank + ';\n' + '\n'.join(rd(S/f) for f in ('theory.js','formulas.js','cards.js','core.js','store.js','ui.js','views.js','app.js'))
assert '</script' not in app
h = rd(S/'index.html')
for a, b in (('/*CSS*/', css), ('/*KATEX*/', rd(N/'katex.min.js')), ('/*APP*/', app)): h = h.replace(a, b)
out = H.parent/'On_thi_EAM4004.html'; out.write_text(h, 'utf8', newline='\n')
assert not re.findall(r'(?:src|href)="https?://', h) and 'url(fonts' not in h
print(out.name, round(out.stat().st_size/1024), 'KB')
