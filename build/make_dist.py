# Builds index.html (what gets published) from src/index.html (the readable source):
# 1) puts the two fonts inside the page, so no font server is needed
# 2) shrinks the script and styles with build/minify.js (strings stay exactly the same)
import base64, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# usage: python3 build/make_dist.py [source.html] [output.html]
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'src', 'index.html')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'index.html')
LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
THAI = 'U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC'
# Anuphan is kept for Thai only: English body text uses the phone's own sans-serif, which saves about 47 KB
FACES = [('Anuphan', '400 700', 'anuphan-thai.woff2', THAI), ('Fredoka', '500 700', 'fredoka-latin.woff2', LATIN)]
def face(fam, w, f, rng):
    b = base64.b64encode(open(os.path.join(ROOT, 'fonts', f), 'rb').read()).decode()
    return "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}" % (fam, w, b, rng)
src = open(SRC, encoding='utf-8').read()
start = src.index('<style id="fontFaces">') + len('<style id="fontFaces">'); end = src.index('</style>', start)
assert '@FONTS@' in src[start:end]
out = src[:start] + ''.join(face(*x) for x in FACES) + src[end:]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
tmp = os.path.join(ROOT, 'build', 'with_fonts.html'); open(tmp, 'w', encoding='utf-8').write(out)
subprocess.run(['node', os.path.join(ROOT, 'build', 'minify.js'), tmp, OUT], check=True)
if not os.environ.get('KEEP_TMP'): os.remove(tmp)
