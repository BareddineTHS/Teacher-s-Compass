#!/usr/bin/env python3
"""Turn a portfolio template (.pptx) into a design pack for the online portfolio maker.

    python3 export_design.py TEMPLATE.pptx OUTDIR KEY "Name" hs|ms [COVER.jpg]

The template must follow the rules of the portfolio templates: all decoration sits in the
slide layouts, every text is a text placeholder, every photo spot is a picture placeholder,
tables are real tables. The pack written to OUTDIR/KEY/ holds:
    bg-N.svg   the decoration of layout N (no text boxes, no photo frames, no page number)
    data.js    the boxes of every layout + the sample pages (text, tables, default pictures)
    thumb.jpg  small picture of the cover
Needs: python-pptx, LibreOffice (soffice), poppler (pdftocairo, pdftoppm).
"""
import base64, copy, html, json, os, re, subprocess, sys, tempfile
from pptx import Presentation
from pptx.oxml.ns import qn

MM = 36000.0
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'

# Office font -> (web family, weight override, natural line height)
FONTS = {
    'Arial': ('PF Arial', None, 1.149), 'Georgia': ('PF Georgia', None, 1.17),
    'Segoe UI': ('PF Segoe', None, 1.33), 'Segoe UI Semibold': ('PF Segoe', 600, 1.33),
    'Segoe UI Light': ('PF Segoe', 300, 1.33), 'Calibri': ('PF Calibri', None, 1.22),
    'Cambria': ('PF Cambria', None, 1.172), 'Courier New': ('PF Courier', None, 1.133),
}
FALLBACK = {'PF Arial': 'Arial, Helvetica, sans-serif', 'PF Georgia': 'Georgia, serif',
            'PF Segoe': "'Segoe UI', system-ui, sans-serif", 'PF Calibri': 'Calibri, sans-serif',
            'PF Cambria': 'Cambria, Georgia, serif', 'PF Courier': "'Courier New', monospace"}

# sample words that the "Your information" form fills in everywhere
TOKENS = [
    ('name', 'Your Full Name'), ('name', 'Your Name'),
    ('school', 'Your High School'), ('school', 'Your Middle School'),
    ('directorate', 'Provincial Directorate of Your Province'), ('directorate', 'Your Provincial Directorate'),
    ('academy', 'Regional Academy of Your Region'),
    ('year', '2026 / 2027'), ('year', '2026/2027'),
    ('role', 'English Teacher · High School'), ('role', 'English Teacher · Middle School'),
    ('email', 'name@email.com'), ('phone', '06 00 00 00 00'), ('city', 'Your city, Morocco'),
]
TOKEN_RE = re.compile('|'.join(re.escape(t) for _, t in TOKENS))
TOKEN_F = {t: f for f, t in TOKENS}


def r2(v):
    return round(v, 2)


def esc(s):
    return html.escape(s, quote=False)


def mark(s):
    """Escape text and wrap the sample tokens in <span data-f>."""
    out, pos = [], 0
    for m in TOKEN_RE.finditer(s):
        out.append(esc(s[pos:m.start()]))
        out.append('<span data-f="%s">%s</span>' % (TOKEN_F[m.group(0)], esc(m.group(0))))
        pos = m.end()
    out.append(esc(s[pos:]))
    return ''.join(out)


def font_css(face, bold):
    fam, w, lh = FONTS.get(face, ('PF Arial', None, 1.15))
    weight = w if w else (700 if bold else 400)
    return "font-family:'%s',%s;font-weight:%d" % (fam, FALLBACK[fam], weight), lh


def color_of(el):
    if el is None:
        return None
    sf = el.find(A + 'solidFill')
    if sf is None:
        return None
    c = sf.find(A + 'srgbClr')
    return ('#' + c.get('val')) if c is not None else None


