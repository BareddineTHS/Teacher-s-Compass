#!/usr/bin/env python3
"""Pack the portfolio maker into ONE html file that works by double click (for previews).
    python3 tools/build_single.py OUT.html [--no-pptx] [--small] [--library-units=4,5]
"""
import base64, mimetypes, os, re, sys
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p, m='r': open(os.path.join(here, p), m, **({} if 'b' in m else {'encoding': 'utf8'})).read()
uri = lambda p: 'data:%s;base64,%s' % (('application/vnd.openxmlformats-officedocument.presentationml.presentation' if p.endswith('.pptx') else mimetypes.guess_type(p)[0] or 'font/woff2'), base64.b64encode(rd(p, 'rb')).decode())
css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(%s)' % uri(m.group(1)), rd('app.css'))
files, data, uniq = [], [], {}
import subprocess, tempfile
tmp = tempfile.mkdtemp()


def lighter(m):
    """--small: page artwork at 150 dpi, so a preview with many designs stays a light file"""
    raw = base64.b64decode(m.group(1))
    a, b = os.path.join(tmp, 'a.jpg'), os.path.join(tmp, 'b.jpg')
    open(a, 'wb').write(raw)
    subprocess.run(['convert', a, '-resize', '1240x1240>', '-sampling-factor', '4:2:0', '-quality', '76', b], check=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(open(b, 'rb').read()).decode()


def uri2(p):
    if p.endswith('.svg') and '--small' in sys.argv:
        t = re.sub(r'data:image/jpeg;base64,([A-Za-z0-9+/=\s]+)', lighter, rd(p))
        return 'data:image/svg+xml;base64,' + base64.b64encode(t.encode('utf8')).decode()
    return uri(p)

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
            u = uri2(os.path.join(d, f))        # the same picture in two designs is packed once
            if u not in uniq:
                uniq[u] = len(uniq)
            files.append('"%s/%s":U[%d]' % (k, f, uniq[u]))
for f in ('vendor/pdf.min.js', 'vendor/pdf.worker.min.js'):
    files.append('"@%s":"data:text/javascript;base64,%s"' % (f, base64.b64encode(rd(f, 'rb')).decode()))
lib_js = ''
units = [a.split('=')[1] for a in sys.argv if a.startswith('--library-units=')]
if units:
    import json
    raw = rd('library/index.js')
    lib = json.loads(raw[raw.index('=') + 1:raw.rindex(';')])
    keep = [int(u) for u in units[0].split(',')]
    lib['items'] = [i for i in lib['items'] if i['u'] in keep]
    lib['note'] = 'This preview file carries Outlook Unit %s only. The website has every finished unit.' % ', '.join(map(str, keep))
    for i in lib['items']:
        files.append('"@library/%s":"data:application/pdf;base64,%s"' % (i['f'], base64.b64encode(rd('library/' + i['f'], 'rb')).decode()))
    lib_js = 'window.PF_LIBRARY=' + json.dumps(lib, ensure_ascii=False, separators=(',', ':')) + ';'
h = rd('index.html')
h = h.replace('<script src="designs/index.js"></script>', '<script>' + lib_js + '</script><script src="designs/index.js"></script>')
h = h.replace('<link rel="stylesheet" href="app.css">', '<style>' + css + '</style>')
h = h.replace('<link rel="icon" href="../assets/img/logo.svg" type="image/svg+xml">', '')
h = h.replace('<script src="designs/index.js"></script>', '<script>' + rd('designs/index.js') + '(function(){var U=[' + ','.join('"%s"' % u for u in uniq) + '];window.PF_FILES={' + ','.join(files) + '};})();</script>')
h = h.replace('<script src="pdf.js"></script>', '<script>' + rd('pdf.js') + '</script>')
h = h.replace('<script src="app.js"></script>', '<script>' + rd('app.js') + '</script><script>' + ''.join(data) + '</script>')
open(sys.argv[1], 'w', encoding='utf8').write(h)
print(len(h) // 1024, 'KB')
