"""Adds letters for the designs. Input: a folder with the @fontsource packages (npm i @fontsource/<name>).
   python3 tools/make_fonts.py <node_modules/@fontsource>
Writes fonts/<key>.ttf: the Latin letters, used on the screen and placed in the PDF. A key ending in 6 or 7 is a bold one (engine.js)."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools import subset
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ADD = {
  'ou4': 'outfit 400 normal', 'ou6': 'outfit 600 normal',
  'mu4': 'mulish 400 normal', 'mu6': 'mulish 600 normal',
  'fg4': 'figtree 400 normal', 'fg6': 'figtree 600 normal',
  'co7': 'cormorant-garamond 700 normal', 'ca7': 'caveat 700 normal',
  'bo7': 'bodoni-moda 700 normal', 'boi': 'bodoni-moda 400 italic',
}
for key, v in ADD.items():
  f, w, s = v.split()
  t = TTFont(f'{SRC}/{f}/files/{f}-latin-{w}-{s}.woff2'); assert 'glyf' in t, key
  o = subset.Options(); o.layout_features = []; o.hinting = False; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'STAT', 'kern']
  sb = subset.Subsetter(o); sb.populate(unicodes=list(t.getBestCmap())); sb.subset(t)
  t.flavor = None; t.save(f'{HERE}/fonts/{key}.ttf'); print(key, os.path.getsize(f'{HERE}/fonts/{key}.ttf'), len(t.getBestCmap()))
