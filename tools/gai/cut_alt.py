# Cut the second set of class art (2026-11-29): every class drawn as the other sex. Same steps as cut.py.
# The old art is men, except enchanter, songweaver and druid (women). New files are <class>_f.png, or <class>_m.png for those three.
# Usage: python3 tools/gai/cut_alt.py game   (reads the uploads in /mnt/user-data/uploads/)
import sys, os
import numpy as np
from PIL import Image
src = open(os.path.join(os.path.dirname(__file__), 'cut.py')).read().split("T1=['squire'")[0]
exec(src)   # key, figures, figures_grid, pose, sheet, blue, tint
U = '/mnt/user-data/uploads/'; OUT = sys.argv[1]
BASE_F = {'enchanter', 'songweaver', 'druid'}
alt = lambda n: n + ('_m' if n in BASE_F else '_f')
T1 = ['squire', 'scout', 'acolyte', 'apprentice']
T2 = ['warrior', 'sentinel', 'bulwark', 'rogue', 'monk', 'berserker', 'archer', 'marksman', 'tracker', 'cleric', 'druid', 'shaman', 'wizard', 'necro', 'enchanter', 'bard']
T3 = ['shadowknight', 'shadowmage', 'warlord', 'assassin', 'songweaver', 'spellbow', 'paladin', 'blood_knight', 'warden', 'siegebreaker', 'zen_archer', 'ranger', 'beastlord', 'ascetic', 'inquisitor', 'stormcaller']
for f, names, grid in [('d5751dd7-image.jpg', T1, False), ('9b03df89-image.jpg', T2, True), ('2e77e167-image.jpg', T3, True)]:
    figs = figures_grid(U + f, True, 8, 4) if grid else figures(U + f)
    assert len(figs) == 2 * len(names), (f, len(figs))
    hs = sorted(x.shape[0] for x in figs); scale = 54 / hs[len(hs) // 2]
    for i, n in enumerate(names):
        for team in ('ally', 'enemy'):
            sheet(figs[2 * i], figs[2 * i + 1], scale, team).save(OUT + '/sprites/gai/' + team + '/' + alt(n) + '.png')
# portraits: (file, [(class, box)]) with boxes as fractions of the image, or a plain 2x2 list
Q = [(0, 0, .5, .5), (.5, 0, 1, .5), (0, .5, .5, 1), (.5, .5, 1, 1)]
P = [('afc7acd5-image.jpg', ['monk', 'berserker', 'archer', 'marksman']), ('edcaef5a-image.png', ['warden', 'siegebreaker', 'zen_archer', 'ranger']),
     ('50a4153e-image.jpg', ['songweaver', 'spellbow', 'paladin', 'blood_knight']), ('a44557a9-image.jpg', ['warrior', 'sentinel', 'bulwark', 'rogue']),
     ('dc48b065-image.jpg', ['tracker', 'cleric', 'druid', 'shaman']), ('28c8fa4e-image.png', ['beastlord', 'ascetic', 'inquisitor', 'stormcaller']),
     ('49a45eb5-image.jpg', ['wizard', 'necro', 'enchanter', 'bard']),
     # the Ascetic's portrait was redone on its own (the Frostbound sheet had an archer in its slot)
     ('1a0a798f-image.png', [('ascetic', (0, 0, 1, 1))]),
     # mixed sheets (4 across, 2 down): pick the cells by hand
     ('acd0f814-image.jpg', [('shadowknight', (0, 0, .25, .5)), ('shadowmage', (.25, 0, .5, .5)), ('assassin', (.75, 0, 1, .5)), ('warlord', (0, .5, .25, 1))]),
     ('cd532942-image.jpg', [('squire', (0, 0, .25, .5)), ('scout', (.25, 0, .5, .5)), ('apprentice', (.75, 0, 1, .5)), ('acolyte', (0, .5, .25, 1))])]
PS = 128
for f, items in P:
    A = key(U + f); H, W = A.shape[:2]
    if isinstance(items[0], str): items = list(zip(items, Q))
    for n, (a, b, c, d) in items:
        x0, y0, x1, y1 = int(a * W), int(b * H), int(c * W), int(d * H)
        im = Image.fromarray(A[y0 + 4:y1 - 4, x0 + 4:x1 - 4]); s = min(im.size)
        im = im.crop(((im.width - s) // 2, 0, (im.width - s) // 2 + s, s)).resize((PS, PS), Image.LANCZOS)
        im.save(OUT + '/portraits_gai/' + alt(n) + '.png')
