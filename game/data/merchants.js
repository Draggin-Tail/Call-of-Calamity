/* Traveling merchants and the uniques only they sell (design/shops_and_merchants.md, phase 2).
   - A merchant sells a few pieces of one shop style (C.LOOT.styles), one tier above what the shops have for the party, at a markup. One of each.
   - The caravan: a tavern tells of it before it comes, so the party can save up. It is marked on the map and kept in the Journal, stays a few days, then goes.
     A new one is talked of M.next days after the last. The road: the chance meeting (the wander kind "trader") uses the same goods, fewer of them.
   - Rarely one of them has a unique (M.uniques). They are made here at every tier, so one always matches the merchant's tier, and each is sold once per save.
   State: st.world.merch = { seq, next: day, last: style, sold: { unique: 1 }, cur: { id, at, style, told, from, until, uq, tier?, stock? } }, made on first use.
   The goods are chosen when the party first looks at them, from the caravan's id and the game's salt, so a reload does not change them.
   Needs loot.js (the lines), rumor_finds.js (C.huntRumour, C.findList) and relations.js (the daily tick). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA, LO = window.GAME_LOADOUT;
    if (!C || !S || !D || !LO || !C.LOOT || !C.FINDS || !C.shopStyle || !C.relTick || !C.relNews || !D.uniques || C.MERCHANTS) return false;
    const G = D.gear, T = D.gearTiers, STY = C.LOOT.styles;
    const M = C.MERCHANTS = {
      odds: 0.85, first: 6, next: [10, 14],          // the chance a cup brings word of the next one once it is due; the first day; days from one telling to the next
      reach: 6, lead: [2, 4], stay: 4,               // days' walk from the tavern; days to spare on top of the walk before it comes; days it stays
      up: 1, markup: 1.25, goods: { caravan: 5, road: 3 },
      unique: { caravan: 0.2, road: 0.1, price: 2.5 }   // the chance of a unique, and its price against a plain piece of its kind and tier
    };
    const who = M.who = {
      smith: { name: 'Barnaby Pomfret', goods: 'arms, shields and plate', desc: 'a broad man with old burns up both arms',
        greet: 'Mind the axle, it\'s hot. Everything on this side\'ll stop a sword, and everything on that side is one. I\'ve one price for lords and one for everybody else, and it\'s the same price.',
        say: 'Pomfret\'s wagons are coming to {p}, {d}. It\'s good steel, that is, better than our smith\'ll ever see. He don\'t haggle, mind. Me brother tried, and he come home with a spoon.' },
      outfitter: { name: 'Tansy Threadgill', goods: 'bows, blades and leather', desc: 'a small woman with a row of needles in her collar',
        greet: 'Feel that stitching. Go on. I sell to folk who mean to come home again. They pay a bit over for it, and not one\'s ever come back to complain.',
        say: 'Me cousin passed Tansy Threadgill on the road. She\'ll be at {p}, {d}, with bows and leather and that. Finer than I could pay for, and I\'ve sold a cow.' },
      arcanum: { name: 'Ismay Lodovic', goods: 'wands, staves and robes', desc: 'a tall woman with no eyebrows and ink to the elbow',
        greet: 'Don\'t touch the ones packed in straw, not if you\'re fond of your eyebrows. The rest is safe enough. It\'s all priced fair, so there\'s no use looking wounded at me.',
        say: 'That Lodovic woman\'s bringing her wagon to {p}, {d}. It\'s wands, all packed in straw like eggs. I\'d not stand near it meself. Them as wants such things had best bring a full purse.' }
    };
    const EXTRA = ' And there\'s one piece that don\'t go out on the table, so they say. You\'ve to ask for it.';
    M.uniques = {
      hillbreaker: { style: 'smith', base: 'battle_axe', name: 'Hillbreaker', lore: 'Made for a man who held a hill alone. The hill is smaller now.',
        effect: 'A hit from higher ground staggers the target (pushes it back in the turn order), once a turn.',
        triggers: [{ on: 'onHit', if: { heightAdvantage: true }, limit: 'oncePerTurn', effects: [{ type: 'stagger', target: 'victim', amount: 15 }] }] },
      siege_cooks_lid: { style: 'smith', base: 'round_shield', name: 'Siege-Cook\'s Lid', lore: 'It covered a stew for ninety days, and then it covered the cook.',
        effect: 'While two or more enemies are adjacent, you take 20% less damage.',
        triggers: [{ on: 'onDamaged', if: { targetCountWithin: { count: 2, radius: 1 } }, effects: [{ type: 'modifyDamage', mult: 0.8 }] }] },
      waykeepers_bow: { style: 'outfitter', base: 'longbow', name: 'Waykeeper\'s Bow', lore: 'One archer kept a pass with it for a whole winter, and never left her stool.',
        effect: 'If you have not moved this turn, your first hit slows the target for a turn.',
        triggers: [{ on: 'onHit', if: { selfHasMoved: false }, limit: 'oncePerTurn', effects: [{ type: 'applyStatus', target: 'victim', status: 'slow', turns: 1 }] }] },
      smugglers_coat: { style: 'outfitter', base: 'chain_hauberk', name: 'Smuggler\'s Coat', lore: 'Eleven pockets, and none of them where a customs man would look.',
        effect: 'The first time you drop to half health each battle, you Vanish for a turn.',
        triggers: [{ on: 'onBloodied', limit: 'oncePerBattle', effects: [{ type: 'applyStatus', target: 'self', status: 'vanish', turns: 1 }] }] },
      saltglass_wand: { style: 'arcanum', base: 'wand_cold', name: 'Saltglass Wand', lore: 'Sea-glass from a shore nobody has found twice. It hums when it is used well.',
        effect: 'Using two different skills in a turn gives back 10% of your mana, once a turn.',
        triggers: [{ on: 'onAbilityUsed', if: { distinctAbilitiesThisTurn: 2 }, limit: 'oncePerTurn', effects: [{ type: 'gainManaPct', target: 'self', pct: 10 }] }] },
      fortune_tellers_veil: { style: 'arcanum', base: 'silk_hood', name: 'Fortune-Teller\'s Veil', lore: 'She saw the bad news coming, and looked the other way.',
        effect: 'The first bad status put on you each battle is cleared.',
        triggers: [{ on: 'onStatusApplied', if: { statusIsNegative: true }, limit: 'oncePerBattle', effects: [{ type: 'cleanse', target: 'self', count: 1 }] }] }
    };
    // one of each at every tier a merchant can sell: hillbreaker_m2 to hillbreaker_m10. Like the other uniques they have no tier, base or price.
    Object.entries(M.uniques).forEach(([id, u]) => { for (let t = 2; t <= T.max; t++) {
      const it = JSON.parse(JSON.stringify(T.pureAt(u.base, t))); delete it.base; delete it.tier; delete it.price;
      Object.assign(it, { name: u.name, unique: 1, equiv: t, lore: u.lore, effect: u.effect, triggers: u.triggers, icon: u.base, merchant: id });
      it.desc = u.lore + ' ' + u.effect + (LO.statLine ? ' ' + LO.statLine(it) : ''); G[id + '_m' + t] = it; } });
    if (LO.registerAttacks) LO.registerAttacks();

    const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const rng = seed => { let x = hsh(seed) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
    const day = st => Math.max(1, st.world.day | 0), nm = id => (C.NODES[id] || {}).name || id, five = n => Math.round(n / 5) * 5;
    const at = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))], between = ([a, b], r) => a + Math.min(b - a, Math.floor(r() * (b - a + 1)));
    const store = st => st.world.merch || (st.world.merch = { seq: 0, next: M.first, last: null, sold: {}, cur: null });
    const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    const days = n => (NUM[n] || String(n)) + ' day' + (n === 1 ? '' : 's'), within = n => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + days(n);
    const party = st => (st.party || []).map(id => st.roster.find(u => u.id === id)).filter(Boolean);
    const tierNow = st => Math.min(T.max, T.tierForLevel(Math.max(1, ...party(st).map(u => u.level || 1))) + M.up);   // from the same level the shops go by

    // ---- the goods ----
    function goods(st, style, n, r, tier) {
      const x = STY[style], pool = [x.items, x.wands, x.staves].filter(Boolean).join(' ').split(' ').filter(i => T.tierItem(i, tier) !== T.tierItem(i, tier - 1));   // only what is really better than a shop's (accessories have few grades)
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const wears = i => party(st).some(u => LO.canEquip(u.primary, i, u.passives)), out = [], take = f => { const i = pool.find(k => !out.includes(k) && f(k)); if (i) out.push(i); };
      take(i => G[i].slot === 'MainHand' && wears(i)); take(i => ['OffHand', 'Head', 'Body'].includes(G[i].slot) && wears(i));   // two pieces somebody in the party can use, where the line has them
      while (out.length < n) { const k = out.length; take(i => G[i].slot !== 'Accessory' || !out.some(o => G[o].slot === 'Accessory')); if (out.length === k) break; }
      return out.map(i => T.tierItem(i, tier));
    }
    const pickUnique = (st, style, chance, r) => { const left = Object.keys(M.uniques).filter(u => M.uniques[u].style === style && !store(st).sold[u]), hit = r() < chance; return hit && left.length ? at(left, r) : null; };
    const priceOf = (m, id) => { const it = G[id]; if (it.merchant) return five(G[T.tierItem(M.uniques[it.merchant].base, it.equiv)].price * M.unique.price); return m.style ? five(it.price * M.markup) : S.priceOf(id, m.mult); };

    // the chance meeting on the road (campaign.js, makeWander)
    C.makeTrader = function (st) {
      const s = store(st), r = rng('road|' + C.tavernLuck(st) + day(st) + '|' + st.world.location), style = at(Object.keys(STY).filter(k => !s.cur || s.cur.style !== k), r), tier = tierNow(st);
      const m = { style, tier, stock: goods(st, style, M.goods.road, r, tier) }, u = pickUnique(st, style, M.unique.road, r); if (u) m.stock.push(u + '_m' + tier); return m;
    };
    // the caravan at this place, if it has come
    const here = (st, id) => { const c = st.world.merch && st.world.merch.cur; return c && c.at === id && c.from <= day(st) && c.until >= day(st) ? c : null; };
    function stocked(st, c) { if (!c.stock) { const r = rng('caravan|' + C.tavernLuck(st) + c.id); c.tier = tierNow(st); c.stock = goods(st, c.style, M.goods.caravan, r, c.tier); if (c.uq && !store(st).sold[c.uq]) c.stock.push(c.uq + '_m' + c.tier); } return c; }
    const dealing = st => { const w = st.world.wander; if (w && w.kind === 'trader') return w.trader; const c = here(st, st.world.location); return c ? stocked(st, c) : null; };
    // what the screen shows: { road, name, desc, greet, items: [{ id, price, unique }], leaves } for whoever is trading where the party stands
    C.merchantView = function (st) {
      const m = dealing(st); if (!m) return null; const p = who[m.style], road = !m.at;
      return { road, style: m.style || null, name: p ? p.name : 'Wandering trader', desc: p ? p.desc : null, greet: p ? p.greet : null, left: road ? null : m.until - day(st), leaves: road ? 'This wagon will not be here tomorrow.' : leaves(st, m),
        items: m.stock.filter(i => G[i]).map(i => ({ id: i, price: priceOf(m, i), unique: !!G[i].merchant })) };
    };
    C.merchantBuy = function (st, id) {
      const m = dealing(st); if (!m) return { ok: false, reason: 'No merchant here' }; const k = m.stock.indexOf(id); if (k < 0 || !G[id]) return { ok: false, reason: 'Not sold here' };
      const cost = priceOf(m, id); if (st.inventory.gold < cost) return { ok: false, reason: 'Needs ' + cost + ' gold (has ' + st.inventory.gold + ')' };
      st.inventory.gold -= cost; st.inventory.items[id] = (st.inventory.items[id] || 0) + 1; m.stock.splice(k, 1); st.world.flags.g_buy = 1;
      if (G[id].merchant) store(st).sold[G[id].merchant] = 1; return { ok: true, cost };
    };
    C.traderBuy = C.merchantBuy;

    // ---- word of a caravan ----
    function walk(st, from) { // days on foot over roads the party knows; the last step may be to a place not yet found
      const d = { [from]: 0 }, open = new Set([from]);
      while (open.size) { let u = null; open.forEach(x => { if (u === null || d[x] < d[u]) u = x; }); open.delete(u); if (u !== from && !C.isDiscovered(st, u)) continue;
        for (const v in C.NODES[u].links) { const w = d[u] + C.NODES[u].links[v]; if (C.NODES[v] && !C.NODES[v].hidden && w <= M.reach && (d[v] === undefined || w < d[v])) { d[v] = w; open.add(v); } } }
      return d;
    }
    const welcome = (st, id) => { const n = C.NODES[id], f = C.factionOwner(st, id); return ['village', 'hamlet', 'town', 'market', 'capital'].includes(n.type) && C.ownerOf(st, id) !== 'outlaws' && !(f && S.standingTier(st, f).id === 'hostile'); };
    function word(st, from, r) {
      const s = store(st); if (s.cur || day(st) < s.next || r() >= M.odds) return null;
      const d = walk(st, from), near = Object.keys(d).filter(id => d[id] > 0 && C.NODES[id].region === C.NODES[from].region && welcome(st, id)); if (!near.length) return null;
      const g = rng('word|' + C.tavernLuck(st) + (s.seq + 1)), to = at(near, g), style = at(Object.keys(STY).filter(k => k !== s.last), g), come = day(st) + d[to] + between(M.lead, g);
      s.cur = { id: 'c' + (++s.seq), at: to, style, told: day(st), from: come, until: come + M.stay - 1, uq: pickUnique(st, style, M.unique.caravan, g) };
      s.last = style; s.next = day(st) + between(M.next, g); C.discover(st, to); return s.cur;
    }
    { const hr0 = C.huntRumour; C.huntRumour = function (st, roll) {
        const h = hr0.apply(this, arguments); if (h) return h; const from = st.world.location, r = roll || Math.random, c = word(st, from, r); if (!c) return null;
        const t = who[c.style].say.replace('{p}', nm(c.at)).replace('{d}', within(c.from - day(st))) + (c.uq ? EXTRA : '');
        return { kind: 'rumour', title: 'A rumour', lines: [{ who: at((C.TV_PEOPLE[C.areaOf(from)] || []).concat(C.TV_PEOPLE.any), r), text: t }], found: [nm(c.at)], narr: 'You mark ' + nm(c.at) + ' on your map, and make a note of it in your journal.' };
      }; }

    // ---- the map, the Journal and the place's card ----
    const last = n => n.split(' ').pop(), poss = n => last(n) + '\'s';
    // the caravan told of at this place, come or not: { title, text, open } or null
    C.caravanAt = function (st, id) {
      const c = st.world.merch && st.world.merch.cur; if (!c || c.at !== id || c.until < day(st)) return null; const w = who[c.style], open = !!here(st, id);
      return { title: w.name, open, text: open ? w.name + ' is trading here: ' + w.goods + ', better than any shop\'s. ' + leaves(st, c) : w.name + ' is due here ' + within(c.from - day(st)) + ', and stays ' + days(M.stay) + '.' };
    };
    const leaves = (st, c) => c.until === day(st) ? 'The wagons leave tonight.' : 'The wagons leave ' + within(c.until - day(st) + 1) + '.';
    { const fl0 = C.findList; C.findList = function (st) {
        const out = fl0.apply(this, arguments), c = st.world.merch && st.world.merch.cur; if (!c || c.until < day(st)) return out; const w = who[c.style], come = c.from <= day(st);
        return out.concat({ id: c.id, kind: 'caravan', at: c.at, title: poss(w.name) + ' wagons', soon: come, time: come ? leaves(st, c) : 'Due ' + within(c.from - day(st)) + ', for ' + days(M.stay) + '.',
          text: w.name + ' sells ' + w.goods + ', a cut above what the shops have, and asks more for them.' + (c.uq && !store(st).sold[c.uq] ? ' They say one piece is kept off the table.' : '') });
      }; }
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments), s = st.world.merch, c = s && s.cur; if (!c) return r;
        if (c.until < day(st)) { s.cur = null; C.relNews(st, who[c.style].name + '\'s wagons have left ' + nm(c.at) + '.', 'news'); }
        else if (c.from <= day(st) && !c.came) { c.came = 1; C.relNews(st, who[c.style].name + '\'s wagons have come to ' + nm(c.at) + '.', 'news'); }
        return r; }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), w = r && r.state && r.state.world, s = w && w.merch; if (!s) return r;
        s.seq = s.seq | 0; s.next = s.next | 0; s.sold = s.sold && typeof s.sold === 'object' ? s.sold : {}; const c = s.cur;
        if (c && !(C.NODES[c.at] && who[c.style] && c.from && c.until)) s.cur = null; else if (c) { if (c.stock) c.stock = Array.isArray(c.stock) ? c.stock.filter(i => G[i]) : null; if (c.uq && !M.uniques[c.uq]) c.uq = null; }
        return r; }; }
    C.validateMerchants = function () {
      const p = []; Object.keys(STY).forEach(k => { const w = who[k]; if (!w) p.push('no merchant for ' + k); else if (!/\{p\}/.test(w.say) || !/\{d\}/.test(w.say)) p.push(k + ': the rumor needs the place and the day'); });
      Object.entries(M.uniques).forEach(([id, u]) => { if (C.shopStyle(u.base) !== u.style) p.push(id + ': its base is not in the ' + u.style + '\'s line'); }); return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