def rpr_style(rpr, base_size=None, base=None):
    """CSS for a run's explicit formatting (only what differs from the box)."""
    css = []
    if rpr is None:
        return ''
    lat = rpr.find(A + 'latin')
    b = rpr.get('b')
    if lat is not None:
        fc, _ = font_css(lat.get('typeface'), b == '1' if b is not None else (base or {}).get('b', False))
        css.append(fc)
    elif b is not None:
        fam = (base or {}).get('face', 'Arial')
        css.append(font_css(fam, b == '1')[0].split(';')[1])
    if rpr.get('i') is not None:
        css.append('font-style:' + ('italic' if rpr.get('i') == '1' else 'normal'))
    if rpr.get('sz') and base_size:
        css.append('font-size:%.3fem' % (int(rpr.get('sz')) / 100.0 / base_size))
    c = color_of(rpr)
    if c:
        css.append('color:' + c)
    if rpr.get('cap') == 'all':
        css.append('text-transform:uppercase')
    if rpr.get('spc') and base_size:
        css.append('letter-spacing:%.3fem' % (int(rpr.get('spc')) / 100.0 / (int(rpr.get('sz') or base_size * 100) / 100.0)))
    return ';'.join(css)


def paras_html(txbody, base_size, base):
    out = []
    for p in txbody.findall(A + 'p'):
        runs = []
        for r in p:
            if r.tag == A + 'r':
                t = r.find(A + 't')
                st = rpr_style(r.find(A + 'rPr'), base_size, base)
                tx = mark(t.text or '') if t is not None else ''
                runs.append('<span style="%s">%s</span>' % (st, tx) if st else tx)
            elif r.tag == A + 'br':
                runs.append('<br>')
        out.append('<p>%s</p>' % (''.join(runs) or '<br>'))
    return ''.join(out)


def xfrm(sp):
    x = sp.find('.//' + A + 'xfrm')
    off, ext = x.find(A + 'off'), x.find(A + 'ext')
    return dict(x=r2(int(off.get('x')) / MM), y=r2(int(off.get('y')) / MM), w=r2(int(ext.get('cx')) / MM),
                h=r2(int(ext.get('cy')) / MM), rot=r2(int(x.get('rot') or 0) / 60000.0))


def geom(sp):
    g = sp.find(P + 'spPr').find(A + 'prstGeom')
    name = g.get('prst') if g is not None else 'rect'
    adj = None
    if g is not None:
        gd = g.find(A + 'avLst')
        if gd is not None and len(gd):
            adj = int(gd[0].get('fmla').split()[1]) / 100000.0
    return name, adj


def line_of(sp):
    ln = sp.find(P + 'spPr').find(A + 'ln')
    c = color_of(ln)
    if not c:
        return None
    return [c, r2(int(ln.get('w') or 9525) / 12700.0)]


def radius(g, adj, b):
    m = min(b['w'], b['h'])
    if g == 'ellipse':
        return '50%'
    if g == 'roundRect':
        return '%.2fmm' % ((0.16667 if adj is None else adj) * m)
    return None


