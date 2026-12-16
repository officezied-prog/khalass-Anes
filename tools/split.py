"""Split index.html into small source files in src/, so one part can be read and changed without the rest.

Usage:  python -I tools/split.py [index.html] [src-dir]
Then:   python -I tools/build.py  puts them back together into index.html, byte for byte.

src/ holds:  00-head.html (up to and with <style>), 01-style.css, 02-body.html (from </style> to the main <script>),
js/NN-name.js (the main script, cut at its '/* ---------- ' section comments, grouped by the table below),
99-tail.html (from the main </script> to the end), and order.txt (the build order).
A section comment that is not in the table stays in the file before it, so new sections need no change here.
"""
import os
import sys

# (file name, start of the section comment that begins it). The first file also takes the lines before it.
JS = [
    ('01-core.js', None),
    ('02-fabric.js', '/* ---------- fabric surface'),
    ('03-render.js', '/* ---------- garment build'),
    ('04-colour-codes-textfx.js', '/* ---------- colour codes'),
    ('05-fabric-picker.js', '/* ---------- fabric2'),
    ('06-catalog.js', '/* ---------- catalog'),
    ('07-history-sizes-check.js', '/* ---------- history module'),
    ('08-glue.js', '/* ---------- glue between'),
    ('09-font-browser-camera.js', '/* ---------- font browser'),
    ('10-ui.js', '/* ---------- property binding'),
    ('11-files-pattern-tech.js', '/* ---------- saving'),
    ('12-3d.js', '/* ---------- 3D ---------- */'),
    ('13-panels.js', '/* ---------- colour panels'),
    ('14-print-methods.js', '/* ---------- print method per part'),
    ('15-sticker-library.js', '/* ---------- stickers: the built-in library'),
    ('16-stickers.js', '/* ---------- stickers: "Stickers and shapes"'),
    ('17-hq-print-files.js', '/* ---------- hq: big, sharp print files'),
    ('18-cut-out.js', '/* ---------- cut out a part of a picture'),
    ('19-text-effects.js', '/* ---------- tx2: more text effects'),
    ('20-labels.js', '/* ---------- LBL: clothing labels and tags'),
    ('21-order.js', '/* ---------- order (ORD)'),
    ('22-sharper-print.js', '/* ---------- sharper print (shp)'),
    ('23-mockups-tryon.js', '/* ---------- mockups and try-on'),
    ('24-approval-occasions-pack.js', '/* ---------- occasions, customer approval'),
    ('99-start.js', '/* ---------- sample design'),
]


def main():
    src_html = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
    out = sys.argv[2] if len(sys.argv) > 2 else 'src'
    with open(src_html, encoding='utf-8', newline='') as f:
        lines = f.read().splitlines(keepends=True)

    def find(pred, start=0, last=False):
        idx = [i for i in range(start, len(lines)) if pred(lines[i].rstrip('\r\n'))]
        if not idx:
            sys.exit('split: a fixed line was not found; nothing written')
        return idx[-1] if last else idx[0]

    st = find(lambda s: s == '<style>')
    st_end = find(lambda s: s == '</style>', st)
    main = find(lambda s: s == '<script>', st_end, last=True)
    main_end = find(lambda s: s == '</script>', main, last=True)

    parts = [('00-head.html', lines[:st + 1]), ('01-style.css', lines[st + 1:st_end]),
             ('02-body.html', lines[st_end:main + 1])]
    js = lines[main + 1:main_end]
    cuts = [0]
    for name, mark in JS[1:]:
        hits = [i for i, s in enumerate(js) if s.startswith(mark)]
        if len(hits) != 1:
            sys.exit(f'split: section {mark!r} found {len(hits)} times (need 1); nothing written')
        if hits[0] <= cuts[-1]:
            sys.exit(f'split: section {mark!r} is out of order; nothing written')
        cuts.append(hits[0])
    cuts.append(len(js))
    for k, (name, _) in enumerate(JS):
        parts.append(('js/' + name, js[cuts[k]:cuts[k + 1]]))
    parts.append(('99-tail.html', lines[main_end:]))

    os.makedirs(os.path.join(out, 'js'), exist_ok=True)
    keep = {p for p, _ in parts}
    for d, sub in ((out, ''), (os.path.join(out, 'js'), 'js/')):
        for fn in os.listdir(d):
            p = sub + fn
            if os.path.isfile(os.path.join(d, fn)) and p not in keep and (fn.endswith('.js') or fn.endswith('.html') or fn.endswith('.css')):
                os.remove(os.path.join(d, fn))
    for p, chunk in parts:
        with open(os.path.join(out, p), 'w', encoding='utf-8', newline='') as f:
            f.write(''.join(chunk))
    with open(os.path.join(out, 'order.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(p for p, _ in parts) + '\n')
    for p, chunk in parts:
        print(f'{p:34} {sum(len(s.encode("utf-8")) for s in chunk) / 1024:7.1f} KB')


if __name__ == '__main__':
    main()
