// Rumor finds, phase 1 (design/rumor_finds.md): the Named Beast and the Battlefield Dead. When each is talked of, where it is, the choices, the pay, lapsing, saves.
// Run: cd tests && node trumor_finds.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(), C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
const fresh = lv => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.inventory.gold = 9999; st.roster.forEach(u => u.level = lv);
  Object.keys(C.NODES).forEach(id => C.discover(st, id)); return st; };
const zero = () => 0, win = { won: true, kills: [], unitStats: {}, factionKills: {}, turns: 3 }, loss = Object.assign({}, win, { won: false });
ok('the data checks pass', C.validateFinds().length === 0 && C.validate().length === 0, C.validateFinds());
const inns = Object.keys(C.NODES).filter(id => C.hasTavern(id) && !C.NODES[id].hidden && C.NODES[id].region === 'human');
C.HUNT_ODDS = 0; C.MERCHANTS.odds = 0; const ODDS = { cart: C.FINDS.cart.odds, map: C.FINDS.map.odds }; C.FINDS.cart.odds = C.FINDS.map.odds = 0;
// ---- the beast ----
{ const low = fresh(3), hit = []; for (const at of inns) { low.world.location = at; if (C.huntRumour(low, zero)) hit.push(at); } ok('no beast below level 4', !hit.length, hit); }
let told = 0; const bad = [];
for (const lv of [4, 8, 14, 25]) for (const at of inns) for (const x of [0, .031, .07]) { const st = fresh(lv); st.world.location = at; const r = C.huntRumour(st, () => x); if (!r) continue; told++;
  const f = C.findList(st)[0], raw = st.world.finds.list[0]; st.world.location = f.at; const a = C.findAct(st, f.id, 'fight'), i = a.ok && C.encounterBuilds(a.enc);
  if (/[{}]/.test(r.lines[0].text) || !r.lines[0].text.includes(C.NODES[f.at].name) || C.NODES[f.at].region !== 'human' || !i || i.builds[0].name !== raw.name || !i.builds[0].dread || i.builds[0].level !== lv + 2 || i.builds.length !== C.fightParty(st, i.map) && i.builds.length !== 2) bad.push([lv, at, r.lines[0].text, i && i.builds.map(b => b.name + b.level)]); }
