#!/usr/bin/env python3
"""Hand-drawn battle and dungeon maps: the drawing format, the checks and the JavaScript writer (design/battle_map_rules.md).

A map is a list of rows, each 'heights | marks' (same length; spaces are ignored, so odd rows may be indented to show the hex stagger).
    heights  '0'-'9' a flat tile at that height, 'X' a flat tile at 10 (tall maps only)
             'A'-'J' a slope tile at 0.5 ... 9.5 (A 0.5, B 1.5, C 2.5 ... J 9.5): its top tilts to meet the tiles around it, up to a
                     level from one side to the other (a steep slope: 1 level a tile)
             'a'-'j' a flat half block at 0.5 ... 9.5 (a 0.5, b 1.5 ... j 9.5): a half step, free to step on from the level above or below
             'K'-'T' a gentle slope at 0.25 ... 9.25, 'k'-'t' a gentle slope at 0.75 ... 9.75 (K 0.25, k 0.75, L 1.25, l 1.75 ...):
                     slopes that rise half a level a tile; a run K k L l M ... climbs 1 level every 2 tiles
             '#' a void (a hole in the footprint)
    marks    '.' plain ground
             a prop letter (t d b w l p c f g h r i k v x n e y j a u o R M) - a blocked tile, except 'h' (a stone wall, raised by
             wallsPass in data/maps.js to 2 above the highest open ground beside its run; write its height as 0)
             'P' player spawn, 'E' enemy spawn, 'L' the enemy leader's spawn (listed first in E); spawns are listed row by row
             'Z' a zone tile (the map's `zone` name; also plain ground)
             '#' under a void
The step rule is the game's (data/terrain.js, design/visual_pass.md "Height scale and step rule"): a step is measured at the edge
the two tiles share; edges that meet within half a level are free (slopes), otherwise it is a ledge (cliff) whose height must be
within the unit's Jump. Moves: 1 a step, plus 1 for climbing up any ledge (design/battle_map_rules.md, map pass 3).

Checks per map: size 10-14, 8 spawns a side on free land, each side's spawns on one level, heights <= 8 (walls <= 10), or <= 10
(walls <= 12) on a map marked tall=True, every walkable tile reachable with Jump 1 (walls not walkable), both spawn groups joined,
free tiles >= 50% of the land, no blocking clump over 10 tiles (water, lava and sulphur excepted), no duplicates, and 180-degree
rotation symmetry when sym=True. The report gives, per map, the cheapest walk between the sides with Jump 1 and Jump 2 (in moves),
the levels, and counts of slopes, half blocks, ledges (over half a level, up to 1), short cliffs (over 1 and under 2: Jump 2
only) and cliffs (2 or more).
"""
import json, heapq
from smooth import smooth

PROPS = set('tdbwlpcfghrikvxneyjauoRM')              # R great root, M giant mushrooms (the Rootdark)
LIQUID = set('wly')
SLOPE_CH = 'ABCDEFGHIJ'                     # A = 0.5 ... J = 9.5 (steep slopes)
HALF_CH = 'abcdefghij'                      # a = 0.5 ... j = 9.5 (flat half blocks)
GENT_LO, GENT_HI = 'KLMNOPQRST', 'klmnopqrst'  # K = 0.25, k = 0.75 ... T = 9.25, t = 9.75 (gentle slopes)
MAPS, SEEN = [], set()

def nb(x, y):
    """The six neighbours in data/terrain.js order: index i is the neighbour across edge i (corner i to corner i+1)."""
    if y & 1: return [(x + 1, y - 1), (x + 1, y), (x + 1, y + 1), (x, y + 1), (x - 1, y), (x, y - 1)]
    return [(x, y - 1), (x + 1, y), (x, y + 1), (x - 1, y + 1), (x - 1, y), (x - 1, y - 1)]

def hch(c):
    """Height character -> (height, is_slope); None for a void."""
    if c == '#': return None
    if c == 'X': return (10, False)
    if c.isdigit(): return (int(c), False)
    if c in SLOPE_CH: return (SLOPE_CH.index(c) + .5, True)
    if c in HALF_CH: return (HALF_CH.index(c) + .5, False)
    if c in GENT_LO: return (GENT_LO.index(c) + .25, True)
    if c in GENT_HI: return (GENT_HI.index(c) + .75, True)
    raise ValueError(c)

