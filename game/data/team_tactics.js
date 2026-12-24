// Team tactics (Project doc design/ai_tactics.md, "Team tactics"; user, 2026-12-24): each side played by the AI draws one plan at the start of a
// battle, weighted by who is in it, so the same foes don't always fight the same way. A plan only adds weights to what the AI already scores
// (tiles, targets, danger, heals); it never forbids an action, and each class still plays its own kit.
// A plan has two phases. Waiting: the side holds together out of the foes' reach and takes only the blows worth it. Committed: it goes in, all at once.
// It commits when the wait runs out, when the lines meet, or when it is being worn down where it stands. No numbers here are shown to the player.
(function () {
  //  wait    rounds it is ready to hold (0: goes at once)       hold   cost of standing in one foe's reach while it waits
  //  nerve   how much danger counts (below 1: bolder)            pace   cost of each hex out in front of the others, once committed
  //  close   cost of each hex away from the side's middle        heal   how much heals and revives count
  const LIST = {
    loose:       { name: 'No Plan',              wait: 0, hold: 0, nerve: 1,    pace: 0,   close: 0,   heal: 1 },
    shield_wall: { name: 'Shield Wall',          wait: 2, hold: 5, nerve: 1.1,  pace: 2,   close: 0.6, heal: 1.1 },
    rush:        { name: 'Rush',                 wait: 0, hold: 0, nerve: 0.7,  pace: 2,   close: 0,   heal: 0.9 },
    high_ground: { name: 'Hold the High Ground', wait: 3, hold: 5, nerve: 1.1,  pace: 1,   close: 0,   heal: 1, height: 1.5 },
    pincer:      { name: 'Pincer',               wait: 2, hold: 5, nerve: 0.9,  pace: 1,   close: 0,   heal: 1 },
    headhunt:    { name: 'Headhunters',          wait: 1, hold: 4, nerve: 0.8,  pace: 1.5, close: 0,   heal: 1 },
    bait:        { name: 'Bait',                 wait: 3, hold: 6, nerve: 1,    pace: 1,   close: 0.3, heal: 1.1 },
    skirmish:    { name: 'Skirmish',             wait: 3, hold: 3, nerve: 1.4,  pace: 0.5, close: 0,   heal: 1 },
    attrition:   { name: 'Wear Them Down',       wait: 3, hold: 5, nerve: 1.3,  pace: 1,   close: 0.5, heal: 1.3 },
    pick_off:    { name: 'Pick Off the Strays',  wait: 2, hold: 4, nerve: 1,    pace: 1.5, close: 0.2, heal: 1 }
  };
  const SOFT = { healer: 1, support: 1, caster: 1, ranged: 1 }, HELP = { healer: 1, support: 1 }, SHOOT = { ranged: 1, caster: 1 };
  const T = { LIST, minSide: 3, force: null, worn: 0.15, rethink: 0.5 };
  const revives = (m, c) => (m.ab || []).some(a => c.AB[a] && c.AB[a].revive);
  const mean = L => ({ x: L.reduce((a, m) => a + m.x, 0) / L.length, y: L.reduce((a, m) => a + m.y, 0) / L.length });
  const far = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * 0.87);
  const reaches = (f, p, c) => c.dist(f, p) <= (f.mv || 3) + c.reachOf(f);
  // the best hill on this side's half: the highest ground nearer to its own middle than to the foes'
  T.hill = (mine, foes, c) => {
    if (!mine.length || !foes.length) return null;
    const a = mean(mine), b = mean(foes), h0 = mine.reduce((s, m) => s + c.ht(m.x, m.y), 0) / mine.length; let best = null;
    for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) {
      const p = { x, y }, da = far(p, a), db = far(p, b); if (c.rock(x, y) || da > db + 1 || da > 7) continue;
      const v = c.ht(x, y) - h0 - da * 0.2; if (c.ht(x, y) >= h0 + 1 && (!best || v > best.v)) best = { x, y, v };
    }
    return best;
  };
  // how well each plan suits this side: a weight for the draw (0: never)
  T.weights = (mine, foes, c) => {
    const n = r => mine.filter(m => c.roleOf(m) === r).length, tanks = n('tank'), melee = n('melee'), shoot = n('ranged') + n('caster'), help = n('healer') + n('support');
    const quick = mine.filter(m => (m.mv || 3) >= 4 && c.roleOf(m) !== 'healer').length, medic = mine.some(m => revives(m, c)), prey = foes.filter(f => HELP[c.roleOf(f)] || revives(f, c)).length;
    return {
      loose: 0.4,
      shield_wall: tanks ? 0.5 + 0.4 * tanks + 0.2 * help : 0,
      rush: 0.4 + 0.5 * melee + 0.2 * tanks,
      high_ground: shoot && T.hill(mine, foes, c) ? 0.4 + 0.5 * shoot : 0,
      pincer: quick && mine.length - Math.min(2, quick) >= 2 ? 0.5 + 0.2 * quick : 0,
      headhunt: prey ? 0.5 + 0.2 * prey + 0.2 * quick : 0,
      bait: tanks && mine.length >= 3 ? 0.6 : 0,
      skirmish: shoot >= 2 ? 0.4 * shoot : 0,
      attrition: help || medic ? 0.4 + 0.5 * help + (medic ? 0.3 : 0) : 0,
      pick_off: 0.6
    };
  };
  T.draw = (W, rand) => { const L = Object.entries(W).filter(([, w]) => w > 0); let r = rand() * L.reduce((s, [, w]) => s + w, 0); for (const [k, w] of L) { r -= w; if (r <= 0) return k; } return L.length ? L[L.length - 1][0] : 'loose'; };
  const start = (id, mine, foes, c) => {
    const S = { id, first: id, round: c.round, in: LIST[id].wait === 0 || !c.mayWait, hp: mine.reduce((s, m) => s + m.hp, 0), n: mine.length, spot: null, bait: null, wing: null, side: 1 };
    if (id === 'high_ground') S.spot = T.hill(mine, foes, c);
    if (id === 'bait') S.bait = mine.filter(m => c.roleOf(m) === 'tank').sort((a, b) => b.hp - a.hp)[0] || null;
    if (id === 'pincer') { S.wing = mine.filter(m => (m.mv || 3) >= 4 && c.roleOf(m) !== 'healer').sort((a, b) => (c.roleOf(b) === 'melee') - (c.roleOf(a) === 'melee') || b.mv - a.mv).slice(0, Math.min(2, mine.length - 2)); S.side = c.rand() < 0.5 ? 1 : -1; }
    return S;
  };
  // The plan as unit u follows it this step, or null (small sides, creatures with instincts, bosses, guests and summons fight as before).
  T.plan = (u, c) => {
    if (u.owner || u.guest || u.follows || u.boss || u.st.confused > 0 || u.st.charm > 0) return null;
    const real = m => !m.obj && !m.totem && !m.owner && !m.guest && !m.gate, mine = c.mates.filter(real), foes = c.foes.filter(f => !f.obj && !f.totem && !f.gate);
    let S = u.tactic;
    if (!S) {
      const kin = mine.find(m => m.tactic); if (kin) S = kin.tactic;
      else { if (mine.length < T.minSide || !foes.length || mine.some(m => m.boss) || mine.filter(m => c.creature(m)).length * 2 >= mine.length) return null; S = start((T.force && LIST[T.force] ? T.force : null) || T.draw(T.weights(mine, foes, c), c.rand), mine, foes, c); }
      for (const m of mine) m.tactic = S;
    }
    // half the side is down and the foes are better off: a new plan, once. With a healer it digs in, else it goes for broke
    if (!S.again && mine.length <= S.n * T.rethink && foes.length > mine.length) { const id = mine.some(m => HELP[c.roleOf(m)] || revives(m, c)) ? 'attrition' : 'rush'; S.again = true; S.id = id; S.in = true; S.bait = S.wing = S.spot = null; }
    const P = LIST[S.id], seen = foes.filter(f => !c.hidden(f));
    if (!S.in) {
      const meet = mine.filter(m => seen.some(f => reaches(m, f, c))).length, hurt = mine.reduce((s, m) => s + m.hp, 0) < S.hp * (1 - T.worn), bit = S.bait && (S.bait.hp <= 0 || S.bait.hp < S.bait.max * 0.85);
      if (c.round - S.round >= P.wait || hurt || bit || (!S.bait && meet * 2 >= mine.length && seen.some(f => mine.some(m => reaches(f, m, c))))) S.in = true;
    }
    const waiting = !S.in, role = c.roleOf(u), rest = mine.filter(m => m !== u), mid = rest.length ? mean(rest) : u, them = seen.length ? mean(seen) : null, wing = !!S.wing && S.wing.includes(u), lure = S.bait === u;
    const nd = p => Math.min(99, ...seen.map(f => c.dist(f, p))), front = Math.min(99, ...rest.map(nd)), avg = rest.length ? rest.reduce((s, m) => s + nd(m), 0) / rest.length : 99, wallAt = Math.min(99, ...rest.filter(m => c.roleOf(m) === 'tank').map(nd));
    const joined = front <= 2, helper = rest.filter(m => HELP[c.roleOf(m)] || revives(m, c)).sort((a, b) => c.dist(a, u) - c.dist(b, u))[0], weak = u.hp < u.max * 0.45;
    const heart = mean(mine);
    if (S.id === 'rush' && (!S.mark || S.mark.hp <= 0 || c.hidden(S.mark))) S.mark = seen.slice().sort((a, b) => (c.dist(a, heart) + a.hp / a.max * 3) - (c.dist(b, heart) + b.hp / b.max * 3))[0] || null;
    const across = p => { if (!them) return 0; const dx = them.x - mid.x, dy = them.y - mid.y, L = Math.hypot(dx, dy) || 1; return ((p.x - mid.x) * -dy + (p.y - mid.y) * dx) / L * S.side; };   // how far out on its wing a tile lies
    return {
      id: S.id, waiting, nerve: P.nerve * (S.id === 'attrition' && weak ? 1.5 : 1), heal: P.heal,
      // what a blow on this foe is worth beside the usual
      foe(t) {
        if (t.totem || t.obj) return 1; const r = c.roleOf(t);
        if (S.id === 'rush') return t === S.mark ? 1.35 : 0.95;
        if (S.id === 'headhunt') return revives(t, c) ? 1.6 : HELP[r] ? 1.5 : 1;
        if (S.id === 'pincer' && wing) return SOFT[r] ? 1.4 : 0.9;
        if (S.id === 'pick_off') { const near = foes.filter(f => f !== t && c.dist(f, t) <= 2).length; return near === 0 ? 1.4 : near >= 2 ? 0.9 : 1; }
        return 1;
      },
      // a tile's place in the plan, in HP
      tile(x, y) {
        const p = { x, y }; let v = 0;
        if (P.height && (waiting || nd(p) <= c.reachOf(u))) v += (waiting ? 1 : 0.4) * P.height * Math.min(3, c.ht(x, y) - c.ht(u.x, u.y));   // once it has gone in, a hill counts only where it can strike from it
        if (waiting) {
          const n = seen.filter(f => reaches(f, p, c)).length;
          if (lure) v += n === 0 ? -0.8 * Math.max(0, nd(p) - 4) : n > 2 ? -4 * (n - 2) : 2;   // the bait stands where one or two can come for it
          else v -= P.hold * Math.min(3, n);
          const at = S.spot || (S.bait && !lure && S.bait.hp > 0 ? S.bait : mid), room = S.bait && !lure ? 3 : 2;
          if (wing) v += 0.9 * Math.min(5, across(p)) - 0.2 * Math.max(0, nd(p) - 6); else if (!lure) v -= 0.8 * Math.max(0, far(p, at) - room);
        } else {
          if (P.pace && rest.length && !joined && !lure) v -= P.pace * Math.max(0, avg - nd(p) - 2);   // nobody goes in alone
          if (P.close && rest.length) v -= P.close * Math.max(0, far(p, mid) - 2.5);
          if (wing) v += 0.4 * Math.min(4, across(p));
        }
        if (S.id === 'shield_wall' && role !== 'tank' && wallAt < 99 && nd(p) < wallAt) v -= 1.5;
        if (S.id === 'skirmish' && SHOOT[role]) v -= 1.2 * seen.filter(f => !SHOOT[c.roleOf(f)] && c.dist(f, p) <= 2).length;
        if (S.id === 'attrition' && weak && helper) v -= 0.8 * Math.max(0, c.dist(helper, p) - 2);
        return v;
      }
    };
  };
  if (typeof window !== 'undefined') window.GAME_TACTICS = T; if (typeof module !== 'undefined') module.exports = T;
})();
