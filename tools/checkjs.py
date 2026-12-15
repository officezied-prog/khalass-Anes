"""Syntax-check every inline <script> of an HTML file with node --check.
Usage: python -I checkjs.py <index.html>   (prints OK or the node error; exit code 1 on error)"""
import re, subprocess, sys, os, tempfile
html = open(sys.argv[1], encoding='utf-8').read()
bad = 0
for n, m in enumerate(re.finditer(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', html, re.S)):
    attrs, body = m.group(1), m.group(2)
    if 'json' in attrs.lower() or not body.strip():
        continue
    fd, p = tempfile.mkstemp(suffix='.js')
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(body)
    r = subprocess.run(['node', '--check', p], capture_output=True, text=True)
    os.remove(p)
    line = html[:m.start(2)].count('\n')
    if r.returncode:
        bad = 1
        print(f'script #{n} (starts at html line {line + 1}) FAILED:\n' + r.stderr[-3000:])
    else:
        print(f'script #{n} (html line {line + 1}, {len(body)} chars) OK')
sys.exit(bad)