def fmt_h(v, slope):
    f = v - int(v)
    if slope and not f: return '~'
    if slope: return {.5: SLOPE_CH, .25: GENT_LO, .75: GENT_HI}[f][int(v)]
    if f: return HALF_CH[int(v)]
    return 'X' if v == 10 else str(int(v))

class Terrain:
    """A port of data/terrain.js (corner, edgeH, cliff) for one map."""
    def __init__(s, h, slopes, void, W, H): s.h, s.sl, s.void, s.W, s.H = h, slopes, void, W, H
    def inb(s, x, y): return 0 <= x < s.W and 0 <= y < s.H
    def corner(s, x, y, i):
        h = s.h[y][x]
        if (x, y) not in s.sl: return h
        N = nb(x, y); at = [t for t in [(x, y), N[(i + 5) % 6], N[i]] if s.inb(*t) and t not in s.void]
        sl = [s.h[b][a] for a, b in at if (a, b) in s.sl and abs(s.h[b][a] - h) <= 1.25]; fl = [s.h[b][a] for a, b in at if (a, b) not in s.sl]
        avg = sum(sl) / len(sl)
        f = sorted([v for v in fl if abs(v - avg) <= .5], key=lambda v: abs(v - avg))
        return max(h - .5, min(h + .5, f[0] if f else avg))
    def edge(s, x, y, i): return (s.corner(x, y, i) + s.corner(x, y, (i + 1) % 6)) / 2 if (x, y) in s.sl else s.h[y][x]
    def cliff(s, ax, ay, bx, by):
        i = nb(ax, ay).index((bx, by)); d = s.edge(bx, by, (i + 3) % 6) - s.edge(ax, ay, i)
        return 0 if abs(d) <= .5 else d
    def walk(s, start, jump, blocked):
        """Cheapest moves from start: 1 a step, 2 up a ledge; steps above Jump are not allowed."""
        dist = {start: 0}; q = [(0, start)]
        while q:
            d, (x, y) = heapq.heappop(q)
            if d > dist[(x, y)]: continue
            for a, b in nb(x, y):
                if not s.inb(a, b) or (a, b) in blocked: continue
                c = s.cliff(x, y, a, b)
                if abs(c) > jump: continue
                nd = d + (2 if c > 0 else 1)
                if nd < dist.get((a, b), 1e9): dist[(a, b)] = nd; heapq.heappush(q, (nd, (a, b)))
        return dist

def written(h, slopes, x, y):
    """The height as written in the map's heights (a slope's whole level; a flat half block as it is)."""
    v = h[y][x]; return int(v) if (x, y) in slopes else v

def walls_pass(h, pr, void, W, H, slopes=()):
    """Same as wallsPass in data/maps.js: each run of 'h' becomes 2 above the highest open ground touching it, as written in the
    heights (a slope counts its whole level, a half block its half)."""
    wall = {k for k, c in pr.items() if c == 'h'}; seen = set()
    for k0 in wall:
        if k0 in seen: continue
        run, q = [], [k0]; seen.add(k0)
        while q:
            k = q.pop(); run.append(k)
            for t in nb(*k):
                if t in wall and t not in seen: seen.add(t); q.append(t)
        base = -1
        for k in run:
            for a, b in nb(*k):
                if 0 <= a < W and 0 <= b < H and (a, b) not in wall and (a, b) not in void and (a, b) not in pr: base = max(base, written(h, slopes, a, b))
        for x, y in run: h[y][x] = max(base, 0) + 2