ok('told across the human taverns, always about a real place, with a fight led by the named Dread creature (' + told + ')', told > 60 && !bad.length, bad.slice(0, 3));
const beast = lv => { const st = fresh(lv); for (const at of inns) { st.world.location = at; if (C.huntRumour(st, zero)) return st; } };
{ const st = beast(8), f = C.findList(st)[0]; ok('one at a time', C.huntRumour(st, zero) === null);
  ok('only where it is', !C.findAct(st, f.id, 'fight').ok && C.findsAt(st, f.at).length === 1);
  st.world.location = f.at; let a = C.findAct(st, f.id, 'fight'); C.applyEncounterResult(st, a.enc, null, loss); ok('a lost fight leaves it there', C.findList(st).length === 1);
  a = C.findAct(st, f.id, 'fight'); const g0 = st.inventory.gold, out = C.applyEncounterResult(st, a.enc, null, win), id = (out.drops || [])[0];
  ok('a win ends it, pays, and gives an accessory', !C.findList(st).length && st.inventory.gold > g0 && id && D.gear[id].slot === 'Accessory' && st.inventory.items[id] >= 1, [id, st.inventory.gold - g0]);
  st.world.location = inns[0]; ok('then a quiet spell', C.huntRumour(st, zero) === null); }
{ const st = beast(8), f = st.world.finds.list[0]; f.until = st.world.day; st.world.location = f.at; const a = C.findAct(st, f.id, 'fight'); const out = C.applyEncounterResult(st, a.enc, null, win); ok('a win on its last day still counts', (out.drops || []).length > 0 && !C.findList(st).length); }
{ const st = beast(8); C.attackTick = () => {}; S.advanceDay(st, 30); ok('it moves on in the end', !C.findList(st).length); }
// ---- the dead ----
const near = inns.find(id => Object.keys(C.NODES[id].links).some(y => inns.includes(y))), field = Object.keys(C.NODES[near].links).find(y => inns.includes(y));
const dead = (age, lv) => { const st = fresh(lv || 8); C.FINDS.beast.odds = 0; C.onBattlefield(st, field, 'crown', 'syndicate'); st.world.day += age; st.world.location = near; return st; };
{ const st = fresh(8); C.FINDS.beast.odds = 0; st.world.location = near; ok('no fighting, no talk of the dead', C.huntRumour(st, zero) === null);
  ok('not at once, and not long after', C.huntRumour(dead(1), zero) === null && C.huntRumour(dead(61), zero) === null); }
{ const st = dead(10), r = C.huntRumour(st, zero), f = C.findList(st)[0]; ok('told after a battle nearby, once', r && r.lines[0].text.includes(C.NODES[field].name) && f.at === field && C.huntRumour(st, zero) === null, r);
  st.world.location = field; const a = C.findAct(st, f.id, 'rest'), i = C.encounterBuilds(a.enc), s0 = S.getStanding(st, 'crown'), y0 = S.getStanding(st, 'syndicate'); ok('the dead rise at your level', i.builds.every(b => b.level === 8 && D.classes[b.primary].family === 'undead'), i.builds.map(b => b.primary));
  C.applyEncounterResult(st, a.enc, null, win); ok('laid to rest: both sides think better of you', S.getStanding(st, 'crown') > s0 && S.getStanding(st, 'syndicate') > y0 && !C.findList(st).length, [s0, S.getStanding(st, 'crown')]); }
{ const st = dead(10); C.huntRumour(st, zero); st.world.location = field; const f = C.findList(st)[0], g0 = st.inventory.gold, s0 = S.getStanding(st, 'crown'), r = C.findAct(st, f.id, 'strip');
  ok('stripped: gold, and both sides think worse', r.ok && st.inventory.gold === g0 + r.gold && r.gold > 0 && S.getStanding(st, 'crown') < s0 && !C.findList(st).length && !C.findAct(st, f.id, 'strip').ok, r); }
{ const st = fresh(8), a = { by: 'crown', on: 'syndicate', from: near, target: field, day: 30, lands: 30 }; C.relReport && C.relReport(st); st.world.atk = st.world.atk || { list: [], last: {}, fails: {}, seq: 0 }; C.attackSettle(st, a, 'hold');
  ok('a settled attack leaves a battlefield', ((st.world.finds || {}).fields || []).some(x => x.at === field), st.world.finds); }
