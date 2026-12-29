"""Measures what is really drawn in each status sheet (its opaque box over all frames, in sheet pixels) and writes game/fx_boxes.js,
which fx_status.js uses to fit a status to the figure. Run after a new status art is built: python3 -I tools/fx/boxes.py"""
import json, os, re, subprocess
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game')
js = "global.window={};const fs=require('fs');eval(fs.readFileSync(process.argv[1]+'/fx_index.js','utf8'));const M=window.FX_MAP.status,o={};for(const k of new Set(Object.values(M)))o[k]=window.FX_INDEX[k];console.log(JSON.stringify(o))"
idx = json.loads(subprocess.check_output(['node', '-e', js, ROOT]))
out = {}
for k, e in sorted(idx.items()):
    im = Image.open(os.path.join(ROOT, 'fx', e.get('file') or e.get('f') or re.sub(r'[/:]', '_', k) + '.png')).convert('RGBA')
    w, h, cols, L = e['w'], e['h'], im.width // e['w'], []
    for i in range(e['n']):
        a = im.crop(((i % cols) * w, (i // cols) * h, (i % cols) * w + w, (i // cols) * h + h)).getchannel('A').point(lambda v: 255 if v > 90 else 0)
        # rows and columns with a few pixels only (a stray spark) do not count
        px = a.load(); xs = [x for x in range(w) if sum(px[x, y] > 0 for y in range(h)) > 2]; ys = [y for y in range(h) if sum(px[x, y] > 0 for x in range(w)) > 2]
        if xs and ys: L.append((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
    if not L: L = [(0, 0, w, h)]
    q = lambda j, p: sorted(b[j] for b in L)[min(len(L) - 1, int(len(L) * p))]
    out[k] = [q(0, .15), q(1, .15), q(2, .85), q(3, .85)]
open(os.path.join(ROOT, 'fx_boxes.js'), 'w').write('// What is drawn in each status sheet: [left, top, right, bottom] in sheet pixels. Made by tools/fx/boxes.py.\nwindow.FX_BOXES = ' + json.dumps(out, separators=(',', ':')).replace('],"', '],\n  "') + ';\n')
print(len(out), 'boxes')