def M(mid, name, theme, rows, zone=None, sym=False, dungeon=False, pool=None, note='', tall=False):
    def tok(r):
        a, b = (t.replace(' ', '') for t in r.split('|'))
        assert len(a) == len(b), f'{mid}: {r!r} heights {len(a)} marks {len(b)}'
        return list(zip(a, b))
    rows = [tok(r) for r in rows]
    H = len(rows); W = len(rows[0])
    h = [[0] * W for _ in range(H)]; void = set(); slopes = set(); pr = {}; P = []; E = []; L = []; Z = []
    for y, r in enumerate(rows):
        assert len(r) == W, f'{mid}: row {y} has {len(r)} tiles, want {W}'
        for x, (hc, c) in enumerate(r):
            v = hch(hc)
            if v is None: void.add((x, y)); continue
            h[y][x], isl = v
            if isl: slopes.add((x, y))
            if c in PROPS: pr[(x, y)] = c
            elif c == 'P': P.append((x, y))
            elif c == 'E': E.append((x, y))
            elif c == 'L': L.append((x, y))
            elif c == 'Z': Z.append((x, y))
            else: assert c == '.', f'{mid}: bad mark {c!r} at {x},{y}'
    E = L + E
    if not dungeon: smooth(mid, h, slopes, void, pr, W, H, set(P) | set(E) | set(Z), nb)
    err = []
    if not (10 <= W <= 14 and 10 <= H <= 14): err.append(f'size {W}x{H}')
    if len(P) < 8 or len(E) < 8: err.append(f'spawns P{len(P)} E{len(E)}')
    if len(L) > 1: err.append('more than one leader')
    for side, S in (('P', P), ('E', E)):
        if len({h[y][x] for x, y in S}) > 1: err.append(f'{side} spawns on several levels')
    if any(pr.get(t) == 'h' for t in slopes): err.append('a wall on a slope')
    if any(pr.get(t) not in (None, 'h') and pr.get(t) not in LIQUID for t in slopes): err.append('a prop on a slope')
    walls_pass(h, pr, void, W, H, slopes)
    cap = 10 if tall else 8
    if any(h[y][x] > (cap + 2 if pr.get((x, y)) == 'h' else cap) for y in range(H) for x in range(W) if (x, y) not in void): err.append('too tall')
    T = Terrain(h, slopes, void, W, H)
    blocked = void | set(pr)
    d1 = T.walk(E[0], 1, blocked) if E else {}
    land = [(x, y) for y in range(H) for x in range(W) if (x, y) not in void]
    free = [t for t in land if t not in pr]
    cut = [t for t in free if t not in d1]
    if cut: err.append(f'cut off with Jump 1: {cut[:8]}')
    if any(p not in d1 for p in P): err.append('player spawns not reachable')
    if len(free) < 0.5 * len(land): err.append(f'free {len(free)}/{len(land)}')
    solid = {k for k, c in pr.items() if c not in LIQUID and c != 'h'}; seen = set()
    for k in solid:
        if k in seen: continue
        n, q = 0, [k]; seen.add(k)
        while q:
            t = q.pop(); n += 1
            for u in nb(*t):
                if u in solid and u not in seen: seen.add(u); q.append(u)
        if n > 10: err.append(f'clump of {n} at {k}')
    if sym:
        for y in range(H):
            for x in range(W):
                a, b = W - 1 - x, H - 1 - y
                if ((x, y) in void) != ((a, b) in void) or h[y][x] != h[b][a] or ((x, y) in slopes) != ((a, b) in slopes) or pr.get((x, y)) != pr.get((a, b)):
                    err.append(f'not symmetric at {x},{y}'); break
            else: continue
            break
    sig = (tuple(map(tuple, h)), tuple(sorted(pr.items())), tuple(sorted(void)), tuple(sorted(slopes)))
    if sig in SEEN: err.append('duplicate')
    SEEN.add(sig)
    d2 = T.walk(E[0], 2, void | {k for k, c in pr.items() if c != 'h'}) if E else {}
    ledges = shorts = cliffs = 0
    for y in range(H):
        for x in range(W):
            if (x, y) in blocked: continue
            for a, b in nb(x, y):
                if T.inb(a, b) and (a, b) not in blocked and (b, a) > (y, x):
                    c = abs(T.cliff(x, y, a, b))
                    if c >= 2: cliffs += 1
                    elif c > 1: shorts += 1
                    elif c > 0: ledges += 1
    rep = dict(walk1=min((d1.get(p, 99) for p in P), default=99), walk2=min((d2.get(p, 99) for p in P), default=99),
               hP=h[P[0][1]][P[0][0]] if P else None, hE=h[E[0][1]][E[0][0]] if E else None,
               top=max(h[y][x] for x, y in free) if free else 0, slopes=len(slopes), halves=sum(1 for x, y in free if (x, y) not in slopes and h[y][x] % 1), ledges=ledges, shorts=shorts, cliffs=cliffs,
               walls=sum(1 for c in pr.values() if c == 'h'))
    zones = {zone: [list(t) for t in Z]} if zone else {}
    m = dict(mid=mid, name=name, theme=theme, W=W, H=H, h=h, slopes=slopes, void=void, pr=pr, P=P, E=E, zones=zones, pool=pool,
             sym=sym, dungeon=dungeon, tall=tall, note=note, err=err, rep=rep)
    MAPS.append(m)
    return m