def layout_box(sp, ph):
    """A text placeholder of a layout -> box description with ready CSS."""
    b = xfrm(sp)
    typ = ph.get('type')
    b['id'] = 'title' if typ == 'title' else ph.get('idx')
    bp = sp.find(P + 'txBody').find(A + 'bodyPr')
    lv = sp.find(P + 'txBody').find(A + 'lstStyle').find(A + 'lvl1pPr')
    rp = lv.find(A + 'defRPr')
    size = int(rp.get('sz')) / 100.0
    face = rp.find(A + 'latin').get('typeface')
    bold = rp.get('b') == '1'
    fc, lh = font_css(face, bold)
    lsp = int(lv.find(A + 'lnSpc').find(A + 'spcPct').get('val')) / 100000.0
    aft = int(lv.find(A + 'spcAft').find(A + 'spcPts').get('val')) / 100.0
    css = [fc, 'color:' + (color_of(rp) or '#000'), 'line-height:%.3f' % (lsp * lh),
           'text-align:' + {'l': 'left', 'ctr': 'center', 'r': 'right', 'just': 'justify'}[lv.get('algn', 'l')]]
    if rp.get('i') == '1':
        css.append('font-style:italic')
    if rp.get('cap') == 'all':
        css.append('text-transform:uppercase')
    if int(rp.get('spc') or 0):
        css.append('letter-spacing:%.3fem' % (int(rp.get('spc')) / 100.0 / size))
    ins = [int(bp.get(k, d)) / MM for k, d in (('tIns', 45720), ('rIns', 91440), ('bIns', 45720), ('lIns', 91440))]
    if bp.get('tIns') is None and bp.get('rIns') is None and bp.get('bIns') is None:
        ins = [ins[3]] * 4          # older templates: one inset for all sides
    if any(ins):
        css.append('padding:' + ' '.join('%.2fmm' % v for v in ins))
    css.append('justify-content:' + {'t': 'flex-start', 'ctr': 'center', 'b': 'flex-end'}[bp.get('anchor', 't')])
    g, adj = geom(sp)
    f = color_of(sp.find(P + 'spPr'))
    if f:
        css.append('background:' + f)
    gf = sp.find(P + 'spPr').find(A + 'gradFill')
    if gf is not None:
        stops = []
        for gs in gf.find(A + 'gsLst'):
            c = gs.find(A + 'srgbClr')
            v = c.get('val')
            al = c.find(A + 'alpha')
            a = int(al.get('val')) / 100000.0 if al is not None else 1
            stops.append('rgba(%d,%d,%d,%.2f) %g%%' % (int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16), a,
                                                        int(gs.get('pos')) / 1000.0))
        css.append('background:linear-gradient(180deg,' + ','.join(stops) + ')')
        b['thru'] = 1
    ln = line_of(sp)
    if ln:
        css.append('border:%.2fpt solid %s' % (ln[1], ln[0]))
    rad = radius(g, adj, b)
    if rad:
        css.append('border-radius:' + rad)
    v = bp.get('vert', 'horz')
    if v in ('vert', 'eaVert', 'vert270'):      # text running down (or up) the box: a turned box of swapped size
        cx, cy = b['x'] + b['w'] / 2, b['y'] + b['h'] / 2
        b['w'], b['h'] = b['h'], b['w']
        b['x'], b['y'] = r2(cx - b['w'] / 2), r2(cy - b['h'] / 2)
        b['rot'] = r2(b['rot'] + (-90 if v == 'vert270' else 90))
    b['css'] = ';'.join(css)
    b['size'] = size
    b['aft'] = r2(aft / size)
    if int(bp.get('numCol', 1)) > 1:
        b['cols'] = int(bp.get('numCol'))
    bu = lv.find(A + 'buChar')
    if bu is not None:
        b['bullet'] = [bu.get('char'), color_of(lv.find(A + 'buClr')) or '', r2(int(lv.get('marL')) / 12700.0 / size)]
    b['fit'] = bp.find(A + 'normAutofit') is not None
    b['prompt'] = ''.join(t.text or '' for t in sp.find(P + 'txBody').iter(A + 't'))
    b['_base'] = dict(face=face, b=bold)
    return b


def layout_pic(sp, ph, lname):
    b = xfrm(sp)
    b['id'] = ph.get('idx')
    g, adj = geom(sp)
    b['geom'] = g
    if adj is not None:
        b['adj'] = adj
    b['tint'] = color_of(sp.find(P + 'spPr')) or '#EEEEEE'
    ln = line_of(sp)
    if ln:
        b['line'] = ln
    nm = sp.find(P + 'nvSpPr').find(P + 'cNvPr').get('name', '')
    if nm == 'Logo':
        b['kind'] = 'logo'
    elif lname.startswith('Document'):
        b['kind'] = 'doc'
    elif b['id'] == '20' and re.match(r'Cover|About|Curriculum', lname):
        b['kind'] = 'me'
    else:
        b['kind'] = 'photo'
    lv = sp.find(P + 'txBody').find(A + 'lstStyle').find(A + 'lvl1pPr')
    b['ink'] = color_of(lv.find(A + 'defRPr')) or '#666666'
    return b


