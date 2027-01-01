#!/usr/bin/env python3
"""Corrections to the page artwork that the PowerPoint templates do not have yet (1 January 2027).
Run once after export_design.py, from the portfolio folder:  python3 tools/fix_art.py

- The school year was part of the cover picture of Gallery, Horizon, Journal, Letter and Stars. It is taken out of
  the picture and becomes a text box (id "yr") that follows "School year" in Your information.
- Journey: the two lines "English Teacher / High School" on the cover follow "Subject and level".
- Letter: the small line "SECTION C - 3 OF 5" moves to the right, away from the big letter.
- Stars: the three circles of the philosophy page carry 1, 2, 3.
Safe to run again: a design that is already corrected is left alone.
"""
import glob, hashlib, io, json, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DES = os.path.join(HERE, 'designs')
ART = os.path.join(DES, 'art')
BAR = "font-family:'PF Barlow','Arial Narrow', sans-serif;font-weight:700;line-height:1.2;text-transform:uppercase;"
SY = '<p>School year <span data-f="year">2026 / 2027</span></p>'


def yr(x, y, w, h, size, css, html):
    return dict(x=x, y=y, w=w, h=h, rot=0.0, id='yr', css=BAR + css, size=size, aft=0.0, fit=True, prompt='School year'), html


# design: (areas to clear in 300 dpi pixels, (text box, sample text))
YEAR = {
    'gallery': ([(150, 160, 470, 285)], yr(14, 13.2, 36, 11, 9.8, 'color:#141414;text-align:left;letter-spacing:0.24em;justify-content:flex-start;line-height:1.445',
                                          '<p>Exhibition</p><p><span data-f="year">2026 / 2027</span></p>')),
    'horizon': ([(150, 165, 1030, 232)], yr(14, 13.7, 120, 6, 11.2, 'color:#2B2C56;text-align:left;letter-spacing:0.399em;justify-content:center', SY)),
    'journal': ([(650, 782, 1485, 842)], yr(28, 65.9, 126, 6, 10.5, 'color:#E6C88B;text-align:center;letter-spacing:0.417em;justify-content:center', SY)),
    'letter': ([(1950, 138, 2325, 192)], yr(140, 11, 57, 6, 9.8, 'color:#16130E;text-align:right;letter-spacing:0.277em;justify-content:center;text-transform:none',
                                          '<p>No. <span data-f="year">2026 / 2027</span></p>')),
    'stars': ([(150, 192, 1010, 252)], yr(14, 15.9, 120, 6, 10.5, 'color:#F2C255;text-align:left;letter-spacing:0.417em;justify-content:center', SY)),
}


def clear(a, box, dy=None):
    """Fill a box with the paper of the strip just below (or above) it, matched in tone to what surrounds the box."""
    x0, y0, x1, y1 = box
    h = y1 - y0
    dy = dy or h + 6
    src = a[y0 + dy:y1 + dy, x0:x1].astype(float)
    grain = src - np.asarray(Image.fromarray(src.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(12))).astype(float)
    smooth = lambda r: np.stack([np.convolve(np.pad(r[:, c], 40, 'edge'), np.ones(81) / 81, 'valid') for c in range(3)], 1)
    top, bot = smooth(a[y0 - 8:y0, x0:x1].astype(float).mean(0)), smooth(a[y1:y1 + 8, x0:x1].astype(float).mean(0))
    t = np.linspace(0, 1, h)[:, None, None]
    a[y0:y1, x0:x1] = (top[None] * (1 - t) + bot[None] * t + grain).clip(0, 255).astype('uint8')


