# python3 sheet.py <out_prefix> <dir> [ids...]: contact sheets of shoot.js screenshots, 12 maps per image (3 columns x 4 rows), labelled.
# An optional labels.txt in <dir> (id<TAB>label per line) adds a second line under each name.
import sys, os
from PIL import Image, ImageDraw, ImageFont
pre, d = sys.argv[1], sys.argv[2]; ids = sys.argv[3:] or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.png'))
labels = {}
if os.path.exists(os.path.join(d, 'labels.txt')):
    for ln in open(os.path.join(d, 'labels.txt')):
        k, _, v = ln.strip().partition('\t'); labels[k] = v
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15); F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
except Exception: F = F2 = ImageFont.load_default()
CW, CH, cols = 400, 330, 3
for n in range(0, len(ids), 12):
    chunk = ids[n:n + 12]; rows = (len(chunk) + cols - 1) // cols
    S = Image.new('RGB', (CW * cols, CH * rows), (18, 22, 28)); D = ImageDraw.Draw(S)
    for i, k in enumerate(chunk):
        im = Image.open(os.path.join(d, k + '.png')).convert('RGB'); im.thumbnail((CW - 10, CH - 46))
        x, y = (i % cols) * CW, (i // cols) * CH
        S.paste(im, (x + (CW - im.width) // 2, y + 40))
        D.text((x + 8, y + 4), k, fill=(240, 220, 150), font=F)
        if k in labels: D.text((x + 8, y + 22), labels[k][:62], fill=(190, 200, 210), font=F2)
    S.save(f'{pre}_{n // 12 + 1}.png'); print(f'{pre}_{n // 12 + 1}.png')