def pagenum_box(sp):
    b = xfrm(sp)
    bp = sp.find(P + 'txBody').find(A + 'bodyPr')
    p = sp.find(P + 'txBody').find(A + 'p')
    ppr = p.find(A + 'pPr')
    rp = p.find(A + 'fld').find(A + 'rPr')
    size = int(rp.get('sz')) / 100.0
    fc, lh = font_css(rp.find(A + 'latin').get('typeface'), rp.get('b') == '1')
    css = [fc, 'font-size:%.2fpt' % size, 'color:' + (color_of(rp) or '#000'), 'line-height:%.3f' % lh,
           'text-align:' + {'l': 'left', 'ctr': 'center', 'r': 'right'}[ppr.get('algn', 'l') if ppr is not None else 'l'],
           'justify-content:' + {'t': 'flex-start', 'ctr': 'center', 'b': 'flex-end'}[bp.get('anchor', 't')]]
    if rp.get('i') == '1':
        css.append('font-style:italic')
    b['css'] = ';'.join(css)
    return b


def table_html(gf):
    """A table of a slide -> absolutely placed HTML table (cells are editable in the maker)."""
    x = gf.find(P + 'xfrm')
    off = x.find(A + 'off')
    tbl = gf.find('.//' + A + 'tbl')
    cols = [int(c.get('w')) / MM for c in tbl.find(A + 'tblGrid')]
    w = sum(cols)
    h = ['<table style="left:%.2fmm;top:%.2fmm;width:%.2fmm"><colgroup>' % (int(off.get('x')) / MM, int(off.get('y')) / MM, w)]
    h += ['<col style="width:%.3f%%">' % (c / w * 100) for c in cols]
    h.append('</colgroup>')
    for tr in tbl.findall(A + 'tr'):
        h.append('<tr style="height:%.2fmm">' % (int(tr.get('h')) / MM))
        for tc in tr.findall(A + 'tc'):
            pr = tc.find(A + 'tcPr')
            css = ['padding:%.2fmm %.2fmm' % (int(pr.get('marT', 45720)) / MM, int(pr.get('marL', 91440)) / MM),
                   'vertical-align:' + {'t': 'top', 'ctr': 'middle', 'b': 'bottom'}[pr.get('anchor', 't')]]
            for side, name in (('L', 'left'), ('R', 'right'), ('T', 'top'), ('B', 'bottom')):
                ln = pr.find(A + 'ln' + side)
                c = color_of(ln)
                if c:
                    d = ln.find(A + 'prstDash')
                    dash = 'solid' if d is None or d.get('val') == 'solid' else ('dotted' if 'Dot' in d.get('val') or d.get('val') == 'dot' else 'dashed')
                    css.append('border-%s:%.2fpt %s %s' % (name, max(int(ln.get('w')) / 12700.0, 0.5), dash, c))
            f = color_of(pr)
            if f:
                css.append('background:' + f)
            paras = []
            first = True
            for p in tc.find(A + 'txBody').findall(A + 'p'):
                ppr = p.find(A + 'pPr')
                al = {'l': 'left', 'ctr': 'center', 'r': 'right'}[ppr.get('algn', 'l') if ppr is not None else 'l']
                if first:
                    css.append('text-align:' + al)
                r = p.find(A + 'r')
                rp = r.find(A + 'rPr') if r is not None else p.find(A + 'endParaRPr')
                st = []
                if rp is not None:
                    lat = rp.find(A + 'latin')
                    fc, lh = font_css(lat.get('typeface') if lat is not None else 'Arial', rp.get('b') == '1')
                    st = [fc, 'font-size:%.2fpt' % (int(rp.get('sz', 1100)) / 100.0), 'line-height:%.3f' % lh]
                    c = color_of(rp)
                    if c:
                        st.append('color:' + c)
                    if rp.get('i') == '1':
                        st.append('font-style:italic')
                    if rp.get('cap') == 'all':
                        st.append('text-transform:uppercase')
                    if int(rp.get('spc') or 0):
                        st.append('letter-spacing:%.2fpt' % (int(rp.get('spc')) / 100.0))
                t = r.find(A + 't').text if r is not None else ''
                if first:
                    css += st
                    paras.append(mark(t or ''))
                else:
                    paras.append('<div style="%s">%s</div>' % (';'.join(st), mark(t or '')))
                first = False
            h.append('<td style="%s">%s</td>' % (';'.join(css), ''.join(paras)))
        h.append('</tr>')
    h.append('</table>')
    return ''.join(h)


