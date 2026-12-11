"""Map pass 4 (design/map_pass_4.md): turns the NATURAL battle maps' steps into slopes, so a cliff is only where it is meant;
human-made places stay terraced.
The rows in hand_battle.py stay as drawn; this runs on them as they are built. Per map, KEEP says which cliffs stay:
    'all'   (default) every drop of 1.5 or more stays; every smaller step becomes a slope
    'N', 'E', 'S', 'W' (or several)  only drops facing that way stay; the other sides of a hill become ramps
    'none'  every side becomes a slope
    'built' the map is left exactly as drawn (stairs, masonry, quarry cuts: the steps are the place)
Never touched: voids, walls, liquid, spawn levels and zone tiles' levels."""
import math

KEEP = {
    # human-made places keep their steps: crisp terraces (they are rebuilt as places in battle_places.js, a batch at a time)
    **dict.fromkeys('''signal_tower bone_bridge muster_field hungry_mile river_watch forge_trial ashen_obelisk road_marsh_a king_spire long_stair ash_stair warbanner_hill vane_smugglers golden_reach ashfall_reach pyre_field road_plains_a road_plains_b sunken_causeway mirefen saltmere road_river_b vent_of_the_dead quicklime_pits road_ruins_a road_ruins_b bargemans_cairn'''.split(), 'built'),
    # one face of the hill stays sheer
    'beacon_hill': 'N', 'greycrown_peak': 'N', 'brazier_peak': 'N', 'glass_hollow': 'all', 'giants_tooth': 'EW', 'road_highland_a': 'EW', 'last_cairn': 'E',
    'obsidian_terraces': 'W', 'elderwood': 'S', 'gallows_hill': 'SE',
    # nothing here wants a cliff
    'hollow_fields': 'none', 'cooling_fields': 'none', 'sulphur_springs': 'none',
    'road_volcanic_b': 'none',
}
DIRS = {'N': (0, -1), 'E': (1, 0), 'S': (0, 1), 'W': (-1, 0)}
LIQUID = set('wly')

def smooth(mid, h, slopes, void, pr, W, H, fixed, nb):
    keep = KEEP.get(mid, 'all')
    if keep == 'built': return
    land = [(x, y) for y in range(H) for x in range(W) if (x, y) not in void]
    wet = {t for t, c in pr.items() if c in LIQUID}
    ground = [t for t in land if t not in pr]
    G = set(ground)
    around = lambda t: [u for u in nb(*t) if u in G]
    at = lambda t: h[t[1]][t[0]]
    def put(t, v): h[t[1]][t[0]] = int(v) if v == int(v) else v
    slopes.clear()
    # which pairs are a cliff that stays
    wp = lambda t: ((t[0] + .5 * (t[1] & 1)) * math.sqrt(3), t[1] * 1.5)
    def kept(a, b):
        if abs(at(a) - at(b)) < 1.5: return False
        if keep == 'all': return True
        if keep == 'none': return False
        hi, lo = (a, b) if at(a) > at(b) else (b, a)
        p, q = wp(hi), wp(lo); d = math.hypot(q[0] - p[0], q[1] - p[1])
        return any(((q[0] - p[0]) * DIRS[k][0] + (q[1] - p[1]) * DIRS[k][1]) / d > .3 for k in keep)
    cliffs = {frozenset((a, b)) for a in ground for b in around(a) if kept(a, b)}
    # a lone bump or dip of a level (one or two tiles) is a stray block: level it with the ground round it
    seen = set()
    for t0 in ground:
        if t0 in seen: continue
        group, q = [], [t0]; seen.add(t0)
        while q:
            t = q.pop(); group.append(t)
            for u in around(t):
                if u not in seen and at(u) == at(t0): seen.add(u); q.append(u)
        edge = [at(u) - at(t0) for t in group for u in around(t) if u not in group]
        if len(group) <= 2 and not fixed & set(group) and edge and (all(.5 < d <= 1 for d in edge) or all(-1 <= d < -.5 for d in edge)):
            v = min(edge, key=abs) + at(t0)
            for t in group: put(t, v)
    # ease every other pair to within a level (a slope's reach), moving the free tile
    for _ in range(300):
        moved = False
        for a in ground:
            for b in around(a):
                d = at(a) - at(b)
                if d <= 1 or frozenset((a, b)) in cliffs or (a in fixed and b in fixed): continue
                step = d - 1
                if a in fixed: put(b, at(b) + min(step, .5))
                elif b in fixed: put(a, at(a) - min(step, .5))
                else: put(a, at(a) - .5); put(b, at(b) + .5 if step > .5 else at(b))
                moved = True
        if not moved: break
    # open ground beside a different level tilts to meet it
    for t in ground:
        if any(0 < abs(at(t) - at(u)) <= 1.25 for u in around(t)): slopes.add(t)
    # a prop stays on a flat tile, at the half level of the ground round it
    for t, c in pr.items():
        if c == 'h' or c in LIQUID or t in void: continue
        near = [at(u) for u in around(t) if abs(at(u) - at(t)) <= 1]
        if near: put(t, round(2 * sum(near) / len(near)) / 2)
