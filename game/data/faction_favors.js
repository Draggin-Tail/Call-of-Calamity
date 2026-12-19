/* Faction life, Phase B part 2b: spending favors owed (design/faction_life.md, "Calling in favors"). Needs faction_asks.js (C.asksApi, C.favorsOwed),
   gear_tiers.js (GAME_DATA.gearTiers) and campaign.js (C.LORE, C.learn).
   At your sworn faction's hall, the stores will take a favor owed and give you one of four things:
   - A gear order (1 favor): the quartermaster shows three pieces from the faction's usual stock, a tier above your band.
   - A faction piece (3 favors): one of three new pieces only that faction hands out, a tier above your band; plain stat bonuses over the same piece.
   - Training (1 favor): 150 JP in the class pool of one unit's primary class.
   - A secret (1 favor): the next unlearned secret rumour or evidence the faction holds back.
   Not for the Hearthwatch (it has no favors). The realm has its own three pieces.
   State: st.world.asks.gear { day, f, ids } (today's three), st.world.asks.spent { f: n }. Items are added to st.inventory.items. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA, LO = window.GAME_LOADOUT;
    if (!C || !S || !D || !D.gear || !D.gearTiers || !D.uniques || !C.asksApi || !C.favorsOwed || !C.asksAt || !C.LIFE || !C.learn || !C.LORE) return false;
    if (C.FAVORS) return true;
    const A = C.asksApi, G = D.gear, GT = D.gearTiers, clone = o => JSON.parse(JSON.stringify(o));
    const GRADE = [0, 'Plain', 'Fitted', 'Tempered', 'Seasoned', 'Fine', 'Proven', 'Veteran', 'Storied', 'Honoured', 'Crowning'];
    const K = { gear: 1, piece: 3, train: 1, secret: 1, jp: 150 };
    const POOL = {
      crown: ['iron_sword', 'iron_mace', 'halberd', 'spear', 'round_shield', 'tower_shield', 'plate_armor', 'plate_helm'],
      syndicate: ['steel_dagger', 'hand_crossbow', 'crossbow', 'hexblade', 'buckler', 'chain_hauberk', 'chain_coif', 'katana'],
      synod: ['wand_holy', 'staff_holy', 'staff_arcane', 'wand_arcane', 'holy_relic', 'spellbook', 'mystic_robe', 'silk_hood'],
      broken_banner: ['hand_axe', 'battle_axe', 'longbow', 'javelin', 'buckler', 'chain_hauberk', 'chain_coif', 'spear'],
      realm: ['iron_sword', 'longbow', 'halberd', 'round_shield', 'plate_armor', 'chain_coif', 'staff_holy', 'chain_hauberk'] };
    // faction pieces: base item, the stat the piece pushes, a line in the faction's manner. Bonuses scale with the grade (see add()).
    const PIECES = {
      crown: [{ k: 'bulwark', base: 'round_shield', name: `Marshal's Bulwark`, kind: 'def', lore: `Carried by road-wardens, who stand in a gate until they are told to move.`, effect: `More guard and Resist than an ordinary shield of its grade.` },
        { k: 'cuirass', base: 'plate_armor', name: `Roadwarden's Cuirass`, kind: 'def', lore: `Worn on the long watches, where the Crown's patience is mostly tested by weather.`, effect: `More armor, Resist and health than ordinary plate of its grade.` },
        { k: 'seal', base: 'warding_amulet', name: `Herald's Seal`, kind: 'acc', lore: `A herald's mark, worn where a proclamation would be pinned.`, effect: `A few more hit points than an ordinary charm of its grade.` }],
      syndicate: [{ k: 'stiletto', base: 'steel_dagger', name: `Factor's Stiletto`, kind: 'pa', lore: `A thin blade that factors carry for reasons they prefer not to explain.`, effect: `Hits harder than an ordinary dagger of its grade.` },
        { k: 'coat', base: 'chain_hauberk', name: `Ledgerman's Coat`, kind: 'def', lore: `Cut to hide a ledger and, on a bad day, to turn a knife.`, effect: `More armor, Resist and health than an ordinary coat of its grade.` },
        { k: 'signet', base: 'vigor_ring', name: `Countinghouse Signet`, kind: 'acc', lore: `The sort of ring that opens a door because someone remembers whose it was.`, effect: `A few more hit points than an ordinary ring of its grade.` }],
      synod: [{ k: 'staff', base: 'staff_holy', name: `Chantry Warden's Staff`, kind: 'ma', lore: `Carried by wardens who guard a ward more often than they strike with it.`, effect: `Hits harder with magic than an ordinary staff of its grade.` },
        { k: 'mantle', base: 'mystic_robe', name: `Penitent's Mantle`, kind: 'def', lore: `Plain, warm and sewn by someone who has given the matter a good deal of thought.`, effect: `More armor, Resist and health than an ordinary robe of its grade.` },
        { k: 'locket', base: 'healer_locket', name: `Warden's Sealed Locket`, kind: 'acc', lore: `A locket that has been blessed by someone who would rather not say what it holds.`, effect: `A few more hit points than an ordinary locket of its grade.` }],
      broken_banner: [{ k: 'hatchet', base: 'hand_axe', name: `Rider's Hatchet`, kind: 'pa', lore: `A short axe that has chopped more firewood than enemies, and has been proud of both.`, effect: `Hits harder than an ordinary hand axe of its grade.` },
        { k: 'jerkin', base: 'chain_hauberk', name: `Bannerman's Jerkin`, kind: 'def', lore: `Stitched in camp, mended on the road, never once matched to a regulation.`, effect: `More armor, Resist and health than an ordinary jerkin of its grade.` },
        { k: 'stride', base: 'traveler_boots', name: `Outlaw's Milestride`, kind: 'acc', lore: `Boots that have walked out of a great many places in good time.`, effect: `A few more hit points than an ordinary pair of its grade.` }],
      realm: [{ k: 'halberd', base: 'halberd', name: `Crownwarden's Halberd`, kind: 'pa', lore: `A guardsman's weapon, carried in a court where it is very rarely needed.`, effect: `Hits harder than an ordinary halberd of its grade.` },
        { k: 'plate', base: 'plate_armor', name: `Steward's Plate`, kind: 'def', lore: `Armour for a person who must stand very still while a great many things are decided.`, effect: `More armor, Resist and health than ordinary plate of its grade.` },
        { k: 'sealr', base: 'warding_amulet', name: `Seal of the Realm`, kind: 'acc', lore: `A small mark that says a larger thing is behind its bearer.`, effect: `A few more hit points than an ordinary charm of its grade.` }] };
    const GRADES = [4, 7, 10], isAcc = b => !!(G[b] && G[b].slot === 'Accessory');
    const stats = it => (LO && LO.statLine) ? LO.statLine(it) : '';
    const pid = (f, k, t) => 'fp_' + f + '_' + k + '_t' + t;
    function add(it, kind, T) {
      if (kind === 'def') { it.armor = (it.armor || 0) + Math.round(2 + T * 0.5); it.res = (it.res || 0) + Math.round(1 + T * 0.4); it.statMods = Object.assign({}, it.statMods, { hp: ((it.statMods || {}).hp || 0) + 4 + T }); }
      else if (kind === 'pa') it.paBonus = (it.paBonus || 0) + Math.round(1 + T * 0.5);
      else if (kind === 'ma') it.maBonus = (it.maBonus || 0) + Math.round(1 + T * 0.5);
      else if (kind === 'acc') it.statMods = Object.assign({}, it.statMods, { hp: ((it.statMods || {}).hp || 0) + 4 + T });
    }
    Object.keys(PIECES).forEach(f => PIECES[f].forEach(p => {
      for (let T = 2; T <= 10; T++) { if (p.kind === 'acc' && !GRADES.includes(T)) continue;
        const src = p.kind === 'acc' ? G[GT.tierItem(p.base, T)] : GT.pureAt(p.base, T); if (!src) continue; const it = clone(src); delete it.base; delete it.tier; delete it.price; delete it.minTier;
        add(it, p.kind, T); it.name = GRADE[T] + ' ' + p.name; it.unique = 1; it.equiv = T; it.lore = p.lore; it.effect = p.effect; it.desc = p.lore + ' ' + p.effect + ' ' + stats(it); G[pid(f, p.k, T)] = it; }
    }));
    if (LO && LO.registerAttacks) LO.registerAttacks();   // the pieces' weapons need their Attack (atk_fp_...), as uniques and tiers do
    const tierUp = st => Math.max(2, Math.min(10, GT.tierForLevel(S.leaderLevel ? S.leaderLevel(st) : 1) + 1));
    const gradeFor = (p, T) => p.kind === 'acc' ? (GRADES.filter(g => g <= T).pop() || 4) : T;
    const line = id => { const it = G[id]; return it ? it.name + (stats(it) ? ' (' + stats(it) + ')' : '') : id; };

    const ctx = st => { const a = A.sync(st), f = a.f; if (!f || !POOL[f]) return null; const hall = A.hallOf(st, f); if (!hall || st.world.location !== hall) return null; return { a, f, hall, owed: C.favorsOwed(st, f) }; };
    const secretsOf = (st, f) => { const got = (st.world.dossier && st.world.dossier.got) || {}; return Object.values(C.LORE).filter(l => l.kind === 'secret' && (f === 'realm' || l.faction === f) && !got[l.id]).sort((x, y) => (x.stage || 0) - (y.stage || 0) || (x.id < y.id ? -1 : 1)); };
    C.favorGear = function (st) {
      const c = ctx(st); if (!c) return []; const a = c.a, d = A.day(st), T = tierUp(st);
      if (!a.gear || a.gear.day !== d || a.gear.f !== c.f || a.gear.T !== T) { const pool = POOL[c.f].slice(), out = []; let h = A.hsh(c.f + '|gear|' + d + '|' + (a.spent && a.spent[c.f] || 0));
        while (out.length < 3 && pool.length) { const i = h % pool.length; out.push(GT.tierItem(pool.splice(i, 1)[0], T)); h = Math.floor(h / 7) + 11; } a.gear = { day: d, f: c.f, T, ids: out }; }
      return a.gear.ids.map(id => ({ id, name: G[id].name, line: line(id) }));
    };
    C.favorPieces = function (st) { const c = ctx(st); if (!c) return []; const T = tierUp(st); return PIECES[c.f].map(p => { const id = pid(c.f, p.k, gradeFor(p, T)); return { id, name: G[id] ? G[id].name : p.name, line: line(id) }; }).filter(x => G[x.id]); };
    C.favorMenu = function (st) {
      const c = ctx(st); if (!c) return null; const q = C.LIFE.P[c.f === 'realm' ? (C.union(st).flavour || 'crown') : c.f].stores.name, sec = secretsOf(st, c.f).length;
      const opt = (kind, label, cost, why) => ({ kind, label, cost, ok: c.owed >= cost && !why, why: c.owed < cost ? 'You are owed too little for this' : why || null });
      return { f: c.f, owed: c.owed, quartermaster: q, options: [opt('gear', 'A gear order: choose one of three pieces', K.gear), opt('piece', 'A piece only they make: choose one of three', K.piece),
        opt('train', 'Training for one of your people', K.train), opt('secret', 'A quiet word: something they have not said', K.secret, sec ? null : 'They have nothing more to tell you')] };
    };
    C.favorSpend = function (st, kind, arg) {
      const c = ctx(st), m = c && C.favorMenu(st), o = m && m.options.find(x => x.kind === kind); if (!o) return { ok: false, reason: 'You cannot call in a favor here' }; if (!o.ok) return { ok: false, reason: o.why };
      let out;
      if (kind === 'gear' || kind === 'piece') { const list = kind === 'gear' ? C.favorGear(st) : C.favorPieces(st), pick = list.find(x => x.id === arg); if (!pick) return { ok: false, reason: 'Choose one of the pieces shown' };
        st.inventory.items[pick.id] = (st.inventory.items[pick.id] || 0) + 1; out = { ok: true, text: m.quartermaster + ' brings out ' + pick.name + ' and says nothing at all about what it cost.', item: pick.id }; }
      else if (kind === 'train') { const u = (st.roster || []).find(x => x.id === arg); if (!u || !u.primary) return { ok: false, reason: 'Choose one of your people' };
        u.jp = u.jp || {}; u.jp[u.primary] = (u.jp[u.primary] || 0) + K.jp; out = { ok: true, text: u.name + ' spends a long week with the faction\'s drill-masters and comes back knowing more than they went in with.', unit: u.id }; }
      else { const s = secretsOf(st, c.f)[0]; if (!s) return { ok: false, reason: 'They have nothing more to tell you' }; const r = C.learn(st, s.id, 'A favor called in at ' + C.NODES[c.hall].name);
        out = { ok: true, text: m.quartermaster + ' lowers a voice that was already low. "' + s.text + '"', lore: s.id, learned: !!(r && r.ok) }; }
      st.world.asks.owed[c.f] -= o.cost; const sp = st.world.asks.spent = st.world.asks.spent || {}; sp[c.f] = (sp[c.f] | 0) + 1; st.world.asks.gear = null; return out;
    };
    { const a0 = C.asksAt; C.asksAt = function (st, id) { const out = a0.apply(this, arguments); out.forEach(c => { if (c.kind === 'owed' && ctx(st)) c.action = 'Call in a favor'; }); return out; }; }
    C.FAVORS = K; C.FAVOR_PIECES = PIECES;
    C.validateFavors = function () {
      const p = [], names = {}, bad = /\b(Moot|light|gray|grey|dark)\b/i;
      Object.keys(POOL).forEach(f => { POOL[f].forEach(b => { if (!G[b]) p.push(f + ' pool: unknown ' + b); });
        const L = PIECES[f]; if (!L || L.length !== 3) { p.push(f + ': needs three pieces'); return; }
        L.forEach(x => { if (names[x.name]) p.push('duplicate name ' + x.name); names[x.name] = 1; if (bad.test(x.lore + ' ' + x.effect)) p.push(x.name + ': reserved word'); if (!G[x.base]) p.push(x.name + ': unknown base ' + x.base);
          for (let T = 2; T <= 10; T++) { if (x.kind === 'acc' && !GRADES.includes(T)) continue; if (!G[pid(f, x.k, T)]) p.push(x.name + ' tier ' + T + ': not made'); } }); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