def save_art(blob, outdir):
    """Page artwork, shared by every pack that uses the same picture: the template's own file, untouched
    (300 dpi on A4), and a light copy for the screen at normal size."""
    import hashlib, io
    from PIL import Image
    h = hashlib.md5(blob).hexdigest()[:12]
    adir = os.path.join(outdir, 'art')
    os.makedirs(adir, exist_ok=True)
    full, small = os.path.join(adir, h + '.jpg'), os.path.join(adir, h + '-s.jpg')
    im = Image.open(io.BytesIO(blob))
    if not os.path.exists(full):
        open(full, 'wb').write(blob)
    if not os.path.exists(small):
        sm = im.convert('RGB').resize((1240, round(1240 * im.height / im.width)), Image.LANCZOS)
        sm.save(small, 'JPEG', quality=82, subsampling=1, optimize=True)
    sw, sh = Image.open(small).size
    return dict(art=h, aw=im.width, ah=im.height, ab=os.path.getsize(full), sw=sw, sh=sh, sb=os.path.getsize(small))


def slim(svg, tmp):
    """Artwork that is one big page picture: keep it at print size (A4 at 200 dpi), not larger."""
    s = open(svg, encoding='utf8').read()

    def one(m):
        raw = base64.b64decode(m.group(1))
        if len(raw) < 300000:
            return m.group(0)
        a, b = os.path.join(tmp, 'in.jpg'), os.path.join(tmp, 'out.jpg')
        open(a, 'wb').write(raw)
        subprocess.run(['convert', a, '-resize', '1654x1654>', '-sampling-factor', '4:2:0', '-quality', '84', b], check=True)
        small = open(b, 'rb').read()
        return 'data:image/jpeg;base64,' + base64.b64encode(small if len(small) < len(raw) else raw).decode()
    t = re.sub(r'data:image/jpeg;base64,([A-Za-z0-9+/=\s]+)', one, s)
    if len(t) < len(s):
        open(svg, 'w', encoding='utf8').write(t)


