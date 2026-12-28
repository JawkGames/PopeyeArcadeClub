#!/usr/bin/env python3
"""Uygulama simgesi tek kaynaktan (art/app-icon.png) üretilir.
  python3 tools/android_icons.py web            -> web/assets/icon.webp (favicon) + magaza/play-icon-512.png
  python3 tools/android_icons.py android RESDIR -> mipmap simgeleri (eski + uyarlanabilir) ve açılış (splash) görselleri
"""
import sys, glob, os
from PIL import Image, ImageFilter, ImageDraw
SRC = os.path.join(os.path.dirname(__file__), '..', 'art', 'app-icon.png')
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
BG = (18, 60, 83, 255)  # #123c53, koleksiyonun tema rengi

def src():
    return Image.open(SRC).convert('RGBA')

def rounded(im, r=0.18):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], int(im.size[0] * r), fill=255)
    out = im.copy(); out.putalpha(Image.composite(im.getchannel('A'), m, m)); return out

def blurred(im, size):
    b = im.convert('RGB').resize((size, size), Image.LANCZOS).filter(ImageFilter.GaussianBlur(size / 14))
    return b.convert('RGBA')

def adaptive(im, size):
    # Ön katman: görselin tamamı, maskede yazılar kesilmesin diye güvenli alana (108dp'nin ~70%'i) sığdırılır.
    fg = Image.new('RGBA', (size, size), (0, 0, 0, 0)); s = int(size * 0.70)
    fg.alpha_composite(rounded(im.resize((s, s), Image.LANCZOS), 0.16), ((size - s) // 2, (size - s) // 2))
    return fg, blurred(im, size)

def web():
    im = src()
    im.resize((512, 512), Image.LANCZOS).save('web/assets/icon.webp', quality=90)
    os.makedirs('magaza', exist_ok=True)
    flat = Image.new('RGBA', (512, 512), BG); flat.alpha_composite(rounded(im.resize((512, 512), Image.LANCZOS), 0.0))
    flat.convert('RGB').save('magaza/play-icon-512.png')

def android(res):
    im = src()
    for d, k in DENS.items():
        p = os.path.join(res, 'mipmap-' + d); os.makedirs(p, exist_ok=True)
        n = int(48 * k); a = int(108 * k)
        sq = Image.new('RGBA', (n, n), (0, 0, 0, 0)); sq.alpha_composite(rounded(im.resize((n, n), Image.LANCZOS), 0.16))
        sq.save(os.path.join(p, 'ic_launcher.png'))
        circ = im.resize((n, n), Image.LANCZOS); m = Image.new('L', (n, n), 0); ImageDraw.Draw(m).ellipse([0, 0, n - 1, n - 1], fill=255)
        circ.putalpha(m); circ.save(os.path.join(p, 'ic_launcher_round.png'))
        fg, bg = adaptive(im, a)
        fg.save(os.path.join(p, 'ic_launcher_foreground.png')); bg.save(os.path.join(p, 'ic_launcher_background.png'))
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
    p = os.path.join(res, 'mipmap-anydpi-v26'); os.makedirs(p, exist_ok=True)
    for n in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        open(os.path.join(p, n), 'w').write(xml)
    # Capacitor şablonundaki açılış görselleri (Capacitor logosu) aynı ölçüde koleksiyon simgesiyle değiştirilir.
    for f in glob.glob(os.path.join(res, 'drawable*', 'splash.png')):
        w, h = Image.open(f).size; out = Image.new('RGBA', (w, h), BG); s = int(min(w, h) * 0.46)
        out.alpha_composite(rounded(im.resize((s, s), Image.LANCZOS), 0.16), ((w - s) // 2, (h - s) // 2)); out.convert('RGB').save(f)
    col = os.path.join(res, 'values', 'ic_launcher_background.xml')
    if os.path.exists(col):
        open(col, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#123C53</color>\n</resources>\n')

if __name__ == '__main__':
    web() if sys.argv[1] == 'web' else android(sys.argv[2])