def js(m):
    rocks = sorted(m['pr'], key=lambda t: (t[1], t[0]))
    # the heights as drawn (walls 0: wallsPass in data/maps.js raises them when the page loads); a slope's row holds its whole level,
    # and its real height goes in `slopes`, which the game applies after the wall pass
    hs = [[0 if m['pr'].get((x, y)) == 'h' else written(m['h'], m['slopes'], x, y) for x in range(m['W'])] for y in range(m['H'])]
    if any(v > 9 or v % 1 for r in hs for v in r): heights = 'heights: ' + json.dumps(hs).replace(' ', '')
    else: heights = 'heights: grid3h([' + ', '.join("'" + ''.join(str(v) for v in r) + "'" for r in hs) + '])'
    sp = lambda Lst: '[' + ', '.join(f'[{x},{y}]' for x, y in Lst) + ']'
    vd = sorted(m['void'], key=lambda t: (t[1], t[0]))
    extra = '' if m['sym'] else ', asym: true'
    if m['dungeon']: extra += ', dungeon: true'
    if m['tall']: extra += ', tall: true'
    if m['zones']: extra += f", zones: {json.dumps(m['zones'])}"
    if m['pool']: extra += f", pool: '{m['pool']}'"
    props = ','.join(f'"{x},{y}":"{m["pr"][(x, y)]}"' for x, y in rocks)
    sl = sorted(m['slopes'], key=lambda t: (t[1], t[0]))
    slopes = (',\n    slopes: [' + ', '.join(f'[{x},{y},{m["h"][y][x]}]' for x, y in sl) + ']') if sl else ''
    return (f"  // {m['note']}\n" if m['note'] else '') + (
        f"  window.GAME_DATA.maps.{m['mid']} = {{ name: {json.dumps(m['name'])}, theme: '{m['theme']}'{extra},\n"
        f"    {heights},\n    voids: [{', '.join(f'[{x},{y}]' for x, y in vd)}],\n"
        f"    rocks: [{', '.join(f'[{x},{y}]' for x, y in rocks)}], props: {{{props}}}{slopes},\n"
        f"    spawns: {{ P: {sp(m['P'])}, E: {sp(m['E'])} }} }};")

def ascii_(m):
    out = [f"{m['mid']} {m['name']} {m['W']}x{m['H']} {m['theme']} {'sym' if m['sym'] else 'asym'} {m['rep']}"]
    for y in range(m['H']):
        cells = []
        for x in range(m['W']):
            t = (x, y)
            if t in m['void']: cells.append('  '); continue
            cells.append(fmt_h(m['h'][y][x], t in m['slopes']) + (m['pr'].get(t) or ('L' if t == m['E'][0] else 'E' if t in m['E'] else 'P' if t in m['P'] else '.')))
        out.append(('  ' if y & 1 else '') + '  '.join(cells))
    return '\n'.join(out)

def rows_from(W, H, hfun, marks=None):
    """Build 'heights | marks' rows from hfun(x, y) -> a height (x.5 makes a slope), or None for a void, and a marks dict."""
    marks = marks or {}; out = []
    for y in range(H):
        hs, ms = '', ''
        for x in range(W):
            v = hfun(x, y)
            if v is None: hs += '#'; ms += '#'; continue
            hs += fmt_h(v, v != int(v)); ms += marks.get((x, y), '.')
        out.append(hs + ' | ' + ms)
    return out

def put(marks, s, pts):
    """Mark a list of (x, y) points with the letter s."""
    for p in pts: marks[tuple(p)] = s
    return marks
