#!/usr/bin/env python3
"""Pack the portfolio maker into ONE html file that works by double click (for previews).
    python3 tools/build_single.py OUT.html [--no-pptx]
"""
import base64, mimetypes, os, re, sys
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p, m='r': open(os.path.join(here, p), m, **({} if 'b' in m else {'encoding': 'utf8'})).read()
uri = lambda p: 'data:%s;base64,%s' % (('application/vnd.openxmlformats-officedocument.presentationml.presentation' if p.endswith('.pptx') else mimetypes.guess_type(p)[0] or 'font/woff2'), base64.b64encode(rd(p, 'rb')).decode())
css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(%s)' % uri(m.group(1)), rd('app.css'))
files, data, uniq = [], [], {}
for k in sorted(os.listdir(os.path.join(here, 'designs'))):
    d = os.path.join('designs', k)
    if not os.path.isdir(os.path.join(here, d)):
        continue
    for f in sorted(os.listdir(os.path.join(here, d))):
        if f.endswith('.pptx') and '--no-pptx' in sys.argv:
            continue
        if f == 'data.js':
            data.append(rd(os.path.join(d, f)))
        else:
            u = uri(os.path.join(d, f))        # the same picture in two designs is packed once
            if u not in uniq:
                uniq[u] = len(uniq)
            files.append('"%s/%s":U[%d]' % (k, f, uniq[u]))
h = rd('index.html')
h = h.replace('<link rel="stylesheet" href="app.css">', '<style>' + css + '</style>')
h = h.replace('<link rel="icon" href="../assets/img/logo.svg" type="image/svg+xml">', '')
h = h.replace('<script src="designs/index.js"></script>', '<script>' + rd('designs/index.js') + '(function(){var U=[' + ','.join('"%s"' % u for u in uniq) + '];window.PF_FILES={' + ','.join(files) + '};})();</script>')
h = h.replace('<script src="pdf.js"></script>', '<script>' + rd('pdf.js') + '</script>')
h = h.replace('<script src="app.js"></script>', '<script>' + rd('app.js') + '</script><script>' + ''.join(data) + '</script>')
open(sys.argv[1], 'w', encoding='utf8').write(h)
print(len(h) // 1024, 'KB')
