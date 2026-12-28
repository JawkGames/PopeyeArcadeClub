#!/usr/bin/env python3
"""3D oyunlara (yalnız en/tr sözlüğü olan) diğer 14 dili ekler. Bir kez uygulanır (işaret: /*pf-i18n16*/).
Kaynak: tools/i18n/games-phrases.json (İngilizce cümle -> çeviri). Kullanım: python3 tools/i18n/apply_games.py
Yeni İngilizce yazı eklenirse: phrases dosyasına her dile çevirisini ekle, işaretli bloğu silip yeniden uygula."""
import json, re, subprocess, os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'web', 'games')
PH = json.load(open(os.path.join(os.path.dirname(__file__), 'games-phrases.json'), encoding='utf8'))
LANGS = list(PH)
FULL = 'billiards bowling bumper crane darts kite lantern pinball puck rally rapids ski'.split()
THEME_ONLY = 'mirror pipeline switch'.split()
MARK = '/*pf-i18n16*/'
ex = json.loads(subprocess.check_output(['node', os.path.join(os.path.dirname(__file__), 'extract.mjs')] + FULL, cwd=ROOT))
def tr(v, l):
    if isinstance(v, str): return PH[l].get(v, v)
    if isinstance(v, list): return [tr(x, l) for x in v]
    return v
def js(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def brace_end(s, i):
    d = 0; q = None; j = i
    while j < len(s):
        c = s[j]
        if q:
            if c == '\\': j += 2; continue
            if c == q: q = None
        elif c in '"\'`': q = c
        elif c in '{[': d += 1
        elif c in '}]':
            d -= 1
            if d == 0: return j
        j += 1
    raise ValueError('brace')
for g in FULL + THEME_ONLY:
    f = os.path.join(ROOT, g, 'main.js'); s = open(f, encoding='utf8').read()
    if MARK in s: print(g, 'already'); continue
    # Ek çeviri tablosu: tema adları ve "language==='tr'?A:B" yazıları (oyun başına aynı tablo, iframe'e özel)
    names = set(m.group(1) for m in re.finditer(r'\{en:"((?:[^"\\]|\\.)*)",tr:', s))
    names = {json.loads('"' + n.replace('\\x', '\\u00') + '"') for n in names}
    s = re.sub(r'([\w$]+)\.language===?"tr"\?("(?:[^"\\]|\\.)*"):("(?:[^"\\]|\\.)*")',
               lambda m: m.group(1) + '.language==="tr"?' + m.group(2) + ':' + (m.group(3) if json.loads(m.group(3).replace('\\x', '\\u00')) in ('en', '', '✓ ') else '(globalThis.__pfT?.[' + m.group(1) + '.language]?.[' + m.group(3) + ']||' + m.group(3) + ')'), s)
    for m in re.finditer(r'globalThis\.__pfT\?\.\[[\w$]+\.language\]\?\.\[("(?:[^"\\]|\\.)*")\]', s): names.add(json.loads(m.group(1).replace('\\x', '\\u00')))
    table = {l: {n: PH[l][n] for n in sorted(names) if n in PH[l]} for l in LANGS}
    n0 = len(re.findall(r's\?\.\[([\w$]+)\.language\]\|\|s\?\.en', s))
    s = re.sub(r's\?\.\[([\w$]+)\.language\]\|\|s\?\.en', lambda m: 's?.[' + m.group(1) + '.language]||globalThis.__pfT?.[' + m.group(1) + '.language]?.[s?.en]||s?.en', s)
    s, n1 = re.subn(r'([\w$]+)=([\w$]+)=>([\w$]+)\.language==="tr"\?\2\?\.tr\|\|\2\?\.en:\2\?\.en\|\|""', lambda m: m.group(1) + '=' + m.group(2) + '=>' + m.group(3) + '.language==="tr"?' + m.group(2) + '?.tr||' + m.group(2) + '?.en:globalThis.__pfT?.[' + m.group(3) + '.language]?.[' + m.group(2) + '?.en]||' + m.group(2) + '?.en||""', s); n0 += n1
    s = re.sub(r'window\.Club\.settings\.language===?"tr"\?"tr":"en"', '(window.Club.settings.language||"en")', s)
    inject = 'globalThis.__pfT=' + js(table)
    if g in FULL:
        x = ex[g]; v = x['v']
        dicts = {l: {k: tr(val, l) for k, val in x['en'].items()} for l in LANGS}
        inject += ',Object.assign(' + v + ',' + js(dicts) + ')'
        pat = 'Object.assign(' + v + '.tr,{'
        i = s.rfind(pat)
        if i < 0:
            i = s.find(v + '={en:{'); e = brace_end(s, i + len(v) + 1) + 1
        else:
            e = brace_end(s, i + len(pat) - 1) + 2
            assert s[e - 1] == ')'
        s = s[:e] + ',' + MARK + inject + s[e:]
    else:  # sözlük bir var bildiriminin içinde: tablo dosyanın başına ayrı ifade olarak eklenir
        s = MARK + inject + ';\n' + s
    open(f, 'w', encoding='utf8').write(s)
    print(g, 'ok themes/wf', n0, 'phrases', len(names))