def export(src, outdir, key, name, level, cover=None):
    out = os.path.join(outdir, key)
    os.makedirs(out, exist_ok=True)
    prs = Presentation(src)
    layouts = list(prs.slide_layouts)
    L = []
    for lay in layouts:
        d = dict(name=lay.name, text=[], pics=[])
        tree = lay._element.cSld.spTree
        arts = [sh for sh in lay.shapes if sh.shape_type == 13 and not sh.is_placeholder]
        if len(arts) != 1 or abs(arts[0].width - prs.slide_width) > prs.slide_width * 0.01 or arts[0].image.content_type != 'image/jpeg':
            raise SystemExit('layout "%s": expected one full-page JPEG as artwork' % lay.name)
        d.update(save_art(arts[0].image.blob, outdir))
        for sp in list(tree):
            if sp.tag != P + 'sp':
                continue
            ph = sp.find(P + 'nvSpPr').find(P + 'nvPr').find(P + 'ph')
            if ph is not None:
                (d['pics'] if ph.get('type') == 'pic' else d['text']).append(
                    layout_pic(sp, ph, lay.name) if ph.get('type') == 'pic' else layout_box(sp, ph))
            elif sp.find('.//' + A + 'fld') is not None:
                d['num'] = pagenum_box(sp)
                tree.remove(sp)
        # a picture that sits on a filled text box (a logo over a colour fade) stays on top of it
        for pc in d['pics']:
            for tb in d['text']:
                if ('background:' in tb['css'] and not (pc['x'] <= tb['x'] and pc['y'] <= tb['y'] and pc['w'] >= tb['w'] and pc['h'] >= tb['h'])
                        and pc['x'] < tb['x'] + tb['w'] and tb['x'] < pc['x'] + pc['w']
                        and pc['y'] < tb['y'] + tb['h'] and tb['y'] < pc['y'] + pc['h']
                        and pc['w'] * pc['h'] < tb['w'] * tb['h']):
                    pc['top'] = 1
        L.append(d)

    pages = []
    for s in prs.slides:
        li = layouts.index(s.slide_layout)
        lay = L[li]
        pg = dict(l=li, t={}, tb=[], im={})
        for sp in s._element.cSld.spTree:
            if sp.tag == P + 'graphicFrame' and sp.find('.//' + A + 'tbl') is not None:
                pg['tb'].append(table_html(sp))
                continue
            if sp.tag == P + 'pic':
                ph = sp.find(P + 'nvPicPr').find(P + 'nvPr').find(P + 'ph')
                if ph is not None:
                    rid = sp.find(P + 'blipFill').find(A + 'blip').get(R + 'embed')
                    part = s.part.related_part(rid)
                    fn = 'img-%d-%s.%s' % (len(pages), ph.get('idx'), part.content_type.split('/')[-1].replace('jpeg', 'jpg'))
                    with open(os.path.join(out, fn), 'wb') as f:
                        f.write(part.blob)
                    pg['im'][ph.get('idx')] = fn
                continue
            if sp.tag != P + 'sp':
                continue
            ph = sp.find(P + 'nvSpPr').find(P + 'nvPr').find(P + 'ph')
            if ph is None or ph.get('type') == 'pic':
                continue
            bid = 'title' if ph.get('type') == 'title' else ph.get('idx')
            box = next((b for b in lay['text'] if b['id'] == bid), None)
            if box is None:
                continue
            pg['t'][bid] = paras_html(sp.find(P + 'txBody'), box['size'], box['_base'])
        pages.append(pg)
    # the last page of a template is its user guide: not part of the portfolio
    if pages and 'template' in re.sub(r'<[^>]+>', '', pages[-1]['t'].get('title', '')).lower():
        pages.pop()
    for d in L:
        for b in d['text']:
            del b['_base']

    for old in os.listdir(out):
        if re.match(r'bg-\d+\.svg$', old):
            os.remove(os.path.join(out, old))
    with tempfile.TemporaryDirectory() as tmp:
        if cover:
            subprocess.run(['convert', cover, '-resize', '420x', '-quality', '82', os.path.join(out, 'thumb.jpg')], check=True)
        else:
            subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', tmp, src], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
            pdf = os.path.join(tmp, os.path.splitext(os.path.basename(src))[0] + '.pdf')
            subprocess.run(['pdftoppm', '-jpeg', '-r', '50', '-f', '1', '-l', '1', '-singlefile', pdf, os.path.join(out, 'thumb')], check=True)
    import shutil
    pptx_name = os.path.basename(src)
    shutil.copy(src, os.path.join(out, pptx_name))
    data = dict(key=key, name=name, level=level, pptx=pptx_name, layouts=L, pages=pages)
    with open(os.path.join(out, 'data.js'), 'w', encoding='utf8') as f:
        f.write('window.PF_DESIGN(%s);\n' % json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    # list of all designs found in OUTDIR
    idx = []
    for k in sorted(os.listdir(outdir)):
        fp = os.path.join(outdir, k, 'data.js')
        if os.path.exists(fp):
            m = re.match(r'window\.PF_DESIGN\(\{"key":"([^"]*)","name":"([^"]*)","level":"([^"]*)","pptx":"([^"]*)"', open(fp, encoding='utf8').read(400))
            if m:
                idx.append(dict(key=m.group(1), name=m.group(2), level=m.group(3), pptx=m.group(4)))
    with open(os.path.join(outdir, 'index.js'), 'w', encoding='utf8') as f:
        f.write('window.PF_INDEX=%s;\n' % json.dumps(idx, ensure_ascii=False))
    print(key, name, len(L), 'layouts', len(pages), 'pages')


if __name__ == '__main__':
    a = sys.argv
    export(a[1], a[2], a[3], a[4], a[5], a[6] if len(a) > 6 else None)
