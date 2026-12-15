"""Join the source files in src/ (in the order of src/order.txt) into index.html, the one file the app runs from.

Usage:  python -I tools/build.py [src-dir] [index.html]
Edit the files in src/, then run this. tools/split.py does the opposite.
"""
import hashlib
import os
import sys


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else 'src'
    out = sys.argv[2] if len(sys.argv) > 2 else 'index.html'
    with open(os.path.join(src, 'order.txt'), encoding='utf-8') as f:
        order = [s.strip() for s in f if s.strip()]
    data = b''
    for p in order:
        with open(os.path.join(src, p), 'rb') as f:
            data += f.read()
    with open(out, 'wb') as f:
        f.write(data)
    print(f'built {out}: {len(order)} parts, {len(data)} bytes, md5 {hashlib.md5(data).hexdigest()}')


if __name__ == '__main__':
    main()