// ---- the cart and the map ----
const only = (kind, lv, x) => { ['beast', 'cart', 'map'].forEach(k => { C.FINDS[k].odds = k === kind ? 1 : 0; }); const out = []; for (const at of inns) { const st = fresh(lv); st.world.location = at; const r = C.huntRumour(st, () => x); if (r) out.push({ st, r, f: st.world.finds.list[0], from: at }); } return out; };
{ const honest = only('cart', 8, .5), bait = only('cart', 8, .1); ok('carts turn up near most taverns, honest or bait', honest.length > 20 && honest.every(o => !o.f.bait) && bait.every(o => o.f.bait) && honest.every(o => !/[{}]/.test(o.r.lines[0].text) && D.maps[o.f.map]), honest.length);
  const act = (o, a, res) => { const st = JSON.parse(JSON.stringify(o.st)), f = o.f; st.world.location = f.at; const card = C.findsAt(st, f.at)[0], g0 = st.inventory.gold, s0 = S.getStanding(st, f.by), r = C.findAct(st, f.id, a), i = r.enc && C.encounterBuilds(r.enc), out = r.enc ? C.applyEncounterResult(st, r.enc, null, res) : r; return { card, r, i, out, gold: st.inventory.gold - g0, stand: S.getStanding(st, f.by) - s0, left: C.findList(st).length }; };
  const h = honest[0], t = bait[0], a = act(h, 'rob', win), b = act(t, 'rob', win), c = act(h, 'guard', win), d = act(h, 'warn'), e = act(h, 'rob', loss);
  ok('robbing pays the strongbox and costs standing; bait holds stones and strikes first', a.gold > 0 && a.stand < 0 && b.gold === 0 && /stones/.test(b.out.findText) && a.i.firstStrike === null && b.i.firstStrike === 'E' && b.i.builds.length >= a.i.builds.length, [a.gold, a.stand, b.gold, b.out.findText]);
  ok('the briefing shows the same pay for both', !a.i.reward.gold && !b.i.reward.gold); { const card = (id, bait) => { const st = JSON.parse(JSON.stringify(h.st)), f = st.world.finds.list[0]; f.id = 'f' + id; f.bait = bait; return C.findsAt(st, f.at)[0]; }, n = [1, 2, 3, 4], A = n.map(i => card(i, 0)), B = n.map(i => card(i, 1));
    ok('four scenes, each with one small sign of bait, never at the end, and the same choices', new Set(A.concat(B).map(c => c.text)).size === 8 && A.every((c, i) => c.text.slice(-40) === B[i].text.slice(-40) && c.text.slice(0, 40) === B[i].text.slice(0, 40) && !/[{}]/.test(c.text + B[i].text) && JSON.stringify(c.acts) === JSON.stringify(B[i].acts))); }
  ok('guarding and warning are thanked, guarding pays more', c.stand > 0 && d.stand > 0 && c.gold > d.gold && d.gold > 0, [c.gold, c.stand, d.gold, d.stand]); ok('a cart gives one chance', [a, b, c, d, e].every(x => x.left === 0) && e.stand < 0); }
{ let n = 0; const bad = []; for (const x of [.2, .8]) for (const o of only('map', 8, x)) { n++; const st = o.st, f = o.f; C.FINDS.beast.odds = C.FINDS.cart.odds = 0; C.FINDS.map.odds = 1;
    const quiet = r => { const l = C.findList(st), t = JSON.stringify([r, l]); return !r.found.length && f.at === null && l.length === 1 && l[0].at === null && l[0].time === '' && !Object.keys(C.NODES).some(k => C.hasTavern(k) && t.includes(C.NODES[k].name)); };
    if (!quiet(o.r)) bad.push(['first', o.r]); st.world.day += 500; C.relTick(st); const b = C.huntRumour(st, () => x); if (!b || f.step !== 1 || !quiet(b)) bad.push(['second', b]);
    const c = C.huntRumour(st, () => x); if (!c || f.step !== 2 || !C.NODES[f.at] || !c.narr.includes(C.NODES[f.at].name) || C.findList(st).length !== 1 || C.huntRumour(st, () => x)) { bad.push(['third', o.from, c]); continue; }
    st.world.location = f.at; const g0 = st.inventory.gold, card = C.findsAt(st, f.at)[0]; let got;
    if (x < .5) { const r = C.findAct(st, f.id, 'dig'), i = r.ok && C.encounterBuilds(r.enc); if (!i || i.builds.length < 2 || C.findAct(st, f.id, 'open').ok) bad.push('rivals'); got = (C.applyEncounterResult(st, r.enc, null, win).drops || [])[0]; } else { const r = C.findAct(st, f.id, 'open'); got = r.item; }
    if (!got || !D.gear[got] || !st.inventory.items[got] || st.inventory.gold <= g0 || C.findList(st).length || !card) bad.push(['prize', got]); }
  ok('three torn maps, kept for good and saying nothing of where another is; the third marks the cache, dug freely or fought for (' + n + ')', n > 40 && bad.filter(b => b[0] !== 'third' || b[2]).length === 0 && bad.length < n / 4, bad.slice(0, 4));
  C.FINDS.map.odds = 1; const o = only('map', 8, .2).find(o => { C.FINDS.map.odds = 1; C.huntRumour(o.st, () => .2); return C.huntRumour(o.st, () => .2); }); o.st.world.location = o.f.at; const g0 = o.st.inventory.gold, r = C.findAct(o.st, o.f.id, 'share'); ok('or shared, for less', r.ok && o.st.inventory.gold > g0 && !r.item && !C.findList(o.st).length);
  const old = JSON.parse(JSON.stringify(only('map', 8, .2)[0].st)); Object.assign(old.world.finds.list[0], { at: 'thornfield', until: 5, stops: ['thornfield', 'crown_keep', 'gallows_hill'], map: 'gallows_hill', set: 'bandits', step: 1 });
  const q = S.repair(old).state.world.finds.list; ok('an older save keeps its two pieces and loses the pointer', q.length === 1 && q[0].step === 1 && q[0].at === null && !q[0].stops); C.FINDS.map.odds = 0; }
// ---- saves ----
{ const st = dead(10); C.huntRumour(st, zero); st.world.finds.list.push({ id: 'zz', kind: 'beast', at: 'nowhere' }); const r = S.repair(JSON.parse(JSON.stringify(st))).state; ok('a save keeps a good find and drops a bad one', r.world.finds.list.length === 1);
  const old = fresh(5); delete old.world.finds; ok('an old save loads', !!S.repair(JSON.parse(JSON.stringify(old))).state && C.findList(old).length === 0); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
