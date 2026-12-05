/* Gear tiers (design/gear_tiers.md). Seven material tiers generated from the tier 1 items in gear.js, no random affixes.
   - Tier 1 is gear.js. Tiers 2 to 7 get the id t<N>_<base> (t2_iron_sword), the material word swapped into the name, whole-number stat steps and a price.
   - Weapons and off hands: the flat Physical and Magic bonuses are the tier 1 value x the tier factor (x1, 2, 3, 4, 5, 6.14, 7.29).
   - Armor, shields and helms: armor or resistance +1 every tier on the main stat, the other stat +1 at tiers 3, 5 and 7. HP grows with the level curve; mana uses
     the tables below. This file also sets those tier 1 values on the gear.js items.
   - Accessories do not follow the ladder: grades at tiers 1, 3, 5 and 7 (Fine, Greater, Grand), numbers scaled x1.25 / 1.5 / 1.75. Faction tokens are not tiered.
   - GAME_DATA.gearTiers: bands, tierForLevel, tierItem(id, tier), baseOf(id), shopCap. GAME_LOADOUT.tierOf(id).
   - Campaign hooks (shop stock by party level and settlement, road traders, reward items) are at the bottom and wait for GAME_CAMPAIGN.
   Numbers are a first pass: tune in T below. */
(function () {
  const D = window.GAME_DATA, G = D && D.gear; if (!G || D.gearTiers) return;
  const T = D.gearTiers = {
    names: {
      metal: ['Iron', 'Steel', 'Silversteel', 'Mithril', 'Adamant', 'Dragonsteel', 'Starforged'],
      cloth: ['Linen', 'Wool', 'Silk', 'Moonsilk', 'Spidersilk', 'Aetherweave', 'Starweave'],
      wood:  ['Ash', 'Oak', 'Yew', 'Ironwood', 'Ebon', 'Heartwood', 'Worldwood']
    },
    grades: { 1: '', 3: 'Fine', 5: 'Greater', 7: 'Grand' },                 // accessories
    gradeMult: { 1: 1, 3: 1.25, 5: 1.5, 7: 1.75 },
    bands: [1, 8, 15, 22, 29, 37, 45],                                        // first enemy level of each tier (7 to 8 levels wide; the level cap is 50)
    price: [1, 1.6, 2.4, 3.4, 4.6, 6, 8],
    // armor tables: main = the stat that steps every tier; hp = [tier 1 value] (grows by the tier factor); mana = [tier 1 value, step], a number per tier or 'odd' (+1 at tiers 3, 5, 7)
    armor: {
      plate_armor:   { main: 'armor', hp: [4] },
      plate_helm:    { main: 'armor', hp: [2] },
      chain_hauberk: { main: 'armor', hp: [3], mana: [2, 'odd'] },
      chain_coif:    { main: 'armor', hp: [2], mana: [1, 0] },
      mystic_robe:   { main: 'res',   hp: [2], mana: [4, 1] },
      silk_hood:     { main: 'res',   hp: [1], mana: [2, 1] }
    },
    off: {                                                                    // off hand: each stat [step]; HP and mana as armor
      buckler:      { main: 'armor', hp: [3] },
      round_shield: { main: 'armor', hp: [4] },
      tower_shield: { main: 'armor', hp: [6] },
      warding_totem:{ main: 'res' },
      spellbook:    { mana: [4, 'odd'] },
      tome_focus:   { mana: [8, 'odd'] },
      holy_relic:   { mana: [2, 'odd'] },
      battle_codex: { mana: [4, 'odd'] },
      totem:        { mana: [2, 'odd'] }
    },
    shopCap: { village: 2, town: 3, market: 4, hall: 4, capital: 7 }          // highest tier a settlement of that type stocks (default 2)
  };
  // Weapons' and off hands' flat Physical and Magic bonuses, and HP on armour and shields, grow with the level curve at the tier's first level:
  // 1 + (band - 1) / 14, so x1, 1.5, 2, 2.5, 3, 3.57, 4.14 (design/pa_ma_redesign.md, Gear and Phase 2).
  T.factor = t => 1 + (T.bands[Math.max(1, Math.min(7, t)) - 1] - 1) / D.combatRules.level.factorSpan;
  const exact = n => Math.round(n * 1000) / 1000;
  const grow = (it, b, f) => ['paBonus', 'maBonus'].forEach(x => { if (b[x]) it[x] = exact(b[x] * f); });
  const odd = k => Math.floor(k / 2), stepOf = (s, k) => s === 'odd' ? odd(k) : (s || 0) * k;
  const clone = o => JSON.parse(JSON.stringify(o));
  const baseIds = Object.keys(G);
  const isAcc = it => it.slot === 'Accessory' && !it.token;
  const family = it => it.weapon ? (['bow', 'crossbow', 'staff', 'instrument', 'wand'].includes(it.weapon.family) ? 'wood' : 'metal')
    : it.slot === 'OffHand' ? (it.offType === 'book' ? 'cloth' : it.offType === 'relic' && (it.res || it.paBonus) ? 'wood' : 'metal') : it.weight === 'light' ? 'cloth' : 'metal';
  const add = (o, k, n) => { if (n) o[k] = (o[k] || 0) + n; };
  const sm = (it, k, v) => { it.statMods = Object.assign({}, it.statMods); it.statMods[k] = v; };

  // the item at tier t (a fresh object). t is 1 to 7; accessories use the grade tiers.
  function scaled(id, t) {
    const b = G[id], it = clone(b), k = t - 1, o = odd(k); it.base = id; it.tier = t; delete it.price;
    if (b.weapon) {
      const w = it.weapon;
      grow(it, b, T.factor(t));
      if (w.ignoreArmor) w.ignoreArmor += k;
    } else if (T.armor[id] || T.off[id]) {
      const R = T.armor[id] || T.off[id];
      if (R.main) { const other = R.main === 'armor' ? 'res' : 'armor'; add(it, R.main, k); if (T.armor[id]) add(it, other, o); }
      if (R.hp) sm(it, 'hp', Math.round(R.hp[0] * T.factor(t)));
      if (R.mana) sm(it, 'mana', R.mana[0] + stepOf(R.mana[1], k));
      if (T.off[id]) grow(it, b, T.factor(t));
    } else if (isAcc(b)) {
      const f = T.gradeMult[t], r = v => Math.round(v * f);
      ['armor', 'res', 'crit'].forEach(x => { if (it[x]) it[x] = r(it[x]); });
      grow(it, b, f);
      for (const e in it.elemRes || {}) it.elemRes[e] = r(it.elemRes[e]);
      for (const s in it.statMods || {}) if (s === 'hp' || s === 'mana') it.statMods[s] = r(it.statMods[s]);
    }
    return it;
  }
  // the item card text: the flavour line, then every number, built from the data (loadout.js)
  function describe(it) {
    const LO = window.GAME_LOADOUT, line = LO && LO.statLine ? LO.statLine(it) : '';
    return (it.flavour || '') + (it.flavour && line ? ' ' : '') + line;
  }
  const nameOf = (b, t) => {
    if (b.tier > 1 || t === 1) return b.name;
    const fam = T.names[family(b)] || T.names.metal, word = fam[t - 1];
    if (isAcc(b)) return T.grades[t] + ' ' + b.name;
    const first = b.name.split(' ')[0]; if (T.names.metal.includes(first) || T.names.cloth.includes(first) || T.names.wood.includes(first)) return word + ' ' + b.name.slice(first.length + 1);
    return word + ' ' + b.name;
  };
  const priceOf = (b, t) => Math.round(b.price * T.price[t - 1] / 5) * 5;

  // ---- build: tier 1 values on the gear.js items, then tiers 2 to 7 ----
  const made = {};
  // tier 1 weapons and armour keep gear.js's flavour text and get their numbers from the data; accessories keep their own text (swapped number by number below)
  baseIds.forEach(id => { const b = G[id]; if (b.token || !(b.weapon || T.armor[id] || T.off[id] || isAcc(b))) return; b.tier = 1; b.base = id;
    if (T.armor[id] || T.off[id]) { const s1 = scaled(id, 1); ['armor', 'res', 'statMods'].forEach(x => { if (s1[x] !== undefined) b[x] = s1[x]; }); }
    if (!isAcc(b)) { b.flavour = b.weapon || b.slot === 'OffHand' && b.offType !== 'shield' ? b.desc : ''; if (b.offType === 'shield') b.flavour = ''; if (b.weight) b.flavour = ''; b.desc = describe(b); } made[id] = true; });
  baseIds.forEach(id => { if (!made[id]) return; const b = G[id];
    for (let t = 2; t <= 7; t++) {
      if (isAcc(b) && (b.minTier || !T.grades[t])) continue;   // an item with a minTier has no higher grades
      const it = scaled(id, t); it.name = nameOf(b, t); it.price = priceOf(b, t); if (!isAcc(b)) it.desc = describe(it); G['t' + t + '_' + id] = it;
    }
  });
  // accessory descriptions: swap each number in the base text for the scaled one
  Object.keys(G).forEach(id => { const it = G[id]; if (!(it.tier > 1 && isAcc(it))) return; const b = G[it.base]; let d = b.desc;
    if (it.statMods && it.statMods.hp !== undefined && b.statMods) d = d.replace(/\+\d+ max HP/, '+' + it.statMods.hp + ' max HP');
    if (it.statMods && it.statMods.mana !== undefined && b.statMods && b.statMods.mana) d = d.replace(/\+\d+ mana(?! reg)/, '+' + it.statMods.mana + ' mana');
    if (it.crit) d = d.replace(/\+\d+% crit/, '+' + it.crit + '% crit');
    if (it.maBonus) d = d.replace(/\+[\d.]+ Magic/, '+' + (Math.round(it.maBonus * 10) / 10) + ' Magic');
    if (it.armor) d = d.replace(/\+\d+% armor/, '+' + it.armor + '% armor'); if (it.res) d = d.replace(/\+\d+% Resist/, '+' + it.res + '% Resist');
    for (const e in it.elemRes || {}) d = d.replace(/\+\d+% (\w+) Resist/, '+' + it.elemRes[e] + '% $1 Resist'); it.desc = d; });

  // every tiered weapon needs its Attack ability (loadout.js registered only the tier 1 weapons when it loaded)
  if (window.GAME_LOADOUT && window.GAME_LOADOUT.registerAttacks) window.GAME_LOADOUT.registerAttacks();

  // ---- helpers ----
  T.baseOf = id => (G[id] && G[id].base) || id;
  // false while an item with a minTier is still out of reach of this tier (shops and drops)
  T.reached = (id, t) => !(G[T.baseOf(id)] && G[T.baseOf(id)].minTier > t);
  T.tierForLevel = lv => { let t = 1; T.bands.forEach((b, i) => { if (lv >= b) t = i + 1; }); return t; };
  T.tierOfItem = id => (G[id] && G[id].tier) || 1;
  T.tierItem = function (id, t) {
    const b = T.baseOf(id), it = G[b]; if (!it || it.token || !it.tier) return id; t = Math.max(1, Math.min(7, t));
    if (isAcc(it)) { let g = 1; [3, 5, 7].forEach(x => { if (t >= x) g = x; }); t = g; }
    const out = t === 1 ? b : 't' + t + '_' + b; return G[out] ? out : id;
  };
  T.tierGear = (gear, t) => { const o = {}; for (const sl in gear || {}) o[sl] = T.tierItem(gear[sl], t); return o; };
  const LO = window.GAME_LOADOUT;
  if (LO) {
    LO.tierOf = T.tierOfItem;
    // lists that offer every item of a slot (the skirmish builder) show tier 1 only; the stash and shops use ids directly
    if (LO.itemsFor && !LO._tiersWrapped) { LO._tiersWrapped = true; const f = LO.itemsFor; LO.itemsFor = function () { return f.apply(this, arguments).filter(id => !(G[id].tier > 1)); }; }
  }

  // ---- campaign hooks: shops, road traders, rewards ----
  function hooks() {
    const C = window.GAME_CAMPAIGN; if (!C || !C.nodeServices || C.GEAR_TIERS) return false; C.GEAR_TIERS = true;
    const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const topLevel = st => Math.max(1, ...(st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1));
    // the top tier a shop stocks: the party's level band, capped by the size of the settlement, one more at Friendly or Allied standing
    C.shopTier = function (st, nodeId, standing) {
      const n = C.NODES[nodeId] || {}, cap = T.shopCap[n.type] || 2, t = Math.min(T.tierForLevel(topLevel(st)), cap) + (standing === 'friendly' || standing === 'allied' ? 1 : 0);
      return Math.max(1, Math.min(7, t));
    };
    // each item in a stock is sold at the top tier or one below
    C.promoteStock = (stock, top, seed) => stock.map(id => T.tierItem(id, top - (hsh(seed + '|' + id) % 2 ? 1 : 0)));
    const ns = C.nodeServices;
    C.nodeServices = function (st, id) {
      const sv = ns.apply(this, arguments); if (sv && sv.shop) { const top = C.shopTier(st, id, sv.tier), band = T.tierForLevel(topLevel(st)); sv.shop.stock = sv.shop.stock.filter(i => T.reached(i, band)); if (sv.shop.notes) sv.shop.notes = sv.shop.notes.filter(n => T.reached(n.out || n.pedlar, band)); sv.shop.stock = C.promoteStock(sv.shop.stock, top, id + '|' + Math.floor(st.world.day / 4)); sv.shop.topTier = top; }
      return sv;
    };
    // reward items take the tier of the fight's level band; a dungeon's last floor is one above
    C.rewardTier = function (encId, lv) {
      let t = T.tierForLevel(lv || 1); const m = /^(dg_.+)_(\d+)$/.exec(encId || '');
      if (m) { const last = Math.max(...Object.keys(C.ENCOUNTERS).map(k => { const x = new RegExp('^' + m[1] + '_(\\d+)$').exec(k); return x ? +x[1] : 0; })); if (+m[2] === last && t > 1) t = Math.min(7, t + 1); }
      return t;
    };
    return true;
  }
  if (!hooks() && typeof setTimeout === 'function') { let n = 0; (function wait() { if (hooks()) return; if (++n < 400) setTimeout(wait, 25); })(); }
})();
