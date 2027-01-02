"""Fonts of the eleven designs. Input: a folder with the @fontsource packages (npm i @fontsource/<name>).
Writes fonts/<name>-<weight>-<style>.woff2 (the original web files), fonts/pdf/*.ttf (the same letters, for the PDF),
looks.css (which design uses which font) and fonts/list.js (what pdf.js may embed).
   python3 tools/make_fonts.py <node_modules/@fontsource>
display = page titles and headings, text = the Georgia place of the template, label = its Arial place."""
import json, os, shutil, sys
from fontTools.ttLib import TTFont
from fontTools import subset
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
#            display                text               label              display weight, size of the titles
LOOKS = {
  'Stars':     ('marcellus',          'nunito-sans',     'josefin-sans',    400, 1.08),
  'Riad':      ('el-messiri',         'lora',            'mulish',          700, 1.06),
  'Edition':   ('playfair-display',   'source-serif-4',  'jost',            700, 1.04),
  'Gallery':   ('oswald',             'dm-sans',         'dm-sans',         700, 1.0),
  'Herbarium': ('cormorant-garamond', 'newsreader',      'josefin-sans',    700, 1.14),
  'Journey':   ('league-spartan',     'figtree',         'figtree',         700, 1.0),
  'Horizon':   ('fraunces',           'figtree',         'figtree',         700, 1.0),
  'Journal':   ('caveat',             'nunito',          'nunito',          700, 1.24),
  'Letter':    ('bodoni-moda',        'lora',            'jost',            700, 1.04),
  'Loom':      ('marcellus',          'figtree',         'figtree',         400, 1.16),
  'Shapes':    ('bricolage-grotesque', 'outfit',         'outfit',          700, 1.0),
}
STY = [(400, 'normal'), (700, 'normal'), (400, 'italic'), (700, 'italic')]
def title(n): return 'PF ' + ' '.join(w.capitalize() for w in n.split('-'))
fams, reg, css = [], {}, ['/* Written by tools/make_fonts.py: the fonts of each design. All under the SIL Open Font License, see fonts/SOURCES.md */']
for d in LOOKS.values():
  for f in d[:3]:
    if f not in fams: fams.append(f)
fams.append('b612-mono')       # Journey: the letters of a flight deck, in the Courier place of its boards and tickets
for f in fams:
  got = []
  for w, s in STY:
    src = f'{SRC}/{f}/files/{f}-latin-{w}-{s}.woff2'
    if not os.path.exists(src): continue
    key = f'{f}-{w}-{s}'; got.append(f'{w}-{s}')
    shutil.copy(src, f'{HERE}/fonts/{key}.woff2')
    css.append(f"@font-face {{ font-family: '{title(f)}'; src: url(fonts/{key}.woff2) format('woff2'); font-weight: {w}; font-style: {s}; font-display: swap; }}")
    t = TTFont(src); assert 'glyf' in t, key
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'STAT', 'kern']
    sb = subset.Subsetter(o); sb.populate(unicodes=list(t.getBestCmap())); sb.subset(t)
    t.flavor = None; t.save(f'{HERE}/fonts/pdf/{key}.ttf')
  ps = ''.join(w.capitalize() for w in f.split('-'))
  reg[title(f).lower()] = {'f': f, 'ps': ps, 's': got}
for name, (d, t, l, dw, k) in LOOKS.items():
  q = f'.dn-{name}'
  css.append(f"{q} [style*=\"PF Georgia\"] {{ font-family: '{title(t)}', Georgia, serif !important; }}")
  css.append(f"{q} [style*=\"PF Arial\"] {{ font-family: '{title(l)}', Arial, sans-serif !important; }}")
  has_i = f'{dw}-italic' in reg[title(d).lower()]['s']
  css.append(f"{q} .disp.disp, {q} .disp.disp [style*=\"PF Georgia\"] {{ font-family: '{title(d)}', Georgia, serif !important; font-weight: {dw} !important;{'' if has_i else ' font-style: normal !important;'} }}")
  css.append(f"{q} [style*=\"PF Courier\"] {{ font-family: 'PF B612 Mono', 'Courier New', monospace !important; }}") if name == 'Journey' else None
  if name in ('Journal', 'Herbarium'): css.append(f"{q} .disp.disp {{ font-size: calc(var(--fs) * var(--k, 1) * {k}); }}")
  if k != 1: css.append(f"{q} .disp.disp.ttl {{ font-size: calc(var(--fs) * var(--k, 1) * {k}); }}")
open(f'{HERE}/looks.css', 'w').write('\n'.join(css) + '\n')
open(f'{HERE}/fonts/list.js', 'w').write('window.PF_FONTLIST = ' + json.dumps(reg) + ';\n')
print(len(fams), 'families', sum(os.path.getsize(f'{HERE}/fonts/pdf/{x}') for x in os.listdir(HERE + '/fonts/pdf')) // 1024, 'KB')
