#!/usr/bin/env python3
"""Copy the website's own lesson plans into portfolio/library/ and write library/index.js,
the one list the portfolio maker reads for "Add documents > From the library".

    python3 tools/build_library.py SOURCE_ROOT

SOURCE_ROOT holds one folder per unit ("outlook-unit-4...", "outlook-unit-5", ...). Inside, one folder per
framework ("1 - PPP (PWP for reading and listening)", "2 - ESA", ...), then one folder per lesson
("Lesson 01 - Expressing likes and dislikes") with "... - Lesson Plan.pdf". Run it again whenever units are added:
the list is rebuilt from what is there. Only lesson plans made for the website belong here.
"""
import json, os, re, shutil, sys

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1]
out = os.path.join(here, 'library')
BOOKS = {'outlook': 'Outlook'}
items, frameworks = [], {}
for unit_dir in sorted(os.listdir(src)):
    m = re.match(r'([a-z0-9-]+?)-unit-(\d+)', unit_dir)
    if not m or not os.path.isdir(os.path.join(src, unit_dir)):
        continue
    slug, u = m.group(1), int(m.group(2))
    book = BOOKS.get(slug, slug.replace('-', ' ').title())
    for fw_dir in sorted(os.listdir(os.path.join(src, unit_dir))):
        fm = re.match(r'\d+ - (\w+)(.*)$', fw_dir)
        p1 = os.path.join(src, unit_dir, fw_dir)
        if not fm or not os.path.isdir(p1):
            continue
        fw = fm.group(1)
        frameworks[fw] = (fw + fm.group(2)).strip()
        for les_dir in sorted(os.listdir(p1)):
            lm = re.match(r'Lesson (\d+) - (.+)$', les_dir)
            p2 = os.path.join(p1, les_dir)
            if not lm or not os.path.isdir(p2):
                continue
            plans = [f for f in os.listdir(p2) if f.endswith('Lesson Plan.pdf')]
            if not plans:
                continue
            name = '%s/u%02d/%s-l%02d-%s.pdf' % (slug, u, slug[:2], int(lm.group(1)), fw.lower())
            os.makedirs(os.path.dirname(os.path.join(out, name)), exist_ok=True)
            shutil.copyfile(os.path.join(p2, plans[0]), os.path.join(out, name))
            items.append(dict(book=book, u=u, n=int(lm.group(1)), t=lm.group(2), fw=fw, f=name))
items.sort(key=lambda i: (i['book'], i['fw'], i['u'], i['n']))
units = sorted({i['u'] for i in items})
lib = dict(base='library/', frameworks=frameworks, items=items,
           note='In the library now: Outlook, Units %s. More units and the other textbooks are added as they are finished.'
                % ', '.join(str(u) for u in units))
with open(os.path.join(out, 'index.js'), 'w', encoding='utf8') as f:
    f.write('window.PF_LIBRARY=%s;\n' % json.dumps(lib, ensure_ascii=False, separators=(',', ':')))
print(len(items), 'lesson plans,', 'units', units, 'frameworks', list(frameworks))