def save(im, old):
    """Same JPEG settings as the original file, a new name made from the content, and the light copy for the screen."""
    from PIL import JpegImagePlugin
    o = Image.open(os.path.join(ART, old + '.jpg'))
    buf = io.BytesIO()
    im.save(buf, 'JPEG', qtables=o.quantization, subsampling=JpegImagePlugin.get_sampling(o), optimize=True, dpi=(300, 300))
    blob = buf.getvalue()
    name = hashlib.md5(blob).hexdigest()[:12]
    full, small = os.path.join(ART, name + '.jpg'), os.path.join(ART, name + '-s.jpg')
    open(full, 'wb').write(blob)
    sm = im.resize((1240, round(1240 * im.height / im.width)), Image.LANCZOS)
    sm.save(small, 'JPEG', quality=82, subsampling=1, optimize=True)
    return dict(art=name, aw=im.width, ah=im.height, ab=len(blob), sw=sm.width, sh=sm.height, sb=os.path.getsize(small))


def letter_label(a):
    x0, x1, y0, y1 = 155, 672, 212, 262
    lab = a[y0:y1, x0:x1].copy()
    ink = np.where(lab.min(2).max(0) > 120)[0]
    lab = lab[:, :ink[-1] + 4]
    a[y0:y1, x0:x1] = a[y0:y1, x0 + 1500:x1 + 1500]
    a[y0:y1, 2319 - lab.shape[1]:2319] = lab


def stars_numbers(im):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(os.path.join(HERE, 'fonts', 'pdf', 'gelasio-700-normal.ttf'), 92)
    a = np.asarray(im).astype(int)
    dark = np.abs(a[2300:2700] - np.array([20, 26, 60])).sum(2) < 30
    for i, (lo, hi) in enumerate([(430, 620), (1140, 1340), (1860, 2060)]):
        ys, xs = np.where(dark[:, lo:hi])
        cx, cy = lo + (xs.min() + xs.max()) / 2, 2300 + (ys.min() + ys.max()) / 2
        b = d.textbbox((0, 0), str(i + 1), font=f)
        d.text((cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), str(i + 1), font=f, fill='#F2C255')


def main():
    done = {}
    for path in sorted(glob.glob(os.path.join(DES, '*', 'data.js'))):
        key = os.path.basename(os.path.dirname(path))
        name = key.split('-')[0]
        s = open(path, encoding='utf8').read()
        i, j = s.index('{'), s.rindex('}') + 1
        d = json.loads(s[i:j])
        if d.get('fixed'):
            continue
        if name not in YEAR and name != 'journey':
            continue

        def change(l, fn, pil=False):
            old = l['art']
            if old not in done:
                im = Image.open(os.path.join(ART, old + '.jpg')).convert('RGB')
                if pil:
                    fn(im)
                else:
                    a = np.array(im); fn(a); im = Image.fromarray(a)
                done[old] = save(im, old)
            l.update(done[old])
        for n, l in enumerate(d['layouts']):
            if l['name'] == 'Cover' and name in YEAR:
                areas, (box, html) = YEAR[name]
                change(l, lambda a: [clear(a, b) for b in areas])
                l['text'].append(box)
                for p in d['pages']:
                    if p['l'] == n:
                        p['t']['yr'] = html
            if l['name'] == 'Cover' and name == 'journey':
                for b in l['text']:
                    if b['id'] == '12':
                        b['size'] = 9.0
                for p in d['pages']:
                    if p['l'] == n:
                        p['t']['12'] = '<p><span data-f="role">English Teacher \u00b7 %s</span></p>' % ('High School' if key.endswith('hs') else 'Middle School')
            if name == 'letter' and l['name'].startswith('Section opener'):
                change(l, letter_label)
            if name == 'stars' and l['name'] == 'Statement and three points':
                change(l, stars_numbers, True)
        d['fixed'] = 1
        open(path, 'w', encoding='utf8').write(s[:i] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[j:])
        print(key)
    used = set()
    for path in glob.glob(os.path.join(DES, '*', 'data.js')):
        used.update(re.findall(r'"art": ?"([0-9a-f]{12})"', open(path, encoding='utf8').read()))
    for old in done:
        if old not in used:
            for e in ('.jpg', '-s.jpg'):
                os.remove(os.path.join(ART, old + e))


if __name__ == '__main__':
    main()
