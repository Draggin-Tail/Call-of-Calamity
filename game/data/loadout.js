/* Loadout rules shared by the game (index.html) and the simulator (data/simEngine.js).
   Pure helpers: equipment access, a unit's derived stats (Physical, Magic, weapon, armor, Resist, crit, mana),
   damage from a skill's parts, defence, crit and mana costs. Numbers live in combatRules.loadout, abilities.js, gear.js, passives.js and classes.js.
   Parts (design/damage_types_and_elements.md): an ability's  parts: [{ stat: 'physical'|'magic', k, element?, weapon? }]  and its power is the sum of k x stat.
   A part with no element and stat physical meets Armor; an elemental part meets Resist plus that element's bonus; an untyped magic part meets general Resist only.
   Load after combatRules, classes, abilities, passives, gear. */
(function () {
  const G = () => window.GAME_DATA;
  const LR = () => G().combatRules.loadout;
  const ELEMENTS = ['fire', 'cold', 'electric', 'holy', 'dark', 'poison', 'nature', 'arcane'];
  const L = {};

  // ---- ability classification ----
  L.typeLabel = A => !A ? '' : A.k === 'heal' ? 'Heal' : A.k === 'buff' ? 'Buff' : (A.tags || []).includes('spell') ? 'Spell' : 'Physical';
  L.isSpell = A => !!A && (A.tags || []).includes('spell');
  L.ELEMENTS = ELEMENTS;
  const partsOf = A => (A && A.parts) || [];
  L.hasPower = A => partsOf(A).length > 0;
  // The element a skill is drawn and logged with: its first elemental part, else an element tag.
  L.elementOf = A => { const p = partsOf(A).find(x => x.element); return p ? p.element : (A && A.tags || []).find(t => ELEMENTS.includes(t)) || null; };
  L.usesWeapon = A => !!A && (!!A.isAttack || partsOf(A).some(p => p.weapon));
  // A damage skill with a Weapon part (range, crit and weapon effects come from the equipped weapon). The basic Attack is not counted.
  L.weaponSkill = A => !!A && A.k === 'dmg' && !A.isAttack && partsOf(A).some(p => p.weapon);

  // ---- weapons ----
  const WEAPON_DEFAULT_COST = () => LR().attackCost || 2;
  L.weaponOf = function (itemId) {
    const it = itemId && G().gear[itemId];
    if (it && it.weapon) return Object.assign({ id: itemId, name: it.name, item: it }, it.weapon);
    return null;
  };
  L.unarmed = () => Object.assign({ id: 'unarmed', family: 'fist', hands: 1 }, LR().unarmed);
  L.natural = () => Object.assign({ id: 'natural', family: 'natural', hands: 1 }, LR().natural);
  // The basic Attack's coefficient: by weapon family (axes by hands; they sit 5% above the sword and the greatsword).
  L.attackK = function (w) {
    const K = LR().attackK, key = w.family === 'axe' ? 'axe' + w.hands : w.family;
    return K[key] !== undefined ? K[key] : K.sword;
  };
  L.attackParts = function (w) {
    const k = L.attackK(w), part = (stat, n, el) => { const o = { stat, k: n, weapon: 1 }; if (el) o.element = el; return o; };
    if (w.hybrid) return [part('physical', k / 2), part('magic', k / 2, w.element)]; // half Physical, half Magic (the wand and staff hybrids keep an element on the Magic half)
    return [w.spell || w.magic ? part('magic', k, w.element) : part('physical', k)];   // magic: instruments strike with Magic but are not spells
  };
  // Every weapon gets a registered Attack ability (atk_<id>) so the whole targeting / cost / log machinery just works.
  L.attackId = w => 'atk_' + w.id;
  L.registerAttacks = function () {
    const D = G(), ab = D.abilities, list = [];
    for (const id of Object.keys(D.gear)) { const w = L.weaponOf(id); if (w) list.push(w); }
    list.push(L.unarmed(), L.natural());
    for (const w of list) {
      const parts = L.attackParts(w), tags = ['damage', w.spell || w.ranged ? 'ranged' : 'melee', 'weapon'];
      for (const p of parts) { if (!tags.includes(p.stat)) tags.push(p.stat); if (p.element && !tags.includes(p.element)) tags.push(p.element); }
      if (w.spell) tags.push('spell');
      const how = parts.map(p => Math.round(p.k * 100) + '% ' + (p.element ? L.cap(p.element) + ' ' : '') + L.statName(p.stat)).join(' + ');
      ab[L.attackId(w)] = { n: 'Attack (' + (w.name || 'Weapon') + ')', c: w.c || WEAPON_DEFAULT_COST(), r: w.r || 1, k: 'dmg', parts, ct: 0, isAttack: 1, wid: w.id, tags,
        desc: (w.name || 'Weapon') + ' strike: ' + how + (w.r > 1 ? ', range ' + w.r : '') + '.' };
      // a weapon whose Attack is a rush (mythic, design/boss_fights.md): up to w.charge hexes in a line, striking everyone in it
      if (w.charge) Object.assign(ab[L.attackId(w)], { r: w.charge, len: w.charge, area: 'line', dashLine: 1, trample: 1, throwAside: 1, tags: tags.concat('dash'),
        desc: 'Charge up to ' + w.charge + ' hexes in a straight line, striking everyone in the way, friend or foe: ' + how + '. They are thrown aside.' });
    }
    L.nameAbilities();
  };
  // parts are looked up per unit (monsters override some coefficients), so every ability carries its own id
  L.nameAbilities = () => { const ab = G().abilities; for (const id in ab) ab[id].id = id; };
  L.cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  L.statName = s => s === 'magic' ? 'Magic' : 'Physical';
  const fmt = n => String(Math.round(n * 100) / 100);
  L.SPEED_TIP = 'Speed fills the turn meter: each point is about 10% more or fewer turns.';
  // The numbers on an item card, built from its data.
  L.statLine = function (it) {
    const r1 = n => String(Math.round(n * 10) / 10), p = [], s = it.statMods || {}, w = it.weapon;
    let head = w ? (w.hands === 2 && !/^Two-handed/.test(it.flavour || '') ? 'Two-handed. ' : '') : it.weight ? { heavy: 'Heavy. ', medium: 'Medium. ', light: 'Light. ' }[it.weight] : it.guard ? 'Lets you Guard. ' : '';
    if (it.paBonus) p.push('+' + r1(it.paBonus) + ' Physical'); if (it.maBonus) p.push('+' + r1(it.maBonus) + ' Magic');
    if (w) { if (w.r > 1) p.push('range ' + w.r); if (w.c === 1) p.push('1 AP'); if (w.crit) p.push(w.crit + '% crit'); if (w.critFlank) p.push('+' + w.critFlank + '% crit from flank or stealth'); if (w.ignoreArmor) p.push('ignores ' + w.ignoreArmor + '% of armor'); }
    if (w && w.elem) p.push('weapon hits add ' + r1(w.elem.power) + ' ' + L.cap(w.elem.element) + ' damage and ' + G().combatRules.statuses[G().combatRules.weaponElements[w.elem.element].status].label);
    if (it.armor) p.push('+' + it.armor + '% armor'); if (it.res) p.push('+' + it.res + '% Resist');
    for (const e in it.elemRes || {}) p.push('+' + it.elemRes[e] + '% ' + L.cap(e) + ' Resist');
    for (const e of it.immune || []) p.push('immune to ' + L.cap(e)); for (const e of it.absorb || []) p.push('absorbs ' + L.cap(e));
    if (it.crit) p.push('+' + it.crit + '% crit chance');
    if (it.rangedReduce) p.push(it.rangedReduce + '% less damage from ranged attacks');
    if (s.hp) p.push((s.hp > 0 ? '+' : '') + s.hp + ' HP'); if (s.mana) p.push('+' + s.mana + ' mana'); if (s.manaRegen) p.push('+' + s.manaRegen * G().combatRules.loadout.mana.regenPointPct + '% mana regeneration');
    if (s.spd) p.push((s.spd > 0 ? '+' : '') + s.spd + ' Speed'); if (s.mv) p.push('+' + s.mv + ' move'); if (s.jump) p.push('+' + s.jump + ' jump');
    if (it.costMods && it.costMods.guard) p.push('Guard costs ' + -it.costMods.guard + ' less');
    return head + (p.length ? p.join(', ') + '.' : '');
  };

  // ---- equipment access ----
  L.unlocksOf = function (passiveIds) {
    const P = G().passives, o = { weapons: [], offhand: [], armor: [] };
    for (const id of passiveIds || []) { const u = P[id] && P[id].unlocks; if (u) for (const k in o) (u[k] || []).forEach(x => { if (!o[k].includes(x)) o[k].push(x); }); }
    return o;
  };
  L.innateOf = classId => (G().classes[classId] && G().classes[classId].innate) || [];
  L.canEquip = function (classId, itemId, passiveIds) {
    const D = G(), c = D.classes[classId], it = D.gear[itemId];
    if (!c || !it) return false;
    const eq = c.equip || {}, un = L.unlocksOf([...(passiveIds || []), ...L.innateOf(classId)]);
    if (it.slot === 'MainHand') {
      if (!it.weapon) return false;
      const f = it.weapon.family;
      if (eq.only && !eq.only.includes(f)) return false;                              // Monk, Ascetic: fists or bare hands, whatever passives say
      if (it.weapon.hands === 2 && (eq.oneHand || []).includes(f)) return false;      // Ranger, Scout: one-handed axes only
      return (eq.weapons || []).includes(f) || un.weapons.includes(f);
    }
    if (it.slot === 'OffHand') return (eq.offhand || []).includes(it.offType) || un.offhand.includes(it.offType);
    if (it.mythic && it.slot === 'Head') return true;   // a mythic crown sits on any head
    if (it.slot === 'Head' || it.slot === 'Body') return (eq.armor || []).includes(it.weight) || un.armor.includes(it.weight);
    return true;
  };
  // Items of one slot this class could equip (given its chosen passives), honouring a two-handed main hand.
  L.itemsFor = function (classId, slot, passiveIds, mainHandId) {
    const D = G(), out = [];
    if (slot === 'OffHand' && mainHandId && D.gear[mainHandId] && D.gear[mainHandId].weapon && D.gear[mainHandId].weapon.hands === 2) return out;
    for (const id of Object.keys(D.gear)) if (D.gear[id].slot === slot && L.canEquip(classId, id, passiveIds)) out.push(id);
    return out;
  };
  L.defaultGear = classId => Object.assign({}, (G().classes[classId] && G().classes[classId].gear) || {});
  // Drops anything this class cannot equip and clears the off hand behind a two-hander.
  L.cleanGear = function (classId, gear, passiveIds) {
    const D = G(), out = {};
    for (const sl of D.combatRules.build.equipmentSlots) {
      const id = gear && gear[sl];
      if (id && D.gear[id] && D.gear[id].slot === sl && L.canEquip(classId, id, passiveIds)) out[sl] = id;
    }
    const mh = out.MainHand && D.gear[out.MainHand].weapon;
    if (mh && mh.hands === 2) delete out.OffHand;
    return out;
  };

  // ---- a unit's derived loadout ----
  // Returns { pa, ma, wpn, attackId, armor, res, elemRes, immune[], absorb[], shield, coefs{}, crit, guard, stat{hp,spd,mv,jump,castHaste}, cost{}, power{}, manaMax, manaRegen, sources[] }
  // `sources` are the passive/gear objects (for trigger normalisation by the caller).
  // A mythic item has no tier: its flat numbers follow the wearer's level on the gear curve, so an early find stays good.
  L.mythicAt = function (it, level) {
    const f = 1 + (Math.max(1, level || 1) - 1) / G().combatRules.level.gearSpan, out = Object.assign({}, it);
    for (const k of ['paBonus', 'maBonus']) if (it[k]) out[k] = Math.round(it[k] * f * 1000) / 1000;
    return out;
  };
  L.derive = function (classId, gear, passiveIds, raceId, level) {
    const D = G(), cls = D.classes[classId] || {}, gearIds = L.cleanGear(classId, gear || {}, passiveIds);
    const innate = L.innateOf(classId), pas = [...innate.filter(id => !(passiveIds || []).includes(id)), ...(passiveIds || [])];
    const sources = [], d = { stat: { hp: 0, spd: 0, mv: 0, jump: 0, castHaste: 0 }, cost: {}, power: {}, armor: 0, res: 0, bloodiedArmor: 0, bloodiedRes: 0, painPower: 0, painK: cls.painK || 0, painMove: cls.painMove || 0, startCommand: cls.startCommand || 0, innateRage: cls.innateRage || 0, elemRes: {}, immune: [], absorb: [], pa: cls.pa || 0, ma: cls.ma || 0, coefs: {}, crit: 0, guard: false, gear: gearIds, passives: pas };
    let mana = 0, regen = 0;
    const worn = { pa: 0, ma: 0, hp: 0, mana: 0 };   // what gear adds: it grows with its own tier, not with the unit's level
    const take = (src, id, kind) => {
      if (!src) return;
      if (src.mythic) src = L.mythicAt(src, level);
      sources.push({ id: kind + id, src });
      if (kind === 'g:') { const m = src.statMods || {}; worn.pa += src.paBonus || 0; worn.ma += src.maBonus || 0; worn.hp += m.hp || 0; worn.mana += m.mana || 0; }
      for (const k in src.statMods || {}) { if (k === 'mana') mana += src.statMods[k]; else if (k === 'manaRegen') regen += src.statMods[k]; else d.stat[k] = (d.stat[k] || 0) + src.statMods[k]; }
      for (const k in src.costMods || {}) d.cost[k] = (d.cost[k] || 0) + src.costMods[k];
      for (const k in src.powerMods || {}) d.power[k] = (d.power[k] || 0) + src.powerMods[k];
      d.armor += src.armor || 0; d.res += src.res || 0; d.bloodiedArmor += src.bloodiedArmor || 0; d.bloodiedRes += src.bloodiedRes || 0; d.painK += src.painK || 0; d.pa += src.paBonus || 0; d.ma += src.maBonus || 0; d.crit += src.crit || 0;
      for (const k of ['immune', 'absorb']) for (const e of src[k] || []) if (!d[k].includes(e)) d[k].push(e);
      for (const k in src.elemRes || {}) d.elemRes[k] = (d.elemRes[k] || 0) + src.elemRes[k];
      if (src.guard) d.guard = true;
      if (src.longOdds) d.longOdds = 1; if (src.saddle) d.saddle = 1;   // Outrider: Long Odds, Saddle-Born
      if (src.muleSense) d.muleSense = 1; if (src.steadyHands) d.steadyHands = 1;   // Carter
      if (src.collector) d.collector = 1; if (src.goodCredit) d.goodCredit = 1;   // Reckoner
      if (src.witness) d.witness = 1; for (const k in src.shorten || {}) (d.shorten = d.shorten || {})[k] = (d.shorten[k] || 0) + src.shorten[k];   // Crier
      if (src.witchfire) d.witchfire = 1; for (const k of src.statusImmune || []) (d.statusImmune = d.statusImmune || []).includes(k) || d.statusImmune.push(k);   // Witch-hunter
    };
    for (const id of pas) take(D.passives[id], id, 'p:');
    for (const sl of D.combatRules.build.equipmentSlots) if (gearIds[sl]) take(D.gear[gearIds[sl]], gearIds[sl], 'g:');
    const rc = raceId && D.races && D.races[raceId]; // race traits (data/races.js): flat stat mods, armor, ranged damage reduction, push immunity
    d.rangedReduce = 0; d.pushImmune = false;
    const ct = cls.traits; // creature traits (monsters): flat armor/res, elemental weaknesses (negative elemRes), ranged reduction, push immunity
    if (ct) { d.armor += ct.armor || 0; d.res += ct.res || 0; for (const k in ct.elemRes || {}) d.elemRes[k] = (d.elemRes[k] || 0) + ct.elemRes[k]; for (const k in ct.statMods || {}) d.stat[k] = (d.stat[k] || 0) + ct.statMods[k]; d.rangedReduce = ct.rangedReduce || 0; d.pushImmune = !!ct.pushImmune; d.apBonus = ct.ap || 0; for (const k in ct.powerMods || {}) d.power[k] = (d.power[k] || 0) + ct.powerMods[k]; Object.assign(d.coefs, ct.k || {}); for (const k of ['immune', 'absorb']) for (const e of ct[k] || []) if (!d[k].includes(e)) d[k].push(e); }
    if (rc) { for (const k in rc.statMods || {}) d.stat[k] = (d.stat[k] || 0) + rc.statMods[k]; d.armor += rc.armor || 0; d.rangedReduce = rc.rangedReduce || 0; d.pushImmune = !!rc.pushImmune; }
    for (const sl of D.combatRules.build.equipmentSlots) { const it = gearIds[sl] && D.gear[gearIds[sl]]; if (it && it.rangedReduce) d.rangedReduce = Math.round((100 - (100 - d.rangedReduce) * (1 - it.rangedReduce / 100)) * 1000) / 1000; }   // Tower Shield cover, on top of a race's or creature's own
    const w = gearIds.MainHand ? L.weaponOf(gearIds.MainHand) : (cls.selectable === false ? L.natural() : L.unarmed());
    d.wpn = w; d.attackId = L.attackId(w);
    // a creature or summon hits with its own Attack coefficient while it holds its natural weapon (classes.js attackK)
    if (cls.attackK && !w.hybrid) {
      const dg = cls.gear && cls.gear.MainHand, dw = dg ? L.weaponOf(dg) : (cls.selectable === false ? L.natural() : L.unarmed());
      if (dw && dw.family === w.family && (w.family !== 'axe' || dw.hands === w.hands) && d.coefs.attack === undefined) d.coefs.attack = cls.attackK;
    }
    // bonuses that need a kind of weapon in hand (passives: armed { when: 'melee' | 'ranged' | 'fist', pa, ma, crit }); bare hands count as melee and fist
    for (const id of pas) { const b = D.passives[id] && D.passives[id].armed; if (!b) continue;
      const far = w.r > G().combatRules.targeting.meleeRange;
      if (b.when === 'fist' ? w.family === 'fist' : b.when === 'ranged' ? far : !far) { d.pa += b.pa || 0; d.ma += b.ma || 0; d.crit += b.crit || 0; } }
    d.bloom = (gearIds.Head && D.gear[gearIds.Head].bloom) || 0;   // the Mire Crown: poison laid on the wearer becomes Regen
    d.frost = (gearIds.Accessory && D.gear[gearIds.Accessory] && D.gear[gearIds.Accessory].frost) || null; // the Frozen Heart: cold builds with every hit
    d.shield = !!(gearIds.OffHand && D.gear[gearIds.OffHand].offType === 'shield');
    const lm = L.levelMods(level || 1), r3 = n => Math.round(n * 1000) / 1000;
    d.level = lm.level; d.factor = lm.factor;
    d.pa = r3((d.pa - worn.pa) * lm.factor + worn.pa); d.ma = r3((d.ma - worn.ma) * lm.factor + worn.ma);
    d.hpMax = Math.round(((cls.hp || 0) * L.bareHp(classId, lm.level) + d.stat.hp - worn.hp) * lm.factor + worn.hp);
    for (const id of pas) if (D.passives[id] && D.passives[id].paToMa) d.ma = r3(d.ma + d.pa * D.passives[id].paToMa);   // Runeforged
    d.painPower = r3(d.painK * d.pa);
    const cap = LR().mitigationCap;
    d.armor = Math.min(cap, d.armor); d.res = Math.min(cap, d.res);
    const pool = cls.pool ? { max: cls.pool } : (LR().mana.pools[cls.arch] || LR().mana.pools.martial);   // pool: a class that traded mana for Speed, or Speed for mana
    const M = LR().mana;
    d.manaMax = Math.max(0, Math.round((pool.max + mana - worn.mana) * lm.mana + worn.mana));
    d.manaRegen = Math.max(0, Math.round(d.manaMax * (M.regenPct + regen * M.regenPointPct) / 100));
    d.sources = sources;
    return d;
  };

  // ---- Disarm: the weapon is gone for the duration ----
  // The same unit with an empty main hand; and the switch between the two. Offence (Physical, Magic, crit, the Attack, weapon rules, skill
  // bonuses and the weapon's own effects) follows the status; HP, mana, Speed, Move and defence are left as they are.
  L.bareLoadout = (classId, gear, passiveIds, raceId, level) => { const g = Object.assign({}, gear || {}); delete g.MainHand; return L.derive(classId, g, passiveIds, raceId, level); };
  L.disarmable = (u, bare, bareTrig) => {
    if (bare.attackId === u.attackId) return u;   // bare hands or natural weapons: nothing to take
    const armed = { pa: u.pa, ma: u.ma, painPower: u.painPower, crit: u.crit, coefs: u.coefs, mods: u.mods, wpn: u.wpn, attackId: u.attackId, ab: u.ab, trig: u.trig };
    const none = { pa: bare.pa, ma: bare.ma, painPower: bare.painPower || 0, crit: bare.crit, coefs: bare.coefs, mods: { cost: bare.cost, power: bare.power }, wpn: bare.wpn, attackId: bare.attackId, ab: u.ab.map(a => a === u.attackId ? bare.attackId : a), trig: bareTrig };
    for (const k in armed) Object.defineProperty(u, k, { enumerable: true, configurable: true, get: () => (u.st && u.st.disarm > 0 ? none : armed)[k], set: v => { (u.st && u.st.disarm > 0 ? none : armed)[k] = v; } });
    return u;
  };

  // ---- skill numbers ----
  // Every other HP amount on a skill (bleeds, poisons, burns, regens, shields, bonus damage, strikes by a skill's trigger) is written as  { x: coefficient }
  // and read as coefficient x the user's Physical or Magic, the stat of the skill's first part. resolve() returns the ability with the numbers filled in.
  L.statOf = A => { const p = partsOf(A)[0]; return p ? p.stat : ((A && A.tags) || []).includes('magic') ? 'magic' : 'physical'; };
  const isCoef = v => v && typeof v === 'object' && typeof v.x === 'number';
  const hasCoef = v => isCoef(v) || (!!v && typeof v === 'object' && Object.values(v).some(hasCoef));
  const RATES = { dmgPer: 1, healPer: 1, shieldPer: 1, per: 1, max: 1 };   // per-charge and per-verse rates keep a decimal; the total is rounded where it lands
  // A share marked stat:'magic' (Poison and Burn ticks) reads Magic whatever the skill's own stat.
  const fill = (v, stat, key, ma) => { if (isCoef(v)) { const s = v.stat === 'magic' ? ma : stat; return Math.max(1, RATES[key] ? Math.round(v.x * s * 10) / 10 : Math.round(v.x * s)); } if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => fill(x, stat, undefined, ma)); const o = {}; for (const k in v) o[k] = k === 'parts' || k === 'tags' ? v[k] : fill(v[k], stat, k, ma); return o; };
  const coefAbility = new WeakMap(), resolved = new WeakMap(), source = new WeakMap();
  // What a [n:field] mark is worth for a unit: the skill's parts for p, and the card total (parts plus armor) for a ward's shield.
  const MARK = /\[([\d.]+):([\w.]+)\]/g;
  const at = (o, path) => path.split('.').reduce((v, k) => v === undefined || v === null ? v : v[k], o);
  const isWard = A => (A.k === 'buff' || A.k === 'self') && !!(A.fx && A.fx.shield);
  const amount = (u, R, path) => path === 'p' ? Math.round(L.base(u, R)) : path === 'spray' ? Math.round(L.base(u, { parts: R.spray.parts })) : path === 'fx.shield' && isWard(R) ? L.wardParts(u, R).total : at(R, path);
  // The description with this unit's numbers in place of the marks; field p is the skill's power before loadout bonuses.
  const describe = (u, R) => R.descT.replace(MARK, (m, n, path) => { const v = amount(u, R, path); return typeof v === 'number' && v > 0 ? v : n; });
  const pctText = list => { const sum = new Map(); for (const x of list) { const key = (x.element ? L.cap(x.element) + ' ' : '') + L.statName(x.stat); sum.set(key, (sum.get(key) || 0) + x.k); }
    return [...sum].map(([name, k]) => Math.round(k * 100) + '% ' + name).join(' + '); };
  // The description split so a screen can mark the numbers worked out for this unit: [{ t, calc }].
  L.descParts = function (u, A) {
    const R = L.resolve(u, A), src = source.get(R) || R;
    if (!src.descT) return [{ t: src.desc || '' }];
    const out = []; let at0 = 0;
    src.descT.replace(MARK, (m, n, path, off) => { out.push({ t: src.descT.slice(at0, off) }); const v = amount(u, R, path); out.push(typeof v === 'number' && v > 0 ? { t: String(v), calc: true } : { t: n }); at0 = off + m.length; return m; });
    out.push({ t: src.descT.slice(at0) });
    return out;
  };
  // Any item, passive or skill text with the shares worked out: "25% Physical" -> "10 (25% Physical)".
  L.yourText = function (u, text) {
    if (!u || !text) return null;
    const out = String(text).replace(/(\d+)% (Physical|Magic)\b(?! Resist)/g, (m, n, st) => Math.max(1, Math.round(n / 100 * ((st === 'Magic' ? u.ma : u.pa) || 0))) + ' (' + m + ')')
      .replace(/(\d+)% of your max HP/g, (m, n) => (u.hpMax || u.max) ? Math.max(1, Math.round(n / 100 * (u.hpMax || u.max))) + ' HP (' + m + ')' : m);
    return out === text ? null : out;
  };
  // A skill's tags as a line for the screens: "Damage · Ranged · Holy · Spell · Magic".
  // The tags players read for how a skill meets the weapon in hand: does it carry weapon effects, does it take the weapon's range,
  // and which equipment it is limited to. Worked out from the skill's data, so no skill can be tagged wrongly.
  const ONLY = { melee: 'Melee only', shield: 'Shield only', fist: 'Fists only' };
  L.weaponTags = A => {
    if (!A) return [];
    const out = [], needs = A.needs || [], shots = ['bow', 'crossbow', 'handxbow'];
    if (L.usesWeapon(A)) out.push('Weapon');
    if (L.friendly(A)) out.push('Hits everyone');
    if (A.spray && A.spray.shape !== 'chain') out.push('Spray hits everyone');
    if (A.k === 'trap' && A.radius > 0 && A.area === 'splash') out.push('Blast hits everyone');
    if (A.k === 'heal' && A.area) out.push('Heals anyone');
    if (A.wr || A.isAttack) out.push('Weapon range');
    if (needs.includes('melee') && needs.includes('javelin')) out.push('Melee or javelin');
    else if (ONLY[needs[0]]) out.push(ONLY[needs[0]]);
    else if (needs.length && needs.every(n => shots.includes(n))) out.push(needs.includes('bow') ? 'Bow / crossbow only' : 'Crossbow only');
    else if (needs.length) out.push('Bladed only');
    else if (L.weaponSkill(A) && !L.isSpell(A) && (A.tags || []).includes('ranged') && !A.wn) out.push('Ranged only');
    return out;
  };
  L.tagLine = A => L.weaponTags(A).concat(((A && A.tags) || []).filter(t => t !== 'weapon').map(L.cap)).join(' · ');
  // The description as skill screens show it: every amount as a share of Physical or Magic. u is optional (a creature may carry its own coefficients).
  L.pctDesc = function (A, u) {
    if (!A) return '';
    const src = source.get(A) || A;
    if (!src.descT) return src.desc || '';
    const stat = L.statOf(src);
    const parts = () => L.partValues(u || { pa: 0, ma: 0 }, src).map(x => ({ k: x.k, stat: x.part.stat, element: x.part.element }));
    return src.descT.replace(MARK, (m, n, path, off, str) => {
      let list = null;
      if (path === 'p' || (path === 'fx.shield' && isWard(src) && partsOf(src).length)) list = parts();
      else if (path === 'spray') list = src.spray.parts.map(p => ({ k: p.k, stat: p.stat, element: p.element }));
      else if (path === 'burst' && src.burstMa) list = [{ k: src.burstMa, stat: 'magic' }];
      else { const v = at(src, path); if (isCoef(v)) list = [{ k: v.x, stat }]; }
      if (!list || !list.length) return n;
      return pctText(list) + (/^ HP\b/.test(str.slice(off + m.length)) ? ' as' : '');
    });
  };
  // ---- what the holder changes about a skill's shape: weapon range (wr), the nocked arrow and Aim ----
  L.shooter = w => !!w && ['bow', 'crossbow', 'handxbow'].includes(w.family);
  const shapeOf = (u, src) => {
    const w = u.wpn; if (!w || !src) return null;
    const wr = src.wr && w.family !== 'natural' ? w.r || 1 : 0;                                     // creatures keep the skill's own range
    const arrow = u.arrow && (src.arrows || (src.isAttack && L.shooter(w))) && L.shooter(w) ? u.arrow : null;
    const aim = u.aim > 0 && w.ranged && (L.weaponSkill(src) || src.isAttack) ? u.aim : 0;   // Aim's range: weapon skills and the Attack (user, 2026-12-20)
    const van = L.vanguardOn(u) && L.gapCloser(src) ? G().combatRules.statuses.stance_vanguard.gapReach : 0;   // Warrior's Vanguard Stance
    // Monk: Flow reshapes a finisher (and turns Chi Wave into one at full Flow)
    const flow = u.flow > 0 && (src.finisher || (src.finisherAt && u.flow >= src.finisherAt)) ? u.flow : 0;
    const far = !!(wr && (w.ranged || w.spell));                                                    // a strike made with a shot or a wand is a ranged one
    return wr || arrow || aim || van || flow ? { wr, far, arrow, aim, van, flow, key: wr + ':' + far + ':' + (arrow || '') + ':' + aim + ':' + van + ':' + flow } : null;
  };
  const shape = (u, r, sh) => {
    const R = G().combatRules;
    if (sh.wr) r.r = sh.wr;
    if (sh.far && r.tags.includes('melee')) r.tags = r.tags.map(t => t === 'melee' ? 'ranged' : t);
    if (sh.arrow) { const D = R.arrows[sh.arrow];
      if (D.bleed || D.fx) r.fx = Object.assign({}, r.fx, D.fx, D.bleed ? { bleed: [D.bleed[0], Math.max(1, Math.round(D.bleed[1] * (u.pa || 0)))] } : null);
      if (D.stagger) r.stagger = (r.stagger || 0) + D.stagger;
      if (D.power) r.parts = r.parts.map(p => Object.assign({}, p, { k: p.k * D.power }));
      if (D.range && (r.r || 1) > 1) r.r = Math.max(2, r.r + D.range);
    }
    if (sh.aim) r.r += sh.aim * R.aim.range;
    if (sh.van) { if (r.k === 'move') r.mv += sh.van; else r.r += sh.van; }
    if (r.lineRange) r.len = r.r;
    if (sh.flow) {
      if (r.finisherAt) { r.area = 'cone'; r.len = r.finisherAt; r.opener = 0; r.finisher = 1; }
      if (r.flowPer) r.parts = r.parts.map(p => Object.assign({}, p, { k: p.k * (1 + r.flowPer * sh.flow) }));
      if (r.flowStagger && sh.flow >= r.flowStagger) r.stagger *= 2;
      if (r.flurry) r.flurry += sh.flow;
      if (r.flowRadius && sh.flow >= r.flowRadius) r.radius = 2;
    }
  };
  L.resolve = function (u, A) {
    if (!A || !u) return A;
    const src = source.get(A) || A;                       // an already resolved copy is resolved again from the data
    let has = coefAbility.get(src); if (has === undefined) { has = hasCoef(src) || !!src.descT; coefAbility.set(src, has); }
    const sh = shapeOf(u, src);
    if (!has && !sh) return comboFast(u, L.nw.shape(u, src));
    const pa = Math.max(0, u.pa || 0), ma = Math.max(0, u.ma || 0), stat = L.statOf(src) === 'magic' ? ma : pa, key = pa + '/' + ma + '/' + (u.armor || 0) + '/' + JSON.stringify(u.coefs || (u.mods && u.mods.coefs) || 0) + (sh ? '/' + sh.key : '');
    let m = resolved.get(src); if (!m) resolved.set(src, m = new Map());
    let r = m.get(key); if (!r) { r = fill(src, stat, undefined, ma); if (src.burstMa) r.burst = Math.max(1, Math.round(src.burstMa * ma)); if (sh) shape(u, r, sh); source.set(r, src); m.set(key, r); if (src.descT) r.desc = describe(u, r); }
    return comboFast(u, L.nw.shape(u, r));
  };
  // Void Lance: with enough Charge it needs no cast time
  const fastOf = new WeakMap(), comboFast = (u, A) => { if (!A.comboFast || !L.shadeCombo(u.shadeNow != null ? u.shadeNow : u.shade)) return A; let f = fastOf.get(A); if (!f) { f = Object.assign({}, A, { ct: 0 }); source.set(f, source.get(A) || A); fastOf.set(A, f); } return f; };
  // Numbers that are not a skill's (gear, passives, statuses) follow the holder's higher stat once it passes a typical level-1 unit's (refStat).
  L.mainStat = u => Math.max((u && u.pa) || 0, (u && u.ma) || 0);
  L.statusAmt = (u, k) => Math.max(1, Math.round(k * (L.mainStat(u) || LR().refStat)));
  // A passive's or item's trigger, with its amounts worked out for the wearer. { x, stat } is a share of Physical or Magic, { hp } a share of the wearer's
  // max HP; plain numbers (AP, mana, charges, turns) stay as written. Regeneration payloads are { pct } of the receiver's max HP.
  L.shareOf = (u, v) => v && typeof v === 'object' && (typeof v.x === 'number' || typeof v.hp === 'number')
    ? (n => Math.sign(n) * Math.max(1, Math.round(Math.abs(n))))(typeof v.x === 'number' ? v.x * ((u && (v.stat === 'magic' ? u.ma : u.pa)) || 0) : v.hp * ((u && u.hpMax) || 0)) : v;
  L.wornTrigger = function (u, spec) {
    const s = v => L.shareOf(u, v), o = JSON.parse(JSON.stringify(spec));
    if (o.if && o.if.damageAtLeast !== undefined) o.if.damageAtLeast = s(o.if.damageAtLeast);
    for (const e of o.effects || []) {
      for (const k of ['amount', 'flat', 'max']) if (e[k] !== undefined) e[k] = s(e[k]);
      if (e.type === 'applyStatus' && Array.isArray(e.payload) && e.status !== 'regen') e.payload = e.payload.map(s);
      if (e.type === 'armInterrupt') e.effects = L.wornTrigger(u, { effects: e.effects }).effects;
    }
    return o;
  };

  // ---- power from parts ----
  // The coefficient of one part for this unit: a monster may override the first part of a shared skill (classes.js traits.k; the natural Attack is 'attack').
  const coefOf = (u, A, p, i) => { const c = u && (u.coefs || (u.mods && u.mods.coefs)); if (c && i === 0) { const key = A.isAttack ? 'attack' : A.id; if (c[key] !== undefined) return c[key]; } return p.k; };
  L.rageMult = u => { const D = G().combatRules.statuses.rage; return D && u && u.st && u.st.rage > 0 ? 1 + D.paPerStack * L.stacks(u, 'rage') : 1; };
  L.partValues = (u, A) => partsOf(A).map((p, i) => { const k = coefOf(u, A, p, i), stat = p.stat === 'magic' ? u.ma || 0 : (u.pa || 0) * L.rageMult(u); return { part: p, k, stat, v: k * stat }; });
  L.base = (u, A) => u && A ? L.partValues(u, A).reduce((s, x) => s + x.v, 0) * (A.k === 'heal' ? L.pv.give(u) : 1) : 0;
  // Flat power a unit adds to this ability (passives and gear powerMods; 'unarmed' applies to fist attacks).
  L.powerBonus = function (u, A, aid) {
    let b = 0; const meleeR = G().combatRules.targeting.meleeRange, pm = u.mods ? u.mods.power : u.powerMods || {};
    for (const k in pm) {
      if (k === aid || k === '*' || (k === 'melee' && A.r <= meleeR) || (k === 'ranged' && A.r > meleeR)) b += pm[k];
      else if (k === 'unarmed' && u.wpn && u.wpn.family === 'fist' && L.usesWeapon(A)) b += pm[k];
    }
    return b;
  };
  // The shield an ability grants (wards: a buff or self skill with a shield): its parts, plus armor for physical wards.
  L.wardParts = (u, A) => {
    A = L.resolve(u, A);
    if (!A || !(A.k === 'buff' || A.k === 'self') || !A.fx || !A.fx.shield || !u) return null;
    const parts = L.partValues(u, A), physical = parts.length && parts.every(x => x.part.stat === 'physical');
    const base = parts.length ? parts.reduce((s, x) => s + x.v, 0) : A.fx.shield, sc = LR().wardArmorScale !== undefined ? LR().wardArmorScale : 0.2;
    const ar = physical ? (u.armor || 0) * sc : 0, total = Math.round(base + ar);
    return { base, parts, armor: ar, total };
  };
  L.wardBonus = (u, A) => { A = L.resolve(u, A); const w = L.wardParts(u, A); return w ? w.total - A.fx.shield : 0; };
  L.wardFx = (u, A) => { A = L.resolve(u, A); const w = L.wardParts(u, A), fx = w && w.total !== A.fx.shield ? Object.assign({}, A.fx, { shield: w.total }) : (A && A.fx); return L.pv.buffFx(u, A, fx); };

  // ---- percentage damage bonuses ----
  // Every conditional or per-point bonus on a damage skill is a share of that skill's damage (.25 = +25%). The shares add together.
  // e = { h target, amb from Vanish, chg Charge spent, echoed, pet Warder adjacent, exo statuses Exorcism removed, allies living units }
  L.pctBonus = function (u, A, e) {
    const h = e.h; let q = 0;
    if (A.echo && A.echo.p && e.echoed) q += A.echo.p;
    if (A.bloodied && A.bloodied.p && u.hp <= u.max * G().combatRules.resourceCosts.bloodiedThreshold) q += A.bloodied.p;
    if (A.spendCharge && A.spendCharge.dmgPer) q += (e.chg || 0) * A.spendCharge.dmgPer;
    if (A.shadeSpend) q += (u.shadeNow != null ? u.shadeNow : u.shade || 0) * A.shadeSpend.dmgPer;
    if (A.spendVerse) q += (u.verse || 0) * A.spendVerse.per;
    for (const k in A.bonusVsStatus || {}) if (h.st[k]) q += A.bonusVsStatus[k];
    for (const k in A.bonusPerStack || {}) q += A.bonusPerStack[k] * L.stacks(h, k);
    for (const k in A.bonusPerDot || {}) q += A.bonusPerDot[k] * L.dotCount(h, k);
    if (A.spendVolts && A.spendVolts.dmgPer) q += (e.chg || 0) * A.spendVolts.dmgPer;
    if (e.amb && A.bonusIfVanished) q += A.bonusIfVanished;
    if (A.rootedAim && !u.movedAny) q += A.rootedAim;
    if (A.bonusOnWild && e.wild) q += A.bonusOnWild;
    if (A.vsBarrier && !(h.st.shield > 0) && (h.totem || h.owner)) q += A.vsBarrier;
    if (u.st && L.weaponSkill(A)) { const S = G().combatRules.statuses; for (const k in S) if (S[k].weaponBonus && u.st[k] > 0) q += S[k].weaponBonus; }   // Dug In (this turn), Emplaced (while dug in)
    if (u.follows && u.owner && u.owner.order === 'flank' && e.flk) q += G().combatRules.warder.flankBonus;
    if (A.bonusIfPetAdjacent && e.pet) q += A.bonusIfPetAdjacent;
    if (A.spendKarma) q += A.spendKarma * (u.karma || 0);
    if (A.bonusPerNegative) q += A.bonusPerNegative * (e.negatives || 0);
    if (A.shieldScale) q += Math.floor((u.st.shield || 0) / A.shieldScale.every) * A.shieldScale.per;
    if (A.perDistinct) q += Math.min(A.perDistinct.max, A.perDistinct.per * Math.max(0, u.usedAb.size - 1));
    if (A.exorcism) q += A.exorcism.perStatus * (e.exo || 0);
    return q;
  };
  const pc = v => Math.round(v * 100) + '%';

  // ---- skill card numbers ----
  // Calculated output of a skill for a unit (armor and Resist of the target are not known, so they are left out).
  // u = anything with { pa, ma, wpn, armor, mods:{power} | powerMods }. Returns { kind, total, parts:[[label,n]], notes:[...], dots:[...] } or null for skills with no number.
  const partRows = (u, A) => L.partValues(u, A).map(x => [fmt(x.k) + ' x ' + L.statName(x.part.stat) + ' ' + Math.round(x.stat * 10) / 10 + (x.part.element ? ' ' + L.cap(x.part.element) : ''), Math.round(x.v * 10) / 10]);
  L.skillCalc = function (u, A, id) {
    if (!A || !u) return null;
    A = L.resolve(u, A);
    const out = { kind: null, total: 0, parts: [], notes: [], dots: [] };
    const R = G().combatRules, base = L.base(u, A);
    const dotOf = fx => { for (const k of ['poison', 'bleed', 'burn']) { const v = fx && fx[k]; if (Array.isArray(v)) { const per = v[1]; out.dots.push({ status: k, per, turns: v[0], total: v[0] * per }); } } };
    if (A.k === 'dmg' && L.hasPower(A)) {
      out.kind = 'dmg';
      const pb = L.powerBonus(u, A, id);
      out.parts = partRows(u, A); if (pb) out.parts.push(['gear and passives', pb]);
      out.total = Math.max(1, Math.round(base + pb));
      if (A.flank) out.notes.push('Flanking x' + R.damage.flankMultiplier + ', from stealth x' + R.damage.ambushMultiplier);
      if (A.shots) out.notes.push(A.shots + ' shots, each for this much');
      if (A.rimShare) out.notes.push(Math.round(out.total * A.rimShare) + ' on the hexes beside the target');
      if (A.quarryMult) out.notes.push('x' + A.quarryMult + ' against your Quarry');
      if (A.spendAim) out.notes.push('x' + (1 + (u.aim || 0) * A.spendAim.per) + ' from Aim: +' + Math.round(A.spendAim.per * 100) + '% a stack, all spent');
      if (A.echo && A.echo.p) out.notes.push('+' + pc(A.echo.p) + ' if you used another skill this turn');
      if (A.bloodied && A.bloodied.p) out.notes.push('+' + pc(A.bloodied.p) + ' while Bloodied');
      if (A.multIfAny) out.notes.push('x' + A.multIfAny.m + ' on a ' + A.multIfAny.keys.map(k => (R.statuses[k] || {}).label || k).join(' or ') + ' target');
      for (const k in A.bonusVsStatus || {}) out.notes.push('+' + pc(A.bonusVsStatus[k]) + ' against ' + ((R.statuses[k] || {}).label || k));
      if (A.flurry) out.notes.push(A.flurry + ' strikes, each for this much');
      if (A.vantage) out.notes.push('Vantage: +' + Math.round(R.vantage.per * 100) + '% per level above the target (up to +' + Math.round(R.vantage.max * 100) + '%)');
      if (A.execute) out.notes.push('+1% per 1% of HP the target is missing (up to +' + Math.round(A.execute * 100) + '%)');
      if (A.shadeSpend) out.notes.push('+' + pc(A.shadeSpend.dmgPer) + ' per Charge (spends it)');
      if (A.bonusPerNegative) out.notes.push('+' + pc(A.bonusPerNegative) + ' per negative status on the target');
      if (A.heightBonus) out.notes.push('+' + A.heightBonus + ' per level of height advantage');
      if (A.highGroundBonus) out.notes.push('+' + A.highGroundBonus + ' from high ground');
      if (A.rootedAim) out.notes.push('+' + pc(A.rootedAim) + ' if you have not moved');
      if (A.bonusIfMoved) out.notes.push('+' + A.bonusIfMoved + ' if you moved this turn');
      if (A.bonusIfVanished) out.notes.push('+' + pc(A.bonusIfVanished) + ' from stealth');
      if (A.bonusIfPetAdjacent) out.notes.push('+' + pc(A.bonusIfPetAdjacent) + ' if your summon is adjacent');
      if (A.bonusOnWild) out.notes.push('+' + pc(A.bonusOnWild) + ' against a foe standing in your Wilds');
      if (A.vsBarrier) out.notes.push('+' + pc(A.vsBarrier) + ' against a totem, summon or warded unit');
      if (A.spendCharge && A.spendCharge.dmgPer) out.notes.push('+' + pc(A.spendCharge.dmgPer) + ' per banked Charge (spends it)');
      if (A.spendVerse) out.notes.push('+' + pc(A.spendVerse.per) + ' per banked verse (spends them)');
      if (A.shieldScale) out.notes.push('+' + pc(A.shieldScale.per) + ' per ' + A.shieldScale.every + ' shield held');
      for (const k in A.bonusPerStack || {}) out.notes.push('+' + pc(A.bonusPerStack[k]) + ' per ' + ((R.statuses[k] || {}).label || k) + ' stack');
      for (const k in A.bonusPerDot || {}) out.notes.push('+' + pc(A.bonusPerDot[k]) + ' per ' + ((R.statuses[k] || {}).label || k) + ' on the target');
      if (A.spendVolts && A.spendVolts.dmgPer) out.notes.push('+' + pc(A.spendVolts.dmgPer) + ' per Storm Charge spent');
      if (A.exorcism) out.notes.push('+' + pc(A.exorcism.perStatus) + ' per status removed');
      if (A.spendKarma) out.notes.push('+' + pc(A.spendKarma) + ' per Karma (spends it)');
      if (A.behind) out.notes.push('Goes through: ' + pc(A.behind) + ' of the damage to whoever stands behind');
      if (A.pincer) out.notes.push('x' + A.pincer.mult + ' with an ally on the far side');
      if (A.perDistinct) out.notes.push('+' + pc(A.perDistinct.per) + ' per other skill used this turn');
      if (A.bonusFromOwnShield) out.notes.push('+1 per ' + A.bonusFromOwnShield + ' of your shield');
      if (A.area === 'chain') { const C = R.areaShapes && R.areaShapes.chain; if (C) out.notes.push('Chains to ' + C.extraTargets + ' more for ' + Math.round((A.chainShare || 1) * 100) + '% power each'); }
      else if (A.area) out.notes.push('Each target in the area takes this');
      if (A.ignore) out.notes.push('Ignores shield and Guard');
      dotOf(A.fx);
    } else if (A.k === 'heal' && L.hasPower(A)) {
      out.kind = 'heal'; out.parts = partRows(u, A);
      out.total = Math.round(base);
      if (A.lowHpBonus) out.notes.push('+' + A.lowHpBonus.p + ' on a target below ' + Math.round(A.lowHpBonus.pct * 100) + '% HP');
      if (A.echoNet) out.notes.push('Echoes at ' + Math.round(A.echoNet * 100) + '% to one ally at each linked totem');
      if (A.sanctify) out.notes.push('Overflow sanctifies the hex for ' + A.sanctify + ' turns');
      if (A.triage) out.notes.push('+' + Math.round(A.triage.per * 100) + '% per ' + Math.round(A.triage.every * 100) + '% of HP the target is missing, up to +' + Math.round(A.triage.cap * 100) + '%');
      if (A.consumeShield) out.notes.push('Spends up to ' + A.consumeShield + ' of your shield to heal that much more');
      if (A.area) out.notes.push('Each ally in the area is healed');
      if (A.fx && Array.isArray(A.fx.regen)) { const per = A.fx.regen[1]; out.dots.push({ status: 'regen', per, turns: A.fx.regen[0], total: A.fx.regen[0] * per }); }
    } else if ((A.k === 'buff' || A.k === 'self') && A.fx && A.fx.shield) {
      out.kind = 'shield';
      const w = L.wardParts(u, A);
      out.parts = w.parts.length ? partRows(u, A) : [['Skill', A.fx.shield]]; if (Math.round(w.armor)) out.parts.push(['armor', Math.round(w.armor * 10) / 10]);
      out.total = w.total;
      if (A.shieldCap) out.notes.push('Tops your shield up to at most ' + (A.shieldCap + L.wardBonus(u, A)));
      if (A.area) out.notes.push('Each ally in the area gains it');
      if (A.fx && Array.isArray(A.fx.regen)) { const per = A.fx.regen[1]; out.dots.push({ status: 'regen', per, turns: A.fx.regen[0], total: A.fx.regen[0] * per }); }
    } else if ((A.k === 'buff' || A.k === 'self') && A.fx && Array.isArray(A.fx.regen)) {
      out.kind = 'regen'; out.dots.push({ status: 'regen', per: A.fx.regen[1], turns: A.fx.regen[0], total: A.fx.regen[0] * A.fx.regen[1] });
    } else if (A.k === 'trap' && (L.hasPower(A) || A.fx)) {
      out.kind = 'dmg'; out.total = Math.round(base); out.parts = partRows(u, A); dotOf(A.fx);
      if (!L.hasPower(A)) return out.dots.length ? out : null;
    } else if (A.fx) { dotOf(A.fx); if (out.dots.length) out.kind = 'dot'; else return null; }
    else return null;
    return out;
  };
  // Plain-text version for tooltips and cards: { head, detail, extra }.
  L.skillCalcText = function (u, A, id) {
    const c = L.skillCalc(u, A, id);
    if (!c) { const src = A && (source.get(A) || A); return u && src && src.descT ? { head: '', detail: '', extra: [], says: L.resolve(u, src).desc } : null; }
    const word = { dmg: 'damage', heal: 'healing', shield: 'shield', regen: 'regeneration', dot: 'over time' }[c.kind];
    let head = c.kind === 'regen' || c.kind === 'dot' ? '' : c.total + ' ' + word;
    const dots = c.dots.map(d => (d.status === 'regen' ? d.per + ' HP/turn for ' : d.per + ' ' + d.status + '/turn for ') + d.turns + (d.turns === 1 ? ' turn' : ' turns') + ' (' + d.total + ' total)');
    if (dots.length) head += (head ? ', plus ' : '') + dots.join(', ');
    const bits = c.parts.map(p => p[0] + ' = ' + p[1]);
    const detail = bits.join(' + ');
    const src = source.get(A) || A, filled = src.descT ? L.resolve(u, src).desc : '', says = filled && (L.yourText(u, filled) || filled);
    return { head: head, detail: detail, extra: says ? c.notes.filter(n => n[0] !== '+') : c.notes, says: says };
  };

  // ---- defence ----
  // Blood Knight: extra armor / Resist (percent points) while at or below the bloodied HP threshold (passive fields bloodiedArmor, bloodiedRes).
  L.bloodiedDef = function (tgt, kind) {
    const v = kind === 'res' ? tgt.bldRes : tgt.bldArmor;
    return (v && tgt.hp <= tgt.max * G().combatRules.resourceCosts.bloodiedThreshold) ? v : 0;
  };
  // Resist against one element (null = untyped magic, general Resist only): general Resist, Warded, the element's bonus, the element's resist statuses. -50 to 60.
  L.resistPct = function (tgt, element) {
    let r = (tgt.res || 0) + L.bloodiedDef(tgt, 'res') + L.pv.guardRes(tgt); const S = SSR();
    if (tgt.st) for (const k in S) {
      if (S[k].resBonus && tgt.st[k] > 0) r += S[k].resBonus;
      if (element && S[k].resElement === element && tgt.st[k] > 0) r += S[k].resPerStack * L.stacks(tgt, k);
    }
    if (element) r += ((tgt.elemRes || {})[element] || 0) + L.rune.res(tgt, element);
    return Math.max(LR().resistFloor, Math.min(LR().mitigationCap, r));
  };
  // Armor against a physical part; blunt weapons shave armor first on Weapon parts.
  L.armorPct = function (att, tgt, weaponPart) {
    const ig = (weaponPart && att && att.wpn) ? (att.wpn.ignoreArmor || 0) : 0;
    let ar = (tgt.armor || 0) + L.bloodiedDef(tgt, 'armor') + L.pv.guardArmor(tgt); const S = SSR(); if (tgt.st) for (const k in S) if (S[k].armorBonus && tgt.st[k] > 0) ar += S[k].armorBonus * L.stacks(tgt, k);   // Stand Fast, Exposed (negative, per stack) and the like
    ar = Math.max(0, ar);
    return Math.min(LR().mitigationCap, ar * (1 - ig / 100));
  };
  // Percent one part loses against this target. 100 = immune; 200 = absorbed (the part heals instead).
  L.partPct = function (att, tgt, p) {
    if (p.element) {
      if ((tgt.absorb || []).includes(p.element) || L.rune.res(tgt, p.element) >= 100) return 200;
      if ((tgt.immune || []).includes(p.element)) return 100;
      return L.resistPct(tgt, p.element);
    }
    return p.stat === 'magic' ? L.resistPct(tgt, null) : L.nw && L.nw.weakOn(att, tgt) ? Math.min(0, L.armorPct(att, tgt, !!p.weapon)) : L.armorPct(att, tgt, !!p.weapon);
  };
  // Each part meets its own defence: the skill's percentage is the parts' percentages weighted by what each part contributes.
  L.mitigationBase = function (att, tgt, A) {
    if (!L.hasPower(A)) return L.armorPct(att, tgt, false); // flat physical damage (traps, pet bites)
    let vals = att ? L.partValues(att, A) : [], sum = vals.reduce((s, x) => s + x.v, 0);
    if (!(sum > 0)) { vals = partsOf(A).map(p => ({ part: p, v: p.k })); sum = vals.reduce((s, x) => s + x.v, 0); }
    return sum > 0 ? vals.reduce((s, x) => s + x.v * L.partPct(att, tgt, x.part), 0) / sum : 0;
  };
  // Armor or Resist cut for this hit. Pierce skills skip it.
  L.mitigationPct = function (att, tgt, A) {
    if (!A || A.ignore) return 0;
    const rr = (tgt.rangedReduce && (A.tags || []).includes('ranged')) ? tgt.rangedReduce : 0; // Wood Elf, Tower Shield: less damage from ranged attacks
    const base = L.mitigationBase(att, tgt, A), cut = L.pv.cut(tgt);   // cut: Shield Brother
    return (rr || cut) && base < 100 ? 100 - (100 - base) * (1 - rr / 100) * (1 - cut / 100) : base;
  };
  // Damage after a defence percentage: below zero means the target absorbs it and heals.
  L.applyPct = (dmg, pct) => {
    if (dmg <= 0 || !pct) return dmg;
    const out = Math.round(dmg * (1 - pct / 100));
    return pct > 0 && pct < 100 ? Math.max(LR().minHit, out) : out;
  };
  L.mitigate = (dmg, att, tgt, A) => L.applyPct(dmg, L.mitigationPct(att, tgt, A));
  // The word the log uses for a skill's defence.
  L.defLabel = A => { const ps = partsOf(A); const res = ps.filter(p => p.element || p.stat === 'magic').length; return !res ? 'Armor' : res === ps.length ? 'Resist' : 'Armor and Resist'; };
  // Damage over time is met by its element: Bleed by Armor, Poison and Burn by their Resist.
  const DOT_PART = { bleed: { stat: 'physical' }, poison: { stat: 'magic', element: 'poison' }, burn: { stat: 'magic', element: 'fire' } };
  L.dotDefence = (tgt, kind, amt) => { const p = DOT_PART[kind]; return p ? L.applyPct(amt, L.partPct(null, tgt, p)) : amt; };
  // Crit chance in percent for this hit (0 for non-damage). `flanked` = flank or ambush.
  L.critChance = function (att, A, flanked) {
    if (!att || !A || A.k !== 'dmg') return 0;
    const R = LR(); let c = att.crit || 0;
    if (L.usesWeapon(A)) { c += (att.wpn.crit || 0) + (flanked ? (att.wpn.critFlank || 0) : 0); }
    else c += R.baseSpellCrit;
    const S = SSR(); if (att.st) for (const k in S) if (S[k].critDelta && att.st[k] > 0) c += S[k].critDelta;   // Blind
    if (att.aim > 0 && L.weaponSkill(A)) c += att.aim * G().combatRules.aim.crit;
    c += L.pv.crit(att); if (L.pv.sureCrit(att, A)) return 100;
    if (L.focused(att, A)) return 100;                                                                          // Focus ignores the cap
    return Math.max(0, Math.min(R.critCap, c));
  };
  // Focus: the next shot (a Weapon hit with a ranged weapon) is a sure crit, and that crit uses it up.
  L.focused = (u, A) => !!(u && u.st && u.st.focus > 0 && u.wpn && u.wpn.ranged && L.usesWeapon(A));
  // Aim (Marksman): gained by Steady Aim, lost on a Move or a dash. The third stack grants Focus.
  L.aimGain = u => { const R = G().combatRules.aim, was = u.aim || 0; u.aim = Math.min(R.max, was + 1); if (u.aim === R.max && was < R.max) { u.st.focus = Math.max(u.st.focus || 0, R.focusTurns); return true; } return false; };
  L.aimMult = (u, A) => (A && A.spendAim && u ? 1 + (u.aim || 0) * A.spendAim.per : 1) * L.nw.skyMult(u, A);
  // Quarry (Tracker): the hunter's statuses on its Quarry last a turn longer.
  L.quarryStretch = (src, t, k, v) => { if (!src || !t || src.quarry !== t || !(t.st.quarry > 0) || k === 'quarry') return v; const D = SSR()[k] || {}; if (Array.isArray(v)) return k === 'regen' ? v : [v[0] + 1, v[1]]; return D.negative && typeof v === 'number' ? v + 1 : v; };
  // A splash may hit its centre harder than the hexes beside it (Volley).
  L.areaShare = (A, f, ctr) => A && A.coreShare && ctr && (f.size > 1 || (f.x === ctr.x && f.y === ctr.y)) ? A.coreShare : A && A.rimShare && ctr && !(f.size > 1) && !(f.x === ctr.x && f.y === ctr.y) ? A.rimShare : 1;
  // Multiplier of a critical hit; Feral raises it (and is spent by that crit).
  L.critMult = u => { let m = LR().critMultiplier; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].critMultiplier && u.st[k] > 0) m = Math.max(m, S[k].critMultiplier); return m; };
  L.spendCritStatus = u => { const S = SSR(); if (u && u.st) for (const k in S) if (S[k].critMultiplier) u.st[k] = 0; };
  // Parry: a damaging hit from an adjacent attacker with a melee skill or a melee weapon.
  L.meleeHit = (att, A, d) => !!(att && A && A.k === 'dmg' && d === 1 && (A.r <= 1 || (L.usesWeapon(A) && L.meleeWeapon(att.wpn))));
  L.canRiposte = (u, t) => !!(u && u.hp > 0 && u.attackId && !(t && L.fears(u, t)) && !['stun', 'mez', 'dontAct', 'charm', 'confused', 'suppressed'].some(k => u.st[k] > 0));
  // Triage (Salve): the heal grows with the share of HP the target is missing.
  L.triageMult = (A, t) => { const T = A && A.triage; if (!T || !t || !t.max) return 1; return 1 + Math.min(T.cap, Math.floor((1 - t.hp / t.max) / T.every + 1e-9) * T.per); };

  // ---- falls and collisions: a share of the victim's max HP ----
  L.fallDmg = (t, n) => { const F = G().combatRules.forced; return n > 0 && !(t && t.st && t.st.featherfall > 0) ? Math.max(1, Math.round(((t && t.max) || LR().refHp) * (n * F.fallPct + F.fallStepPct * n * (n - 1) / 2) / 100)) : 0; };
  L.collisionDmg = t => Math.max(1, Math.round(((t && t.max) || LR().refHp) * G().combatRules.forced.collisionPct / 100));

  // ---- mana ----
  L.manaCost = (A, u) => (!A || A.isAttack || L.freeCast(u, A) || (A.emplace && L.emplaced(u)) || (u && u.bless > 0 && A.k === 'heal')) ? 0 : Math.max(0, (A.m !== undefined ? A.m : (A.c || 0) * LR().mana.costPerAP) + (A.mAdd && u && u.manaMax ? Math.round(u.manaMax * A.mAdd / 100) : 0) - (A.mix && u && u.lastMix && u.lastMix !== A.mix.join() && L.pv.has(u, 'practiced_mixer') ? 1 : 0));   // Practiced Mixer: a mixture unlike the last one
  // Cleric: Smite and Holy Nova bank a Blessing; the next heal spends one instead of mana. Call once per cast, after paying.
  L.blessingStep = (u, A) => {
    if (A.k === 'heal' && u.bless > 0 && L.manaCost(A) > 0) u.bless--;
    if (A.blessing) u.bless = Math.min(G().combatRules.blessing.max, (u.bless || 0) + A.blessing);
  };
  // Cleric: sanctified ground. One cast makes one patch (several hexes); a caster keeps combatRules.holyGround.patches of them.
  L.sanctify = (ground, owner, tiles, A, turns, patch) => {
    const H = A.holy || {};
    for (const [x, y] of tiles) {
      for (let i = ground.length - 1; i >= 0; i--) if (ground[i].owner === owner && ground[i].x === x && ground[i].y === y) ground.splice(i, 1);
      ground.push({ x, y, team: owner.baseTeam, owner, turns, patch, regen: H.regen === undefined ? 1 : H.regen, dmg: H.dmg || 1, fx: A.groundFx || null, startOnly: A.groundStartOnly || 0 });
    }
    const mine = [...new Set(ground.filter(g => g.owner === owner).map(g => g.patch))];
    while (mine.length > G().combatRules.holyGround.patches) { const old = mine.shift(); for (let i = ground.length - 1; i >= 0; i--) if (ground[i].owner === owner && ground[i].patch === old) ground.splice(i, 1); }
  };
  // ---- Ranger Wilds (thorn, burn) and Warden terrain (briar, vine): visible hexes that work against the other side ----
  // An entry is { x, y, team, owner, kind, turns, burn, bleed, pow, lash, caught }. The env both engines pass:
  // { wilds, turn, apply(t, fx, owner, ab), strike(owner, t, power, element, label), shield(t, n), say(text) }
  const WR = () => G().combatRules.wilds;
  const wardenGround = e => e.kind === 'briar' || e.kind === 'vine';
  L.wildLay = (wilds, owner, tiles, A) => {
    const W = A.wild, caught = new Set();
    for (const [x, y] of tiles) {
      for (let i = wilds.length - 1; i >= 0; i--) if (wilds[i].owner === owner && wilds[i].x === x && wilds[i].y === y) wilds.splice(i, 1);
      wilds.push({ x, y, team: owner.baseTeam, owner, turns: W.turns, kind: W.kind, burn: W.burn || 0, bleed: W.bleed || 0, pow: W.kind === 'briar' ? Math.max(1, Math.round(L.base(owner, A))) : 0, lash: W.lash || 0, caught });
    }
  };
  L.wildsAt = (wilds, x, y) => wilds.filter(e => e.x === x && e.y === y);
  L.wildCost = (wilds, x, y, u) => wilds.some(e => e.kind === 'thorn' && e.x === x && e.y === y) ? WR().thornCost : 0;
  L.onWilds = (wilds, u, t) => wilds.some(e => (e.kind === 'thorn' || e.kind === 'burn') && e.x === t.x && e.y === t.y && e.team === u.baseTeam);
  const wildBite = (env, e, m) => {
    if (e.kind === 'thorn') env.apply(m, { bleed: [WR().bleedTurns, Math.max(1, e.bleed)] }, e.owner, 'hail_of_thorns');
    else if (e.kind === 'burn') env.apply(m, { burn: [WR().burnTurns, Math.max(1, e.burn)] }, e.owner, 'call_of_flame');
  };
  const grow = (env, e, m) => { if (!(m.st.thorns > 0)) { m.thornsEl = 'nature'; env.apply(m, { thorns: WR().thornsTurns }, e.owner, 'briar_bloom'); } };
  // A unit steps (or is shoved: forced) onto a hex. Thorn and burn bite once a turn when walked through; a shove always bites.
  L.wildEnter = (env, m, forced) => {
    if (m.hp <= 0 || m.totem) return;
    for (const e of L.wildsAt(env.wilds, m.x, m.y)) {
      if (m.hp <= 0) break;
      if (e.team === m.baseTeam && wardenGround(e)) { if (e.kind === 'briar') grow(env, e, m); continue; } // Warden ground arms friends; other ground bites anyone
      const key = env.turn + ':' + e.kind, seen = m.wildSeen || (m.wildSeen = new Set());
      if (e.kind === 'thorn' || e.kind === 'burn') { if (!forced && seen.has(key)) continue; seen.add(key); wildBite(env, e, m); }
      else if (e.kind === 'briar') { env.say(m.n + ' is torn by briars'); env.strike(e.owner, m, e.pow, 'nature', 'briar_bloom'); if (m.hp > 0) env.apply(m, { slow: 1 }, e.owner, 'briar_bloom'); }
      else if (forced && !e.caught.has(m)) { e.caught.add(m); env.apply(m, { root: 2 }, e.owner, 'lashing_vines'); }
    }
  };
  // The start of a turn on a hex: foes are bitten (vines Root, once each a cast); friends on Warden ground grow Thorns, the Warden a stack and a shield.
  L.wildTurnStart = (env, u) => {
    if (u.hp <= 0 || u.totem) return;
    let own = null;
    for (const e of L.wildsAt(env.wilds, u.x, u.y)) {
      if (u.hp <= 0) break;
      if (e.team === u.baseTeam && wardenGround(e)) { if (e.owner === u) own = e; else grow(env, e, u); continue; }
      if (e.kind === 'thorn' || e.kind === 'burn') { (u.wildSeen || (u.wildSeen = new Set())).add(env.turn + ':' + e.kind); wildBite(env, e, u); }
      else if (e.kind === 'vine' && !e.caught.has(u)) { e.caught.add(u); env.apply(u, { root: 2 }, e.owner, 'lashing_vines'); }
    }
    if (own && u.hp > 0) { u.thornsEl = 'nature'; env.apply(u, { thorns: WR().thornsTurns }, u, 'briar_bloom'); env.shield(u, Math.max(1, Math.round(WR().shield * (u.pa || 0)))); }
  };
  const light = (e, owner, burn) => { e.kind = 'burn'; e.owner = owner; e.team = owner.baseTeam; e.turns = WR().spreadTurns; e.burn = burn; e.pow = 0; e.lash = 0; };
  // At the start of its owner's turn, fire creeps one hex along any thorns beside it.
  L.wildSpread = (wilds, owner, nbrs) => {
    const lit = wilds.filter(e => e.owner === owner && e.kind === 'burn'); if (!lit.length) return 0;
    const next = [];
    for (const t of wilds) if (t.kind === 'thorn' || t.kind === 'briar') { const l = lit.find(l => nbrs(l.x, l.y).some(([x, y]) => x === t.x && y === t.y)); if (l) next.push([t, l.burn]); }
    for (const [t, b] of next) light(t, owner, b);
    return next.length;
  };
  L.thornsNear = (wilds, u, R, dist) => wilds.filter(e => (e.kind === 'thorn' || e.kind === 'briar') && dist(u, e) <= R);
  L.wildfire = (wilds, owner, A, dist) => { const due = L.thornsNear(wilds, owner, A.igniteR, dist); for (const e of due) light(e, owner, A.wild.burn); return due; };
  L.strangleFoes = (wilds, u, units) => units.filter(f => f.hp > 0 && f.team !== u.team && f.st.root > 0 && wilds.some(e => e.owner === u && wardenGround(e) && e.x === f.x && e.y === f.y));
  L.strangleGrow = (wilds, u) => { if (L.pv.env) for (const w of L.pv.env.walls()) if (w.live && w.owner === u) w.turns++; for (const e of wilds) if (e.owner === u && wardenGround(e)) e.turns++; };
  // Lashing Vines: when the Warden hits with Attack or Knotted Blow, every one of its vine hexes within reach of the foe whips it, each a separate lash.
  L.vineLashers = (wilds, u, t, A, dist) => { if (!A || !(A.isAttack || A.id === 'knotted_fist') || !dist) return []; const R = WR().vineLashRange || 3;
    return wilds.filter(e => e.owner === u && e.kind === 'vine' && e.lash > 0 && dist(e, t) <= R).sort((a, b) => dist(a, t) - dist(b, t)); };
  // One lash, before Resist: a share of the Warden's own Physical and Magic (user, 2026-12-26), not of the hit after armor, which left it at about 1.
  L.lashPower = (u, e) => Math.max(1, Math.round(e.lash * WR().lashK * (u.pa + u.ma)));
  L.vineLash = (wilds, u, t, A, dist) => L.vineLashers(wilds, u, t, A, dist).reduce((s, e) => s + L.lashPower(u, e), 0); // all of them together (for the AI's valuation)
  // Vine Lash: a free hex of the Warden's own ground beside both of them, when the hauled foe did not land on it.
  L.ontoWild = (wilds, u, t, nbrs, free) => { const mine = (x, y) => wilds.some(e => e.owner === u && wardenGround(e) && e.x === x && e.y === y);
    if (mine(t.x, t.y)) return null; const by = nbrs(u.x, u.y); return nbrs(t.x, t.y).find(([x, y]) => mine(x, y) && free(x, y) && by.some(([a, b]) => a === x && b === y)) || null; };
  // ---- Spellbow: what a spell-arrow does around the foe it hits ----
  L.sprayTiles = (A, u, t, inb) => {
    const S = A.spray, SH = window.GAME_SHAPES; if (!S || !t) return [];
    const out = [[t.x, t.y]], c = SH.toCube(t.x, t.y), add = k => { const d = SH.DIRS[(k + 6) % 6], p = SH.fromCube(c.q + d[0], c.r + d[1]), x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y; if (inb(x, y)) out.push([x, y]); };
    if (S.shape === 'ring') for (let k = 0; k < 6; k++) add(k);
    else if (S.shape === 'cone') { const d = SH.dirIndex(u, t); add(d - 1); add(d); add(d + 1); }
    return out;
  };
  // The ring and cone catch whoever stands there, own side included (not the archer or a gate); the chain only jumps between foes.
  // a chain's targets: nearest first, ties by place, so both engines pick the same (their unit lists' order differs)
  L.sprayHits = (A, u, t, units, dist, inb) => {
    const S = A.spray; if (!S || !t) return [];
    const foes = units.filter(f => S.shape === 'chain' ? f.team !== u.team : f !== u && !f.gate);
    if (S.shape === 'chain') return (t.hp > 0 ? [[t, 1]] : []).concat(foes.filter(f => f !== t && f.hp > 0 && dist(f, t) <= S.range).sort((a, b) => dist(a, t) - dist(b, t) || a.y - b.y || a.x - b.x).slice(0, S.shares.length).map((f, i) => [f, S.shares[i]]));
    const tiles = new Set(L.sprayTiles(A, u, t, inb).map(([x, y]) => x + ',' + y));
    return foes.filter(f => f.hp > 0 && tiles.has(f.x + ',' + f.y)).map(f => [f, 1]);
  };
  L.sprayAbility = A => { const el = A.spray.parts[0].element; return { id: A.id, n: A.n, k: 'dmg', r: A.r, parts: A.spray.parts, tags: ['damage', 'area', el, 'spell', 'magic'] }; };
  // ---- Siegebreaker: emplacement ----
  L.emplaced = u => !!(u && u.st && u.st.emplaced > 0);
  L.dig = u => { if (L.emplaced(u)) { u.st.emplaced = 0; u.st.entrench = 0; return false; } u.st.emplaced = 1; u.st.entrench = 1; u.empAt = u.x + ',' + u.y; return true; };
  L.empCheck = u => { if (!L.emplaced(u) || u.empAt === u.x + ',' + u.y) return false; u.st.emplaced = 0; u.st.entrench = 0; return true; };
  // ---- line of fire (design/line_of_fire.md): is this a shot the ground can stop, and how high may it arc?
  // Returns null for anything terrain never stops (melee, leaps and charges, areas that fall from above, minds and powers that need no path),
  // else the arc it may take in levels (0 = flat). `shot` on an ability: 'bolt' a straight spell, 'thrown', 'bow', 'aimed' (a burst sent by the weapon).
  const ARC = { bow: 4, javelin: 1 }, FIXED = { bolt: 0, thrown: 1, bow: 4, lob: null };
  L.shot = (u, A) => {
    if (!A || (A.k !== 'dmg' && A.k !== 'debuff')) return null;
    const tags = A.tags || [], line = A.area === 'line';
    if (tags.includes('dash')) return null;
    if (FIXED[A.shot] !== undefined) return FIXED[A.shot];
    const byWeapon = A.wr || A.isAttack || (tags.includes('ranged') && L.usesWeapon(A));
    if (!byWeapon) return null;
    if (A.area && !line && A.area !== 'chain' && A.shot !== 'aimed') return null;
    const w = (u && u.wpn) || null;
    if (!w || w.family === 'natural') return tags.includes('ranged') && (A.r || 1) > 1 ? 1 : null; // a creature's own spit or bolt
    if (!(w.ranged || w.spell)) return null;
    return line ? 0 : ARC[w.family] || 0;
  };
  // ---- friendly fire (design/friendly_fire.md): a harmful area strikes everyone in it, the caster too when it is aimed over them.
  // Chains pick their targets, and a skill that only finds a status (Judgement Day) stays on foes.
  L.friendly = A => !!A && (A.k === 'dmg' || A.k === 'debuff') && !!A.area && A.area !== 'chain' && !A.onlyStatus && !A.oneSide;   // oneSide: a song (user, 2026-12-23) reaches only the side it is meant for
  L.empRange = (u, A) => (L.emplaced(u) && A && (A.isAttack || L.weaponSkill(A)) ? 1 : 0) + L.pv.reach(u, A);
  const wider = new WeakMap();
  L.siegeA = (u, A) => { A = L.pv.finisher(u, A); if (!A || !A.siegeRaze || !L.emplaced(u)) return A; let w = wider.get(A); if (!w) wider.set(A, w = Object.assign({}, A, { radius: (A.radius || 1) + 1 })); return w; };
  // An emplaced Bombardment clears the other side's walls and ground effects from the hexes it covers. Returns how many.
  L.raze = (lists, u, tiles) => { let n = 0; for (const list of lists) for (let i = list.length - 1; i >= 0; i--) { const e = list[i], team = e.owner ? e.owner.baseTeam : e.team; if (team !== u.baseTeam && tiles.has(e.x + ',' + e.y)) { list.splice(i, 1); n++; } } return n; };
  // ---- Beastlord: the Warder and its orders ----
  L.warderGuard = (units, t, dist) => t.order === 'guard' ? units.find(s => s.owner === t && s.follows && s.hp > 0 && dist(s, t) === 1) || null : null;
  L.biteHeal = o => o && o.hp > 0 && o.hp < o.max / 2 ? Math.max(1, Math.round(G().combatRules.warder.biteHeal * (o.pa || 0))) : 0;
  // Where the Warder goes and whom it bites. env = { owner, foes (those it can see), tiles [{x,y}] it can stand on (its own included), dist, flankAt(tile, foe) }
  L.warderPlan = (env, pet) => {
    const { owner: o, foes, tiles, dist } = env, order = o.order || 'hunt';
    if (!foes.length || !tiles.length) return null;
    const nearest = p => foes.slice().sort((a, b) => dist(a, p) - dist(b, p) || a.hp - b.hp)[0];
    let spots = tiles, pool;
    if (order === 'guard') { const by = tiles.filter(p => dist(p, o) === 1); if (!by.length) { const p = tiles.slice().sort((a, b) => dist(a, o) - dist(b, o))[0]; return { x: p.x, y: p.y, t: foes.find(f => dist(f, p) === 1 && dist(f, o) === 1) || null }; } spots = by; pool = foes.filter(f => dist(f, o) === 1); if (!pool.length) pool = [nearest(o)]; }
    else if (order === 'flank') pool = [foes.slice().sort((a, b) => a.hp - b.hp || dist(a, pet) - dist(b, pet))[0]];
    else pool = [o.lastHit && foes.includes(o.lastHit) ? o.lastHit : nearest(pet)];
    let best = null, bv = -1e9;
    for (const t of pool) for (const p of spots) {
      const adj = dist(p, t) === 1; let v = (adj ? 1000 : 0) - dist(p, t) * 10 - dist(p, pet);
      if (adj && env.flankAt(p, t)) v += 100;
      if (order === 'flank' && foes.filter(f => dist(f, p) === 1).length > 1) v -= 500;
      if (v > bv) { bv = v; best = { x: p.x, y: p.y, t }; }
    }
    const here = best && dist(best, best.t) === 1 ? best.t : order === 'guard' ? foes.find(f => dist(f, best) === 1 && dist(f, o) === 1) : foes.filter(f => dist(f, best) === 1).sort((a, b) => a.hp - b.hp)[0];
    return { x: best.x, y: best.y, t: here || null };
  };
  // An order's own act (user, 2026-12-19): where the Warder goes now, whom it bites now, the shield it gains. Each engine carries it out.
  L.orderNow = (env, pet, order) => { const W = G().combatRules.warder, o = env.owner, k0 = o.order; o.order = order; const P = L.warderPlan(env, pet); o.order = k0;
    const out = { x: pet.x, y: pet.y, bite: null, bitePow: 0, shield: 0 };
    if (P) { out.x = P.x; out.y = P.y; }
    if (order === 'hunt' && P && P.t && env.dist({ x: out.x, y: out.y }, P.t) === 1) { out.bite = P.t; out.bitePow = Math.max(1, Math.round(L.base(pet, L.resolve(pet, G().abilities.spirit_bite)) * W.huntBite)); }
    if (order === 'guard') out.shield = Math.max(0, Math.round(pet.max * W.guardShield) - (pet.st.shield || 0));   // tops up to the cap, never stacks past it
    return out; };
  // The strongest patch under a unit: ally = true for its owner's side, false for the other.
  L.groundUnder = (ground, u, ally) => ground.filter(g => g.x === u.x && g.y === u.y && (g.team === u.team) === ally).sort((a, b) => ally ? b.regen - a.regen : b.dmg - a.dmg)[0] || null;
  L.totemName = k => ({ ward: 'Ward Totem', flame: 'Flame Totem', tide: 'Tide Totem' })[k];
  L.holyDmg = (g, f) => Math.max(1, Math.round(L.applyPct(g.dmg, L.mitigationPct(g.owner, f, { k: 'dmg', parts: [{ stat: 'magic', k: 1, element: 'holy' }] }))));
  // Shaman totems. Auras of one kind do not stack.
  const inAura = (t, u, dist) => dist(t, u) <= G().combatRules.totems.radius;
  L.totemAura = (totems, u, kind, ally, dist) => totems.concat(L.pv.walkers()).filter(t => t.hp > 0 && t.totem === kind && (t.baseTeam === u.team) === ally && inAura(t, u, dist)).sort((a, b) => (b.pulse || 0) - (a.pulse || 0))[0] || null;
  L.totemMult = (totems, u, dist) => u && L.pv.walks(totems) && L.totemAura(totems, u, 'flame', true, dist) ? 1 + G().combatRules.totems.flameDmg : 1;
  // A new totem beyond the cap removes the caster's oldest.
  L.totemTrim = (totems, owner) => { const mine = totems.filter(t => t.owner === owner && L.nw.isAura(t)); while (mine.length > G().combatRules.totems.max) { const t = mine.shift(); t.hp = 0; totems.splice(totems.indexOf(t), 1); } };
  // The totem network: the caster's totems joined by links to any totem whose aura holds the target.
  L.totemNet = (totems, owner, target, dist) => {
    const R = G().combatRules.totems, mine = totems.filter(t => t.owner === owner && t.hp > 0 && L.nw.isAura(t)), start = mine.filter(t => inAura(t, target, dist)), net = start.slice();
    for (let i = 0; i < net.length; i++) for (const t of mine) if (!net.includes(t) && dist(t, net[i]) <= R.link) net.push(t);
    return { start: start[0] || null, linked: start.length ? net.filter(t => t !== start[0]) : [] };
  };
  // Who an echoed heal or ward reaches: one ally per linked totem, the neediest (heal) or least shielded (ward). Nobody twice, never the first target.
  L.echoTargets = (totems, owner, target, allies, dist, ward) => {
    const out = [];
    for (const t of L.totemNet(totems, owner, target, dist).linked) {
      const best = allies.filter(f => f !== target && !out.includes(f) && f.hp > 0 && inAura(t, f, dist) && (ward || f.hp < f.max))
        .sort((a, b) => ward ? (a.st.shield || 0) - (b.st.shield || 0) : (b.max - b.hp) - (a.max - a.hp))[0];
      if (best) out.push(best);
    }
    return out;
  };
  // Why the unit's equipment does not allow this skill, or '' when it does. A skill's  needs: [families or 'shield']  is met by any one of them
  // (bare hands count as 'fist'; creatures with natural weapons are exempt). Ranged weapon skills also need a ranged weapon (wn: 1 exempts).
  const NEED_WORD = { fist: 'fist weapons or bare hands', shield: 'a shield', bow: 'a bow', crossbow: 'a crossbow' };
  L.weaponBlocked = (u, A) => {
    const w = u && u.wpn; if (!A || !w) return '';
    if (A.needs && A.needs.includes('melee') && !L.meleeWeapon(w) && !A.needs.includes(w.family)) return A.needs.includes('javelin') ? 'Needs a melee weapon or a javelin.' : 'Needs a melee weapon.';
    if (A.needs && !A.needs.includes('melee') && w.family !== 'natural' && !A.needs.some(n => n === 'shield' ? u.shield : w.family === n)) return 'Needs ' + (A.needsSay || A.needs.map(n => NEED_WORD[n] || 'a ' + n).join(' or ')) + '.';
    if (L.weaponSkill(A) && !L.isSpell(A) && ((source.get(A) || A).tags || []).includes('ranged') && !A.wn && !w.ranged && w.family !== 'natural') return 'Needs a ranged weapon.';
    return '';
  };

  // ---- Dizzy, doctrines (Warlord), Zone of Control (Bulwark) and the far side of a foe (Pincer): shared by both engines ----
  L.meleeWeapon = w => !!w && !w.ranged && !w.spell && !w.magic;
  L.costDelta = (u, A) => { let d = 0; const S = SSR(); if (u && u.st && A && (A.isAttack || (A.tags || []).includes('weapon'))) for (const k in S) if (S[k].weaponCostDelta && u.st[k] > 0) d += S[k].weaponCostDelta;
    if (u && u.st && A && L.isSpell(A)) for (const k in S) if (S[k].spellCostDelta && u.st[k] > 0) d += S[k].spellCostDelta;   // Nulled (Null Ground)
    if (u && A && (A.k === 'move' || (A.tags || []).includes('dash')) && L.bound(u, 'curfew')) d += G().combatRules.laws.dashCost;   // Curfew
    if (u && A && A.comboFast && L.shadeCombo(u.shadeNow != null ? u.shadeNow : u.shade)) d -= 1;   // Void Lance with 3 or more Charge (user, 2026-12-27)
    return d; };
  L.cooldownsFrozen = u => { const S = SSR(); return !!(u && u.st) && Object.keys(S).some(k => S[k].freezeCooldowns && u.st[k] > 0); };
  // One doctrine per team: the one declared last by a Warlord still standing. Allies beside their side's banner ignore the drawback.
  L.syncDoctrines = (units, banners, dist) => {
    const list = G().combatRules.doctrines || [], lead = {};
    for (const u of units) if (u.hp > 0 && u.doctrine && (!lead[u.baseTeam] || u.doctrineSeq > lead[u.baseTeam].doctrineSeq)) lead[u.baseTeam] = u;
    for (const m of units) {
      if (m.hp <= 0) continue;
      const l = lead[m.baseTeam], beside = (banners || []).some(b => b.team === m.baseTeam && dist(b, m) <= 1);
      for (const k of list) { const on = !!l && l.doctrine === k; m.st['doc_' + k] = on ? 1 : 0; m.st['doc_' + k + '_cost'] = on && !beside ? 1 : 0; }
    }
  };
  // Foes of the mover whose zone it is leaving when it steps off `from`: Hold the Line, or standing in their side's Phalanx Wall.
  // Needs a melee weapon and a unit able to act; the weapon's range is the zone's reach. One Opportunity Strike per foe per round.
  // Hold the Line (its `lockdown`) also works with a javelin, out to the javelin's range (user, 2026-12-25).
  L.zoneWeapon = (z, held) => L.meleeWeapon(z.wpn) || (!!held && !!z.wpn && z.wpn.family === 'javelin');
  // Nobody strikes at a mover they cannot see (user, 2027-01-01): Vanished, unless Marked, or this one's contract.
  L.zoneStrikers = (mover, from, units, dist, walls, round) => units.filter(z => z.hp > 0 && z.team !== mover.team
    && (z.st.holdline > 0 || z.st.stance_riposte > 0 || (walls || []).some(w => w.team === z.baseTeam && w.x === z.x && w.y === z.y))
    && L.zoneWeapon(z, z.st.holdline > 0 && z.st.lockdown > 0) && !L.fears(z, mover) && !(L.pv.env && mover.st && mover.st.vanish > 0 && L.pv.env.hidden(mover, z)) && !(z.st.suppressed > 0) && !L.pv.has(mover, 'light_feet') && !(z.st.stun > 0 || z.st.dontAct > 0 || z.st.mez > 0 || z.st.charm > 0)
    && dist(z, from) <= (z.wpn.r || 1) && !(z.zoneHit && z.zoneHit.get(mover) === round));
  L.zoneMark = (z, mover, round) => { (z.zoneHit || (z.zoneHit = new Map())).set(mover, round); };
  // Walls and banners are board objects { x, y, team, owner, turns }. A wall stops only the other side's movement (shots and spells pass over).
  L.wallBlocks = (walls, x, y, team) => !!walls && walls.some(w => w.x === x && w.y === y && w.team !== team);
  L.fieldTick = (list, owner) => { for (let i = list.length - 1; i >= 0; i--) if (list[i].owner === owner && --list[i].turns <= 0) list.splice(i, 1); };
  L.fieldDrop = (list, owner) => { for (let i = list.length - 1; i >= 0; i--) if (list[i].owner === owner) list.splice(i, 1); };
  // Command Strike: the closest ally within range that has no Orders yet.
  L.orderTarget = (u, units, dist, range) => units.filter(f => f !== u && f.hp > 0 && f.team === u.team && !(f.st.orders > 0) && dist(f, u) <= range).sort((a, b) => dist(a, u) - dist(b, u))[0] || null;
  // Pincer: an ally of the attacker stands on the far side of the target.
  L.pincered = (u, t, units) => { if (!t) return false; const f = L.farSide(u, t); return units.some(a => a !== u && a.hp > 0 && a.team === u.team && a.x === f.x && a.y === f.y); };
  L.farSide = (att, tgt) => { const SH = window.GAME_SHAPES, d = SH.DIRS[SH.dirIndex(att, tgt)], c = SH.toCube(tgt.x, tgt.y); return SH.fromCube(c.q + d[0], c.r + d[1]); };

  // ---- Monk: Flow. An opener builds 1 if it differs from the last opener this turn; a finisher spends it all. ----
  // Flow lasts from turn to turn until a foe's blow costs the unit HP (user, 2026-12-22): L.flowBreak. A new turn may open with any opener.
  L.flowReset = u => { u.lastOpener = null; };
  L.flowBreak = u => { u.flow = 0; u.fistEl = null; };
  L.flowStep = (u, A) => { if (!A) return; if (L.pv.has(u, 'spellfist') && L.isSpell(A) && !A.finisher) { if (!A.opener) u.flow = Math.min(G().combatRules.flow.max, (u.flow || 0) + 1); const e = L.pv.elementOf(A); if (e) u.fistEl = e; } if (A.finisher) { u.flow = 0; u.fistEl = null; } else if (A.opener) { if (u.lastOpener !== A.id) u.flow = Math.min(G().combatRules.flow.max, (u.flow || 0) + 1); u.lastOpener = A.id; } };
  // ---- Rogue: coatings. env = { apply(t, fx), cancel(t) }; foes = those the weapon skill hit. One charge a skill; doubled from Vanish. ----
  L.coatSet = (u, A) => { u.coat = A.coat; u.coatN = G().combatRules.coatings.hits; u.coatDot = A.coatDot || 0; };
  L.coatStrike = (env, u, A, foes, hidden) => {
    if (!(u.coatN > 0) || !A || A.k !== 'dmg' || !L.usesWeapon(A) || !foes.length) return;
    const C = G().combatRules.coatings, m = hidden ? C.vanishMult : 1;
    for (const t of foes) {
      if (t.hp <= 0 || t.totem) continue;
      if (u.coat === 'poison') env.apply(t, { poison: [C.poisonTurns, Math.max(1, u.coatDot || 1) * m], sickened: C.sickened });
      else if (u.coat === 'sap') { const n = Math.min(t.mana || 0, C.mana * m); if (n > 0) { t.mana -= n; if (u.manaMax) u.mana = Math.min(u.manaMax, u.mana + Math.floor(n * C.manaShare)); } }
      else if (u.coat === 'daze') { t.meter -= C.stagger * m; t.charge = 0; env.cancel(t); }
    }
    if (--u.coatN <= 0) u.coat = null;
  };
  // ---- Ascetic: Spirit Link ----
  L.linkOf = u => u && u.link && u.link.hp > 0 && !u.link.dead ? u.link : null;
  L.linkGuard = (units, t) => units.find(a => a !== t && a.hp > 0 && a.link === t) || null;     // the Ascetic who takes a share of t's hurt
  // At the end of a turn: links to the dead break, and so does one whose pair ends a turn too far apart. Returns the Ascetics who lost theirs.
  L.linkCheck = (units, ended, dist) => units.filter(u => { const t = u.link; if (!t) return false;
    if (u.hp > 0 && L.linkOf(u) && !((ended === u || ended === t) && dist(u, t) > G().combatRules.link.breakRange)) return false;
    u.link = null; return u.hp > 0; });
  // ---- Assassin: contracts; and the other bonuses that depend on the target. dh = whole levels the attacker stands above it. ----
  L.signContract = (u, t, units) => { const old = u.contract; if (old && old !== t && !units.some(o => o !== u && o.hp > 0 && o.contract === old)) old.st.contract = 0; u.contract = t; t.st.contract = 1; };
  L.markMult = (u, A, h, dh) => {
    if (!u || !h || !A) return 1; const R = G().combatRules; let m = 1;
    if (u.contract === h) m *= R.contract.mult * (A.contractMult || 1);
    if (A.execute) m *= 1 + Math.min(A.execute, Math.max(0, 1 - h.hp / h.max));
    if (A.vantage && dh > 0) m *= 1 + Math.min(R.vantage.max, R.vantage.per * dh);
    m *= L.pv.hitMult(u, A, h, dh);
    return m;
  };
  // ---- Shadowmage: its own Charge (u.shade) and rifts { x, y, owner, team, turns } (aged by L.fieldTick, dropped by L.fieldDrop). ----
  L.shadeGain = (u, n) => { u.shade = Math.min(G().combatRules.shade.max, (u.shade || 0) + n); };
  // Two Arcane Shivs in a row at one foe: Blink Strike is free (no AP, mana or cooldown), at that foe only, until his turn ends (user, 2026-12-25)
  L.freeCast = (u, A) => !!(u && u.freeBlink && u.freeBlink.t.hp > 0 && A && A.id === 'blink_strike');
  L.freeCastEnd = u => { if (!u.freeBlink) return; if (u.freeBlink.cd > 0) u.cd.blink_strike = u.freeBlink.cd; else delete u.cd.blink_strike; u.freeBlink = null; };
  L.shadeCombo = n => (n || 0) >= G().combatRules.shade.combo;
  // Any other blink of a Shadowmage banks a Charge too (Blink Strike pays its own)
  L.shadeBlink = u => { const AB = G().abilities; if ((u.ab || []).some(a => AB[a] && AB[a].shadeSpend)) L.shadeGain(u, 1); };
  // A lone rift waits for its twin; only a linked pair runs out
  L.riftTick = (rifts, u) => { if (riftsOf(rifts, u).length >= 2) L.fieldTick(rifts, u); };
  // After a blow: Charge for each foe the snare caught, and what a finisher does beyond its damage. done: [[unit, damage], ...]
  L.shadeAfter = (u, A, done) => { const E = L.pv.env, foes = [...new Set(done.filter(p => p[0].team !== u.team && !p[0].obj && !p[0].totem).map(p => p[0]))];
    if (A.shadePerHit && u.hp > 0) { const n = foes.filter(t => done.some(p => p[0] === t && p[1] > 0)).length; if (n) L.shadeGain(u, n * A.shadePerHit); }
    if (A.blinkAfter && E && u === E.active() && u.hp > 0 && foes[0]) { const t = foes[0]; if (u.shivAt === t) u.shivN++; else { u.shivAt = t; u.shivN = 1; }
      if (u.shivN >= A.blinkAfter && t.hp > 0 && (u.ab || []).includes('blink_strike')) { u.shivN = 0; if (!u.freeBlink) { u.freeBlink = { t, cd: u.cd.blink_strike || 0 }; u.cd.blink_strike = 0; } else u.freeBlink.t = t; E.say(`${u.n} may Blink Strike ${t.n} for free`); } }
    if (!A.shadeSpend || !E || u.hp <= 0) return;
    if (foes.some(t => t.hp <= 0) && u.cd && u.cd.blink_strike > 0) { u.cd.blink_strike = 0; E.say(`${u.n}'s Blink Strike is ready again`); }
    if (!L.shadeCombo(u.shadeNow)) return;
    if (A.comboLeap && u === E.active()) u.freeStep = { leap: A.comboLeap, shade: 1, blink: 1 };
    if (A.comboPull) for (const t of foes) { const r = t.hp > 0 && riftsOf(E.rifts(), u).slice().sort((a, b) => E.dist(a, t) - E.dist(b, t))[0]; if (r && E.dist(r, t) > 1) E.pull(t, { x: r.x, y: r.y }, 1, u); } };
  const riftsOf = (rifts, u) => rifts.filter(r => r.owner === u);
  L.riftsOf = riftsOf;
  L.riftFree = (rifts, x, y) => !rifts.some(r => r.x === x && r.y === y);
  L.riftLay = (rifts, u, x, y) => { const mine = riftsOf(rifts, u); if (mine.length >= 2) rifts.splice(rifts.indexOf(mine[0]), 1); rifts.push({ x, y, owner: u, team: u.baseTeam, turns: 0 }); for (const r of riftsOf(rifts, u)) r.turns = G().combatRules.rifts.turns; };
  L.riftTwin = (rifts, r) => rifts.find(o => o !== r && o.owner === r.owner) || null;
  L.ownRift = (rifts, u, p) => riftsOf(rifts, u).find(r => r.x === p.x && r.y === p.y) || null;
  L.nearRift = (rifts, u, t, range, dist) => riftsOf(rifts, u).some(r => dist(r, t) <= range);
  // A unit that ended its move on a linked rift of its own side: where it comes out, or null (the other end is taken).
  L.riftExit = (rifts, u, occupied) => { for (const r of rifts) { if (r.team !== u.baseTeam || r.x !== u.x || r.y !== u.y) continue; const o = L.riftTwin(rifts, r); if (o && !occupied(o.x, o.y)) return { from: r, to: o }; } return null; };
  // A unit stepping into a linked rift of its own side comes out beside the other end, on the side opposite the one it came in from (the way it was heading); if that hex is taken, the nearest free side to it. Null: no link or no room.
  L.riftLanding = (rifts, r, entry, free, nbrs) => {
    const o = L.riftTwin(rifts, r); if (!o) return null;
    const px = (x, y) => [x + (y & 1 ? 0.5 : 0), y * 0.8660254];
    const a = px(r.x, r.y), b = px(o.x, o.y), e = entry ? px(entry[0], entry[1]) : null;
    const vx = e ? a[0] - e[0] : 0, vy = e ? a[1] - e[1] : 0, vl = Math.hypot(vx, vy);
    const opts = nbrs(o.x, o.y).filter(([x, y]) => free(x, y)); if (!opts.length) return null;
    if (vl < 1e-9) return opts[0];
    return opts.map(n => { const c = px(n[0], n[1]), dx = c[0] - b[0], dy = c[1] - b[1]; return [(dx * vx + dy * vy) / (Math.hypot(dx, dy) * vl), n]; }).sort((p, q) => q[0] - p[0])[0][1];
  };
  // Umbral Snare: a foe near one linked end drags in the foes near the other.
  L.riftEcho = (rifts, u, t, range, dist) => { const m = riftsOf(rifts, u); if (m.length < 2) return null; return dist(t, m[0]) <= range ? m[1] : dist(t, m[1]) <= range ? m[0] : null; };
  // The tiles of a skill that works through rifts, as a Map 'x,y' -> share of its power; null for any other skill.
  L.riftShape = (rifts, u, A, aim, inb) => {
    if (!A || !(A.lance || A.riftAim) || !aim) return null;
    const SH = window.GAME_SHAPES, out = new Map(), put = (x, y, s) => { const k = x + ',' + y; if (inb(x, y) && (out.get(k) || 0) < s) out.set(k, s); };
    const wide = A.comboPull && L.shadeCombo(u.shadeNow != null ? u.shadeNow : u.shade) ? 1 : 0, burst = (r, s) => SH.footprint({ area: 'splash', radius: G().combatRules.rifts.pulseRadius + wide }, u, r, inb).forEach(([x, y]) => put(x, y, s));
    if (A.riftAim) { const r = L.ownRift(rifts, u, aim); if (!r) return out; burst(r, 1); const o = L.riftTwin(rifts, r); if (o) burst(o, 1); return out; }
    const d = SH.DIRS[SH.dirIndex(u, aim)]; let c = SH.toCube(u.x, u.y), through = false;
    for (let n = 1; n <= (A.len || A.r); n++) {
      c = { q: c.q + d[0], r: c.r + d[1] }; const p = SH.fromCube(c.q, c.r); put(p.x, p.y, 1);
      const r = !through && L.ownRift(rifts, u, p); if (!r) continue;
      burst(r, A.lance); const o = L.riftTwin(rifts, r);
      if (o) { through = true; put(o.x, o.y, 1); burst(o, A.lance); c = SH.toCube(o.x, o.y); }
    }
    return out;
  };

  // ---- Tracker's traps ----
  // The chain a sprung trap sets off: every other chain trap of its side within reach, and so on outwards, nearest first.
  L.trapChain = (first, traps, abOf, dist) => {
    const reach = G().combatRules.trapChain.reach, out = [first], seen = new Set(out);
    for (let i = 0; i < out.length; i++) traps.filter(r => !seen.has(r) && r.team === first.team && abOf(r).chain && dist(r, out[i]) <= reach).sort((a, b) => dist(a, out[i]) - dist(b, out[i])).forEach(r => { seen.add(r); out.push(r); });
    return out;
  };
  // Damage multiplier of the n-th trap in a chain (0 first); `boost` is what the trap before it added (Explosive Trap).
  L.chainMult = (n, boost) => 1 + n * G().combatRules.trapChain.link + (boost || 0);
  // Over the cap, the oldest chain trap of a caster gives way.
  // Over the cap, the oldest trap gives way. Caltrops count as one trap however many hexes they cover, and go last.
  L.trapTrim = (traps, owner, abOf) => { const max = G().combatRules.trapChain.max, mine = traps.filter(r => r.owner === owner), chain = mine.filter(r => abOf(r).chain), spikes = mine.some(r => abOf(r).persist) ? 1 : 0; for (const r of chain.slice(0, Math.max(0, chain.length + spikes - max))) traps.splice(traps.indexOf(r), 1); };
  // Lay oil (it never stacks on a hex), and the Fire damage a flare does to a unit standing in it.
  L.oilLay = (oils, tiles, owner, A) => { for (const [x, y] of tiles) { for (let i = oils.length - 1; i >= 0; i--) if (oils[i].x === x && oils[i].y === y) oils.splice(i, 1); oils.push({ x, y, team: owner.team, owner, turns: A.oil.turns, flare: A.oil.flare }); } };
  L.oilUnder = (oils, f) => oils.find(o => o.x === f.x && o.y === f.y) || null;
  L.flareDmg = (o, f) => L.applyPct(o.flare * (o.owner.quarry === f && f.st.quarry > 0 ? 2 : 1), L.partPct(null, f, { stat: 'magic', element: 'fire' }));

  // ---- levels ----
  L.levelMods = level => { const R = G().combatRules.level, lv = Math.max(1, Math.min(R.cap, Math.floor(+level || 1))); return { level: lv, factor: 1 + (lv - 1) / R.factorSpan, mana: 1 + (lv - 1) / R.manaSpan }; };
  // Creatures and summons (not map objects) wear no armour: combatRules.level.bareHp stands in for the HP armour gains by tier.
  L.bareHp = (classId, lv) => { const c = G().classes[classId], B = G().combatRules.level.bareHp; return !B || !c || c.selectable !== false || classId === 'prop_object' ? 1 : 1 + B.add * Math.min(1, (lv - 1) / (B.full - 1)); };
  // How much stronger a wild creature is than its class numbers: { hp, power }, or null for people, summons and bosses (combatRules.level.wild).
  L.wildK = (classId, lv, dread) => { const c = G().classes[classId], R = G().combatRules.level.wild; if (!R || !c || !c.wild) return null;
    const C = R.curve, l = Math.max(C[0][0], Math.min(C[C.length - 1][0], lv || 1)), i = Math.max(1, C.findIndex(p => l <= p[0])), [a, x] = C[i - 1], [b, y] = C[i];
    const k = (x + (y - x) * (l - a) / (b - a)) * c.wild * (dread ? R.dread : 1); return { power: k, hp: Math.pow(k, R.hpPow) }; };
  L.xpToNext = lv => { const R = G().combatRules.level; return R.xp.base + R.xp.step * (lv - 1); };
  L.xpForLevel = lv => { let t = 0; for (let i = 1; i < lv; i++) t += L.xpToNext(i); return t; };
  L.levelForXp = xp => { const cap = G().combatRules.level.cap; let lv = 1, need = L.xpToNext(1); xp = Math.max(0, +xp || 0); while (lv < cap && xp >= need) { xp -= need; lv++; need = L.xpToNext(lv); } return lv; };

  // ---- stacking statuses, damage-over-time instances, and the small status modifiers (shared by the game and the simulator) ----
  const SSR = () => G().combatRules.statuses || {};
  // Stacks of a stackable status on a unit (0 when inactive; 1 for an ordinary status).
  L.stacks = (t, k) => (t && t.st && t.st[k] > 0) ? ((t.stk && t.stk[k]) || 1) : 0;
  // Sum of speedDelta over active statuses (per stack): Haste, Slow, Chill.
  L.speedMod = u => { let d = 0; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].speedDelta && u.st[k] > 0) d += S[k].speedDelta * L.stacks(u, k); return d; };
  L.moveMod = u => { let d = 0; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].moveDelta && u.st[k] > 0) d += S[k].moveDelta; if (u && u.painMove && L.selfDebuffs(u)) d += u.painMove; return L.nw.mv(u, d + L.lawMove(u) + (u && u.tempoMv || 0)); };
  L.apMod = u => { let d = 0; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].apDelta && u.st[k] > 0) d += S[k].apDelta; return d; };
  L.healMult = t => { let m = 1; const S = SSR(); if (t && t.st) for (const k in S) if (S[k].healMultiplier && t.st[k] > 0) m *= S[k].healMultiplier; m *= L.lawHeal();
    { const N = L.lawNow, near = N && N.u && t && L.cartNear(N.u, t); if (near && N.u.steadyHands) m = Math.max(1, m); if (near && N.A && N.A.cartBoost) m *= N.A.cartBoost; }   // Carter: Steady Hands, Hearth Kettle
    return m; };
  L.onceDmg = () => { const S = SSR(); return Object.keys(S).filter(k => S[k].consumedOnAttack && S[k].damageDealtMultiplier); };   // Empowered, Siphoned: spent by the next damaging skill
  L.onceMult = (k, t) => { const s = SSR()[k], b = s && s.vsBloodied; return b && t && t.max && t.hp < t.max * b.below ? b.mult : s.damageDealtMultiplier; };   // Siphon Strength: a finisher
  L.dealtMult = u => { let m = 1; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].damageDealtMultiplier && !S[k].consumedOnAttack && u.st[k] > 0) m *= S[k].damageDealtMultiplier; return m * L.pv.dealt(u); };
  L.manaRegenBonus = u => { let d = 0; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].manaRegenPct && u.st[k] > 0) d += Math.max(1, Math.round((u.manaMax || 0) * S[k].manaRegenPct / 100)); return d; };
  L.flatTaken = t => { let d = 0; const S = SSR(); if (t && t.st) for (const k in S) if (S[k].flatTakenK && t.st[k] > 0) d += Math.max(1, Math.round(S[k].flatTakenK * (t.judgeMa || LR().refStat))); return d; };   // Judged
  L.lifesteal = u => { let d = 0; const S = SSR(); if (u && u.st) for (const k in S) if (S[k].lifesteal && u.st[k] > 0) d += S[k].lifesteal; return d; };
  // Negative statuses on the unit itself, for Pain Is Power (Reckless counts although it is a buff).
  L.selfDebuffList = u => { const S = SSR(); return u && u.st ? Object.keys(S).filter(k => (S[k].negative || S[k].selfDebuff) && (S[k].tick ? u.st[k] : u.st[k] > 0)) : []; };
  L.selfDebuffs = u => L.selfDebuffList(u).length;
  // Stackable status (Exposed, Chill): +1 stack up to the cap, timer refreshed, extra statuses at stack thresholds. Returns false for ordinary statuses.
  L.stackApply = (t, k, v) => {
    const D = SSR()[k]; if (!D || !D.stackable || Array.isArray(v)) return false;
    t.stk = t.stk || {}; const cur = t.st[k] > 0 ? (t.stk[k] || 1) : 0; if (k === 'rage' && !cur) t.ownRage = false;
    const n = Math.min(k === 'rage' ? Math.max(L.rageCap(t), cur) : D.stackable, cur + 1); t.stk[k] = n; t.st[k] = Math.max(t.st[k] || 0, v);
    if (D.atStacks) for (const s in D.atStacks) if (n >= +s) for (const fk in D.atStacks[s]) t.st[fk] = Math.max(t.st[fk] || 0, D.atStacks[s][fk]);
    if (D.resetAt && n >= D.resetAt) { t.st[k] = 0; t.stk[k] = 0; if (D.discharge) t.discharge = true; }   // Chill spends itself into Freeze; Static discharges
    return true;
  };
  // ---- Berserker: Rage. The innate Rage of a Berserker holds more stacks while Bloodied; stacks already held are never taken away. ----
  L.rageCap = t => { const R = G().combatRules; return t && t.innateRage && t.hp <= t.max * R.resourceCosts.bloodiedThreshold ? 6 : R.statuses.rage.stackable; };
  // Rage grows when its holder is struck only if it is their own (innate, or from Open a Vein). Rage lent by War Drums does not (user, 2026-12-25).
  L.gainsRage = t => !!(t && !t.totem && (t.innateRage || t.st.rage > 0 && t.ownRage));
  L.rageOwn = (u, n) => { for (let i = 0; i < n; i++) L.stackApply(u, 'rage', SSR().rage.gainOnHurt); u.ownRage = true; };
  // ---- Warrior: stances (one at a time, until swapped; using the same one again leaves it) ----
  L.stanceOf = u => { const S = SSR(); if (u && u.st) for (const k in S) if (S[k].stance && u.st[k] > 0) return S[k].stance; return null; };
  L.stanceFree = (u, A) => !!(A && A.stance && !u.stanceSwapped);   // the first change of stance each turn costs nothing (user, 2026-12-23)
  L.toggleStance = (u, name) => {
    u.stanceSwapped = true;
    const S = SSR(), was = L.stanceOf(u);
    for (const k in S) if (S[k].stance) u.st[k] = 0;
    if (was === 'riposte') u.st.parry = 0;
    if (was === name) return false;
    u.st['stance_' + name] = 1; if (name === 'riposte') u.st.parry = 1;
    return true;
  };
  L.stanceTurnStart = u => { u.arrow = null; u.stanceSwapped = false; u.hexMoved = 0; u.vanStruck = false; L.flowReset(u); if (u.st.stance_riposte > 0 || u.st.doc_bastion > 0) u.st.parry = 1; };   // the Quiver's arrows last one turn, and for shots still in the air and the Rain Mark until the next (user, 2026-12-23); Riposte Stance; the Bastion doctrine (user, 2026-12-20)
  L.vanguardOn = u => !!(u && u.st && u.st.stance_vanguard > 0);
  // A skill that closes on someone: a dash skill, or a strike that carries its user toward the target.
  L.gapCloser = A => !!A && (A.k === 'move' || (A.triggers || []).some(g => (g.effects || []).some(e => e.type === 'teleport' && e.mode === 'towardTarget')));
  L.vanguardMult = (u, A, ownTurn) => { const D = SSR().stance_vanguard; return ownTurn && A && A.k === 'dmg' && L.vanguardOn(u) && !u.vanStruck && (u.hexMoved || 0) >= D.movedHexes ? D.strikeMult : 1; };
  L.breakerFx = (u, A) => u && u.st && u.st.stance_breaker > 0 && L.weaponSkill(A) ? { exposed: 3 } : null;
  L.breakerStacks = 2;   // Exposed stacks a Breaker Stance hit adds (user, 2026-12-20)
  // ---- elemental strikes that are not a skill's own parts (Static's discharge, an enchantment's bonus): after Resist; below zero the target absorbs it ----
  L.elemHit = (power, tgt, element) => L.applyPct(Math.max(1, Math.round(power)), L.partPct(null, tgt, { stat: 'magic', element }));
  L.dischargePower = att => G().combatRules.statuses.static.discharge.k * (L.mainStat(att) || LR().refStat);
  // ---- Enchanter ----
  L.enchantOf = u => { const S = SSR(); if (u && u.st) for (const k in S) if (S[k].enchant && u.st[k] > 0) return k; return null; };
  // Put an enchantment on a unit's weapon: it replaces any other; its strength is the Enchanter's Magic as cast. A self-cast does not spend a turn on the turn it is made.
  L.enchant = (t, kind, ma, turns, own) => { const S = SSR(); for (const k in S) if (S[k].enchant) t.st[k] = 0; t.st[kind] = turns + (own ? 1 : 0); t.ench = { ma }; };
  // What a hit of this skill adds for an enchanted unit, or null. Basic attacks and skills with a Weapon part.
  L.enchantRider = function (u, A) {
    if (!A || A.k !== 'dmg' || !L.usesWeapon(A)) return null;
    const kind = L.enchantOf(u); if (!kind) return null;
    const E = SSR()[kind].enchant, ma = (u.ench && u.ench.ma) || u.ma || LR().refStat, fx = Object.assign({}, E.fx);
    if (E.burn) fx.burn = [E.burn.turns, Math.max(1, Math.round(E.burn.k * ma))];
    return { kind, element: E.element, power: E.k * ma, ma, fx };
  };
  // ---- tier 11 weapons (design/gear_tiers_11.md): what a weapon hit adds, and the element's signature status ----
  L.weaponRider = (u, A) => (A && A.k === 'dmg' && L.usesWeapon(A) && u.wpn && u.wpn.elem) || null;
  // The status this hit puts on the target, or null: once per target in an attacker's turn (turn = the battle's turn count), and for some only every few of the target's own turns.
  L.signatureFx = function (u, t, el, turn) {
    const S = G().combatRules.weaponElements[el]; t.sig = t.sig || {};
    if (t.sig[el] && t.sig[el].turn === turn) return null;
    if (S.every && t.sig[el] && (t.nTurn || 0) - t.sig[el].own < S.every) return null;
    t.sig[el] = { turn, own: t.nTurn || 0 };
    const stat = L.mainStat(u) || LR().refStat;
    return { [S.status]: S.k ? [S.turns, Math.max(1, Math.round(S.k * stat))] : S.turns };
  };
  // Madness: casting a spell hurts the caster by the mana spent, times their level factor.
  L.madness = (u, A, mana) => u && u.st && u.st.madness > 0 && L.isSpell(A) && mana > 0 ? Math.max(1, Math.round(mana * L.levelMods(u.lvl || 1).factor)) : 0;
  // ---- Gravity Well: one per caster; a ground area { x, y, radius, team, owner, turns } (L.fieldTick and L.fieldDrop age and drop it) ----
  L.wellLay = (wells, owner, aim, radius, twin) => { L.fieldDrop(wells, owner); wells.push({ x: aim.x, y: aim.y, radius, team: owner.baseTeam, owner, turns: G().combatRules.gravityWell.turns + (twin ? G().combatRules.gravityWell.twinTurns : 0) }); };
  L.wellMult = (wells, u, t, A, dist) => A && A.k === 'dmg' && !A.well && L.isSpell(A) && wells.some(w => w.owner === u && dist(w, t) <= w.radius) ? 1 + G().combatRules.gravityWell.bonus : 1;
  // The foes a well drags, those nearest its centre first so the rest pack in around them.
  L.wellVictims = (w, units, dist) => units.filter(f => f.hp > 0 && !f.totem && dist(f, w) <= w.radius && dist(f, w) > 0).sort((a, b) => dist(a, w) - dist(b, w));
  // ---- Necromancer: corpses { x, y, until } and minions ----
  L.corpseAdd = (corpses, v, round) => {
    if (v.owner || v.totem || v.obj) return;                          // summons, totems and map objects leave nothing
    const R = G().combatRules.corpses;
    for (let i = corpses.length - 1; i >= 0; i--) if (corpses[i].x === v.x && corpses[i].y === v.y) corpses.splice(i, 1);
    corpses.push({ x: v.x, y: v.y, until: round + R.rounds, who: v });   // who: the fallen unit, so a healer can bring it back
    while (corpses.length > R.max) corpses.shift();
  };
  L.corpseTick = (corpses, round) => { for (let i = corpses.length - 1; i >= 0; i--) if (round >= corpses[i].until) corpses.splice(i, 1); };
  L.corpseAt = (corpses, x, y) => corpses.find(c => c.x === x && c.y === y) || null;
  L.corpsesNear = (corpses, u, dist) => corpses.filter(c => dist(c, u) <= G().combatRules.corpses.reach).sort((a, b) => dist(a, u) - dist(b, u));
  // The corpse hexes a raise can use right now (free ones, with enough corpses in reach); empty means no corpse raise.
  L.raiseSpots = (corpses, u, A, dist, free) => {
    if (!A || !A.corpseRaise) return [];
    const near = L.corpsesNear(corpses, u, dist);
    return near.length >= (A.corpseRaise.n || 1) ? near.filter(c => free(c.x, c.y)) : [];
  };
  // Spends the corpse the minion rises from, and any further ones the raise needs (nearest to it first).
  L.raiseConsume = (corpses, u, A, x, y, dist) => {
    const at = L.corpseAt(corpses, x, y); if (!at) return false;
    corpses.splice(corpses.indexOf(at), 1);
    for (let i = 1; i < (A.corpseRaise.n || 1); i++) { const c = L.corpsesNear(corpses, u, dist).sort((a, b) => dist(a, at) - dist(b, at))[0]; if (c) corpses.splice(corpses.indexOf(c), 1); }
    return true;
  };
  // Which of the owner's summons a new one replaces. Minions (A.minion = the room it takes) share a limit, oldest first; any other summon still replaces everything.
  L.summonReplaces = (units, owner, A) => {
    const mine = units.filter(s => s.owner === owner && s.hp > 0);
    if (!A.minion) return mine;
    const out = mine.filter(s => !s.minion), kept = mine.filter(s => s.minion);
    let room = G().combatRules.corpses.minions - A.minion - kept.reduce((n, s) => n + s.minion, 0);
    while (room < 0 && kept.length) { const s = kept.shift(); room += s.minion; out.push(s); }
    return out;
  };
  L.minionRoom = (units, owner) => G().combatRules.corpses.minions - units.filter(s => s.owner === owner && s.hp > 0).reduce((n, s) => n + (s.minion || 0), 0);
  // Poison, bleed, burn and regen stack: every application is its own instance with its own timer. The unit keeps the merged view {n, d} for old readers.
  L.dotSum = e => { e.n = 0; e.d = 0; for (const i of e.inst) { e.d += i.d; if (i.n > e.n) e.n = i.n; } const last = e.inst[e.inst.length - 1]; if (last) { e.sc = last.sc; e.ab = last.ab; } return e; };
  L.addDot = (t, k, v, src, ab) => {
    if (v[1] && typeof v[1] === 'object') v = [v[0], Math.max(1, Math.round((t.max || LR().refHp) * v[1].pct / 100))];   // a share of max HP (gear and passive regeneration)
    let e = t.st[k]; if (!e || typeof e !== 'object') e = t.st[k] = { n: 0, d: 0, inst: [] };
    if (!e.inst) e.inst = [{ n: e.n, d: e.d, sc: e.sc, ab: e.ab }];
    e.inst.push({ n: v[0], d: v[1], sc: src || null, ab: ab || null }); return L.dotSum(e);
  };
  L.dotInsts = e => e.inst || [e];
  L.dotTotal = e => L.dotInsts(e).reduce((s, i) => s + i.n * i.d, 0);   // damage or healing still to come
  L.dotAdvance = e => { if (!e.inst) return --e.n <= 0; e.inst = e.inst.filter(i => --i.n > 0); if (!e.inst.length) return true; L.dotSum(e); return false; };   // true when the last instance ran out
  L.dotPopNewest = e => { if (e.inst && e.inst.length > 1) { e.inst.pop(); L.dotSum(e); return false; } return true; };   // true when nothing is left to keep


  // ---- Paladin: Judged. The extra Holy damage follows the Magic of whoever laid the mark, and a Judged unit cannot Vanish. ----
  L.judgeFx = (t, fx, caster) => {
    if (fx.judged) { t.judgeMa = (caster && caster.ma) || LR().refStat; t.st.vanish = 0; }
    if (fx.vanish && t.st.judged > 0) { fx = Object.assign({}, fx); delete fx.vanish; }
    return fx;
  };
  // ---- Blood Knight: Crimson Debt ----
  const DEBT = () => G().combatRules.debt;
  L.debtAdd = (u, n) => { u.debt = Math.min(Math.round(u.max * DEBT().capPct), (u.debt || 0) + n); };
  // ---- Outrider (Kit Ashby): Long Odds. Foes within radius beyond his allies there (Last Rider: allies count none), up to max. Units: the living. ----
  L.longOddsN = (u, units) => {
    if (!u || !u.longOdds || u.hp <= 0) return 0; const R = G().combatRules.longOdds, d = (a, b) => { const S = window.GAME_SHAPES, p = S.toCube(a.x, a.y), q = S.toCube(b.x, b.y), dq = p.q - q.q, dr = p.r - q.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    const near = f => f !== u && f.hp > 0 && !f.totem && !f.obj && !f.gate && d(u, f) <= R.radius;
    const foes = units.filter(f => near(f) && f.team !== u.team).length, mates = u.st && u.st.last_rider > 0 ? 0 : units.filter(f => near(f) && f.team === u.team).length;
    return Math.max(0, Math.min(R.max, foes - mates));
  };
  L.longOddsDealt = (u, units) => 1 + L.longOddsN(u, units) * G().combatRules.longOdds.dealt;
  L.longOddsTaken = (t, units) => 1 - L.longOddsN(t, units) * G().combatRules.longOdds.taken;
  // ---- Carter (Nell): her cart (u.cartUnit, a map object on her side; the cart's cartOf is her) ----
  L.cartOf = u => (u && u.cartUnit && u.cartUnit.hp > 0 ? u.cartUnit : null);
  L.cartNear = (u, t, r) => { const c = L.cartOf(u); return !!(c && t && t !== c && L.hexDist(c, t) <= (r || 1)); };
  // ---- Reckoner (Hester Marsh): loans and liens (combatRules.liens). On any unit: credit (AP added at its next turn start), due (AP it owes
  // then: spent before it acts), dueLater (falls due the turn after), and a lien: st.lien turns left, lienBy the Reckoner, lienN what it owes.
  // A Reckoner keeps liens (the units under hers, two at most). Shared by index.html and simEngine.js. ----
  const LED = () => G().combatRules.liens;
  L.hasLien = (h, by) => !!(h && h.st && h.st.lien > 0 && h.lienBy && (!by || h.lienBy === by));
  // turn start: { bonus, owed } for the unit now starting; the debt moves on a step
  L.ledgerTurn = u => { if (!u) return { bonus: 0, owed: 0 }; const bonus = u.credit || 0, owed = u.due || 0; u.credit = 0; u.due = u.dueLater || 0; u.dueLater = 0; return { bonus, owed }; };
  // damage: Call In and Foreclose grow with what is owed (a share of the skill's own coefficient, so a percentage of its damage)
  L.lienMult = (u, A, h) => { if (!A || !A.callIn || !L.hasLien(h, u)) return 1; const k = (A.parts && A.parts[0] && A.parts[0].k) || 1; return (k + A.callIn * (h.lienN || 0)) / k; };
  L.lienEnd = h => { if (!h) return; const by = h.lienBy; if (by && by.liens) by.liens = by.liens.filter(x => x !== h); h.lienBy = null; h.lienN = 0; if (h.st) h.st.lien = 0; };
  // after each hit of a skill on h (damage dealt): Ledger Strike's tally, Call In / Foreclose collecting, Garnish
  L.lienHit = (u, h, A, dealt) => { if (!u || !h || !A || !(dealt > 0)) return;
    if (A.lienAdd && L.hasLien(h, u)) h.lienN = Math.min(LED().lienMax, (h.lienN || 0) + A.lienAdd);
    if (A.callIn && L.hasLien(h, u)) { const n = h.lienN || 0; if (n >= LED().lienMax && h.st) h.st.dazed = Math.max(h.st.dazed || 0, LED().dazeAtFull); if (A.foreclose) h.due = (h.due || 0) + Math.floor(n / 2); L.lienEnd(h); }
    if (A.garnish) { h.due = (h.due || 0) + 1; u.credit = (u.credit || 0) + 1; } };
  // after a skill resolves on t: a lien placed, doubled, a loan made, a debt forgiven
  L.ledgerAfter = (u, A, t) => { if (!u || !A || !t || !t.st) return;
    if (A.lien && t.team !== u.team && t.hp > 0) { if (t.lienBy && t.lienBy !== u) L.lienEnd(t); u.liens = (u.liens || []).filter(x => x !== t && L.hasLien(x, u));
      while (u.liens.length >= LED().liensHeld) L.lienEnd(u.liens[0]); u.liens.push(t); t.lienBy = u; t.lienN = 1; t.st.lien = LED().lienTurns; }
    if (A.compound && L.hasLien(t, u)) t.lienN = Math.min(LED().lienMax, (t.lienN || 0) * 2);
    if (A.loan && t.team === u.team) { t.credit = (t.credit || 0) + A.loan; t.dueLater = (t.dueLater || 0) + A.loan; }
    if (A.forgive && t.team === u.team) { t.due = 0; t.dueLater = 0; } };
  // a skill used (not the basic Attack): a foe under a lien owes 1 more
  L.lienUse = (u, A) => { if (!u || !A || A.isAttack || !L.hasLien(u)) return; u.lienN = Math.min(LED().lienMax, (u.lienN || 0) + 1); };
  // a death: Collector (the Reckoner gets 1 AP more next turn), Good Credit (a killer in debt owes 1 less)
  L.ledgerDeath = (v, killer) => { if (v && v.lienBy) { const r = v.lienBy; if (r.collector && r.hp > 0) r.credit = (r.credit || 0) + 1; L.lienEnd(v); }
  };
  L.creditKill = (killer, units) => { if (!killer || !((killer.due || 0) + (killer.dueLater || 0))) return; if (!units.some(r => r.goodCredit && r.team === killer.team && r.hp > 0)) return;
    if (killer.dueLater > 0) killer.dueLater--; else if (killer.due > 0) killer.due--; };
  // AI: what a Reckoner's lien, compound, loan or forgiveness on t is worth now
  L.ledgerAI = (u, A, t) => { if (!u || !A || !t) return 0; const AB = G().abilities, skills = (t.ab || []).filter(x => AB[x] && !AB[x].isAttack && AB[x].k !== 'move').length;
    if (A.lien) return L.hasLien(t, u) ? -50 : 1 + Math.min(4, skills * 0.5);
    if (A.compound) return L.hasLien(t, u) && (t.lienN || 0) >= 2 ? 2 + t.lienN : -50;
    if (A.loan) return t === u || t.hp <= 0 || (t.due || 0) + (t.dueLater || 0) + (t.credit || 0) > 0 ? -50 : 2 + ((t.ab || []).some(x => AB[x] && AB[x].k === 'dmg') ? 2 : 0) + (t.hp / t.max > 0.5 ? 1 : 0);
    if (A.forgive) { const d = (t.due || 0) + (t.dueLater || 0); return d ? 2 + d * 2 : -50; }
    return 0; };
  L.ledgerWords = u => { if (!u) return ''; const o = []; if (u.st && u.st.lien > 0 && u.lienBy) o.push('owes ' + (u.lienN || 0)); if (u.credit) o.push('credit +' + u.credit + ' AP'); const d = (u.due || 0) + (u.dueLater || 0); if (d) o.push('owes ' + d + ' AP'); return o.join(' · '); };
  // ---- Crier (Wat Corley): laws (combatRules.laws). A Crier holds c.law = { kind, outlaw }; it binds every living unit within the radius of
  // him (Pardoned units excepted; under the King's Writ only his foes), friend and foe. Silence, Stun or his fall end it. The engine sets
  // L.lawEnv to a function giving the living units; L.lawNow is the { u, A } resolving now (for heals). Shared by index.html and simEngine.js. ----
  const LAW = () => G().combatRules.laws;
  L.hexDist = (a, b) => { const S = window.GAME_SHAPES, p = S.toCube(a.x, a.y), q = S.toCube(b.x, b.y), dq = p.q - q.q, dr = p.r - q.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  L.lawEnv = null; L.lawNow = null;
  L.LAW_NAMES = { outlaw: 'Name the Outlaw', peace: 'King\'s Peace', stand: 'Stand and Answer', curfew: 'Curfew' };
  // A Crier holds up to LAW().max laws at once (user, 2026-12-20: two); a new law of a kind already held replaces it, else the oldest goes.
  L.lawsOf = c => { if (!c) return []; if (c.law) { c.laws = (c.laws || []).concat([c.law]); c.law = null; } return c.laws || []; };
  L.criers = () => { if (!L.lawEnv) return []; const out = [];
    for (const c of L.lawEnv()) { let ls = L.lawsOf(c); if (!ls.length) continue; if (c.hp <= 0 || (c.st && (c.st.silence > 0 || c.st.stun > 0))) { c.laws = []; continue; }
      ls = c.laws = ls.filter(l => l.kind !== 'outlaw' || (l.outlaw && l.outlaw.hp > 0)); if (ls.length) out.push(c); }
    return out; };
  L.holds = (c, kind) => L.lawsOf(c).find(l => l.kind === kind) || null;
  L.bound = (u, kind) => { if (!u || u.hp <= 0 || (u.st && u.st.pardoned > 0) || u.totem || u.obj) return null;
    for (const c of L.criers()) if (L.holds(c, kind) && L.hexDist(c, u) <= LAW().radius && !((c.st.kings_writ > 0 || kind === 'stand' || kind === 'curfew') && u.team === c.team)) return c; return null; };   // the movement laws bind only the enemy (user, 2026-12-20)
  L.isOutlaw = t => !!t && L.criers().some(c => L.lawsOf(c).some(l => l.kind === 'outlaw' && l.outlaw === t));
  L.lawMove = u => { if (!u || !L.lawEnv) return 0; let d = 0; if (L.bound(u, 'curfew')) d -= LAW().curfew;
    if (L.bound(u, 'stand') && L.lawEnv().some(f => f !== u && f.hp > 0 && !f.totem && !f.obj && L.hexDist(f, u) === 1)) d -= LAW().stand; return d; };
  L.lawHeal = () => { const N = L.lawNow; return N && N.A && N.A.area && L.bound(N.u, 'peace') ? LAW().peace : 1; };
  L.lawDealt = (u, t, A) => { let m = 1; if (!L.lawEnv || !u || !A) return m; const R = LAW(), out = t && (L.isOutlaw(t) || (t.st && t.st.lawbreaker > 0));
    if (A.area && L.bound(u, 'peace')) m *= R.peace; if (t && L.isOutlaw(t)) m *= R.outlaw; if (out && u.st && u.st.hue > 0) m *= 1 + R.hue; if (out && A.vsLaw) m *= A.vsLaw; return m; };
  L.lawBreak = u => { if (!u || !u.st) return;
    u.st.lawbreaker = Math.max(u.st.lawbreaker || 0, LAW().breaker);
    for (const w of L.criers()) if (w.witness && w !== u) { u.st.marked = Math.max(u.st.marked || 0, 1); if (w.manaMax) w.mana = Math.min(w.manaMax, (w.mana || 0) + 1); } };
  // after a skill resolves: a law proclaimed, or one broken (an area skill under the Peace, a dash under the Curfew)
  L.lawAfter = (u, A, t) => { if (!u || !A) return;
    if (A.law) { const nl = A.law !== 'outlaw' ? { kind: A.law, outlaw: null } : (t && t.hp > 0 && t.team !== u.team ? { kind: 'outlaw', outlaw: t } : null); if (!nl) return;
      const ls = L.lawsOf(u).filter(l => l.kind !== nl.kind); ls.push(nl); while (ls.length > (LAW().max || 1)) ls.shift(); u.laws = ls; return; }
    if ((A.area && A.k !== 'self' && L.bound(u, 'peace')) || ((A.k === 'move' || (A.tags || []).includes('dash')) && L.bound(u, 'curfew'))) L.lawBreak(u); };
  L.lawMoved = u => { if (L.bound(u, 'stand') && L.lawEnv && L.lawEnv().some(f => f !== u && f.hp > 0 && !f.totem && !f.obj && L.hexDist(f, u) === 1)) L.lawBreak(u); };   // Stand and Answer: moving off
  // AI: what a law (or the King's Writ) is worth to Crier u now; Name the Outlaw on t
  L.lawAI = (u, A, t) => { if (!u || !A || !L.lawEnv) return 0; const R = LAW().radius, all = L.lawEnv(), inZ = f => L.hexDist(f, u) <= R && !f.totem,
      foes = all.filter(f => f.team !== u.team && inZ(f)), mates = all.filter(m => m.team === u.team && inZ(m)), AB = G().abilities;
    const has = (f, fn) => (f.ab || []).some(x => AB[x] && fn(AB[x])), area = f => has(f, a => a.area && a.k !== 'self'), dash = f => has(f, a => a.k === 'move');
    const none = L.criers().includes(u) ? 0 : 3;   // no law of his standing: any law is worth something
    if (A.law === 'outlaw') { if (!t || L.lawsOf(u).some(l => l.kind === 'outlaw' && l.outlaw === t)) return -50; return none + 2 + all.filter(m => m.team === u.team && m !== u && L.hexDist(m, t) <= 4).length * 1.5; }
    if (A.law) { if (L.holds(u, A.law)) return -50; if (!foes.length) return 0;
      if (A.law === 'peace') return none + (foes.filter(area).length - mates.filter(area).length) * 2.5;
      if (A.law === 'curfew') return none + foes.filter(dash).length * 2 + foes.length * 0.5;   // binds only the enemy
      if (A.law === 'stand') return none + foes.length + (foes.some(f => mates.some(m => L.hexDist(m, f) === 1)) ? 2 : 0); }
    if (A.fx && A.fx.kings_writ) return L.lawsOf(u).length && !(u.st.kings_writ > 0) && mates.length > 1 ? 3 + mates.length : 0;
    return 0; };
  L.fxShorten = (t, fx) => { const s = t && t.shorten; if (!s || !fx) return fx; const o = {}; for (const k in fx) { if (s[k] && typeof fx[k] === 'number') { const n = fx[k] - s[k]; if (n > 0) o[k] = n; } else o[k] = fx[k]; } return o; };   // Steady Voice
  L.lawWords = u => { if (!u || !L.lawEnv) return ''; const o = []; if (L.criers().includes(u)) for (const l of L.lawsOf(u)) o.push('Law: ' + L.LAW_NAMES[l.kind] + (l.outlaw ? ' (' + l.outlaw.n + ')' : ''));
    for (const k of ['peace', 'stand', 'curfew']) if (L.bound(u, k) && !L.holds(u, k)) o.push('bound by ' + L.LAW_NAMES[k]); if (L.isOutlaw(u)) o.push('Outlaw'); return o.join(' · '); };
  // ---- Witch-hunter (Brannoc Thorne): Witchfire (combatRules.witchfire). u.witchfire = has it; u.wf = stacks; u.wfSpend = the share a skill
  // now resolving spends; u.wfGained = gained this turn; u.spellHit = a foe's spell hit him while it resolves. Shared by index.html and simEngine.js. ----
  const WF = () => G().combatRules.witchfire;
  L.fxImmune = (t, fx) => { const no = t && t.statusImmune; if (!no || !no.length || !fx) return fx; const o = {}; for (const k in fx) if (!no.includes(k)) o[k] = fx[k]; return o; };   // Steel Mind
  L.wfBefore = (u, A) => { if (!u || !u.witchfire || !(u.wf > 0) || !A || A.k !== 'dmg' || A.isAttack || L.isSpell(A)) return; u.wfSpend = u.wf * (A.wfPer || WF().per); u.wf = 0; };
  L.wfDealt = u => 1 + ((u && u.wfSpend) || 0);
  L.wfTaken = (t, A) => (t && t.st && t.st.unbent > 0 && L.isSpell(A) ? WF().spellTaken : 1);
  L.wfMark = (u, t, A) => { if (t && t.witchfire && u && u.team !== t.team && L.isSpell(A)) t.spellHit = true; };
  L.wfGain = (w, n) => { if (!w || !w.witchfire || w.hp <= 0 || !n) return; w.wf = Math.min(WF().max, (w.wf || 0) + n); w.wfGained = true; };
  // after any skill resolves: the spender is done spending; a spell feeds every foe's Witch-hunter it hit or landed near (or anywhere, if its caster is Nulled)
  L.wfAfter = (u, A, at, units, dist) => {
    if (u) u.wfSpend = 0; if (!u || !A || !L.isSpell(A)) return;
    if (u.st) u.st.chanting = Math.max(u.st.chanting || 0, 2);
    for (const w of units) { if (!w.witchfire || w.hp <= 0 || w.team === u.team) { w.spellHit = false; continue; }
      const near = w.spellHit || (at && dist(w, at) <= WF().radius), n = (near ? 1 : 0) + (near && w.spellHit && w.st.unbent > 0 ? 1 : 0) + (u.st && u.st.nulled > 0 ? 1 : 0);
      L.wfGain(w, n); w.spellHit = false; }
  };
  L.wfTurnEnd = u => { if (!u || !u.witchfire) return; if (!u.wfGained && u.wf > 0) u.wf--; u.wfGained = false; };
  // Break the Word: the foe ready to strike a caster within 2 (and spend his readiness), or null
  L.wordBreaker = (u, A, units, dist) => { if (!u || !L.isSpell(A) || A.k === 'self') return null;
    const w = units.find(f => f.hp > 0 && f.team !== u.team && f.st && f.st.break_word > 0 && dist(f, u) <= 2); if (w) { w.st.break_word = 0; w.broke = null; return w; } const s = L.nw.breaker(u, units); if (s) { s.st.spellbreak = 0; s.broke = 'spellbreaker_arrow'; } return s; };
  // Seize the Breath and Pyre: mana taken from the target after a hit
  L.manaHit = (u, h, A) => { if (!u || !h || !A) return 0;
    if (A.burnMana) { const n = h.mana || 0; h.mana = 0; return n; }
    const D = A.drainMana; if (!D) return 0; const n = Math.min(D.cap, Math.floor((h.mana || 0) * D.pct)); h.mana = (h.mana || 0) - n;
    if (u.manaMax) u.mana = Math.min(u.manaMax, (u.mana || 0) + Math.floor(n * D.gain)); if (n >= D.wfAt) L.wfGain(u, 1); return n; };
  L.debtMult = u => 1 + (u && u.debt && u.max ? u.debt / u.max : 0);          // +1% damage per 1% of max HP owed
  L.debtRepay = (u, dealt) => { if (u.debt && dealt > 0) u.debt = Math.max(0, u.debt - Math.max(1, Math.round(dealt * DEBT().repay))); };
  L.debtInterest = u => { if (!u.debt) return 0; const n = Math.min(Math.max(1, Math.round(u.debt * DEBT().interest)), u.hp - 1); if (n > 0) u.hp -= n; return Math.max(0, n); };   // never below 1 HP
  L.dotCount = (t, k) => t && t.st && t.st[k] ? L.dotInsts(t.st[k]).length : 0;
  // ---- Stormcaller: Storm Charge, the Lightning Rod and the Thunderstorm ----
  L.voltGain = (u, n) => { u.volts = Math.min(G().combatRules.volts.max, (u.volts || 0) + n); };
  L.voltSpend = u => { const n = u.volts || 0; u.volts = 0; return n; };
  L.rodLay = (rods, u, x, y, turns) => { for (let i = rods.length - 1; i >= 0; i--) if (rods[i].owner === u) rods.splice(i, 1); rods.push({ x, y, team: u.baseTeam, owner: u, turns }); };
  L.rodOf = (rods, u) => rods.find(r => r.owner === u) || null;
  L.stormLay = (storms, u, a, x, y, A) => {
    const T = A.tempest, extra = Math.min(T.maxExtra, Math.floor((u.volts || 0) / T.voltsPerBolt));
    u.volts = (u.volts || 0) - extra * T.voltsPerBolt;
    for (let i = storms.length - 1; i >= 0; i--) if (storms[i].owner === u) storms.splice(i, 1);
    storms.push({ x, y, team: u.baseTeam, owner: u, a, turns: T.turns, bolts: T.bolts + extra, radius: A.radius });
  };
  // A discharge from a Stormcaller bolt arcs to the foes beside its target for half.
  L.arcTargets = (A, units, t, dist) => A && A.storm ? units.filter(f => f !== t && f.team === t.team && !f.totem && f.hp > 0 && dist(f, t) === 1) : [];
  // As the caster's turn starts, its Rod charges and its storms strike.
  // env = { rods, storms, units(), dist(a, b), inb(x, y), width, height, rand(), cast(u, a) (names the skill being resolved), power(u, a), strike(u, f, n, label), apply(f, fx), say(text), bolt(x, y) }
  L.skyTurn = (env, u) => {
    const foes = () => env.units().filter(f => f.team !== u.baseTeam && f.hp > 0 && !f.totem);
    const all = () => env.units().filter(f => f.hp > 0 && !f.totem);
    const pick = a => a[Math.floor(env.rand() * a.length)];
    const rod = L.rodOf(env.rods, u);
    if (rod) {
      env.cast(u, 'lightning_rod');
      for (const f of all().filter(f => env.dist(f, rod) <= 2)) { if (f.team !== u.baseTeam) L.voltGain(u, 1); env.apply(f, { static: 3 }); }
    }
    for (const s of env.storms.filter(s => s.owner === u)) {
      env.cast(u, s.a);
      const hexes = []; for (let y = 0; y < env.height; y++) for (let x = 0; x < env.width; x++) if (env.inb(x, y) && env.dist({ x, y }, s) <= s.radius) hexes.push({ x, y });
      for (let i = 0; i < s.bolts && u.hp > 0 && hexes.length; i++) {
        const inside = foes().filter(f => env.dist(f, s) <= s.radius), charged = inside.filter(f => f.st.static > 0), byRod = rod ? inside.filter(f => env.dist(f, rod) <= 1) : [];
        const at = charged.length ? pick(charged) : byRod.length ? pick(byRod) : pick(hexes), c = { x: at.x, y: at.y };
        env.bolt(c.x, c.y);
        const hit = all().filter(f => env.dist(f, c) <= 1).map(f => [f, 1]); // the bolts seek foes, but burn whoever is there
        if (rod && env.dist(c, rod) <= 1) for (const f of all()) if (env.dist(f, rod) <= 1 && !hit.some(h => h[0] === f)) hit.push([f, 0.5]);
        for (const [f, share] of hit) { if (f.hp <= 0) continue; env.cast(u, s.a); env.strike(u, f, Math.max(1, Math.round(env.power(u, s.a) * share)), 'thunderstorm'); if (f.hp > 0) env.apply(f, { static: 3 }); }
        if (hit.some(h => h[0].team !== u.baseTeam)) L.voltGain(u, 1);
      }
      s.turns--;
    }
    if (rod) rod.turns--;
    for (const list of [env.rods, env.storms]) for (let i = list.length - 1; i >= 0; i--) if (list[i].turns <= 0) list.splice(i, 1);
  };
  // ---- Songweaver: a song replays, free, as the singer's next turn starts. Recasting refreshes it; Silence stops it. ----
  const encores = new WeakMap();
  L.encoreOf = (A, u, so) => { if (so && so.half) return L.nw.half(A); if (so && so.wide) return L.nw.further(L.encoreOf(A, u), so.wide); const k = u && L.pv.poet(u) || 0; if (k) { const B = L.encoreOf(A), up = v => typeof v === 'number' ? v * (1 + k) : v; return Object.assign({}, B, B.parts ? { parts: B.parts.map(p => Object.assign({}, p, { k: up(p.k) })) } : null); }
    let v = encores.get(A); if (!v) { v = Object.assign({}, A, A.encore, { encore: null, cd: 0 }); encores.set(A, v); } return v; };
  L.songStart = (u, a, A, t, tile) => { if (!A.encore) return; u.songs = (u.songs || []).filter(s => s.a !== a); const at = tile || t || u; u.songs.push({ a, x: at.x, y: at.y, t: A.encore.followTarget ? t || null : null }); };
  L.songsDue = u => { const s = (u.songs || []).concat(L.nw.playDue(u)); u.songs = []; return u.st.silence > 0 ? [] : s; };

  // ---- Fear (design/build_spec_2026-12-22.md): who frightened a unit is kept on it (t.fearBy). It may not move closer to them or target them; nothing else is barred. ----
  L.fearAdd = (t, src) => { if (!(t.st.fear > 0)) t.fearBy = []; if (src && src !== t && !(t.fearBy = t.fearBy || []).includes(src)) t.fearBy.push(src); };   // call before the status is set
  L.fearMove = (from, to, k) => { if (k !== 'fear') return; if (!(to.st.fear > 0)) to.fearBy = []; for (const s of from.fearBy || []) L.fearAdd2(to, s); from.fearBy = []; };   // a skill that hands the status on hands its source on too
  L.fearAdd2 = (t, s) => { if (s !== t && !t.fearBy.includes(s)) t.fearBy.push(s); };
  L.fearOf = u => (u && u.st && u.st.fear > 0 && u.fearBy || []).filter(s => s.hp > 0);
  L.fears = (u, t) => L.fearOf(u).includes(t);
  // may u, moving from where it stands, pass over or end on x,y? src: L.fearOf(u), worked out once by the caller
  L.fearOk = (src, u, x, y, dist) => !src.length || src.every(s => dist({ x, y, size: u.size }, s) >= dist(u, s));
  // ---- Casts: aimed at a unit (the cast follows it) or at a hex, empty ones included. Both engines keep u.cast = { a, t, tile, meter, need, ... }: t is the unit followed, tile where it would land now. ----
  // how a skill's cast can be aimed: 'unit' (one target), 'area', or null (no cast time, centred on the caster, or a summon)
  L.castAims = A => !A || !(A.ct > 0) || A.self || A.corpse || !['dmg', 'debuff', 'heal', 'buff'].includes(A.k) ? null : A.area ? 'area' : 'unit';
  L.castNeed = (u, A) => { const C = G().combatRules.cast; return Math.ceil(Math.max(C.minThreshold, Math.min(C.maxCt, A.ct) - (u.castHaste || 0) - L.pv.haste(u))); };
  // may u's cast of A follow t? Never one it fears; an attack never its caster; a buff only its own side
  L.castFollows = (u, A, t) => !!t && !L.fears(u, t) && (A.k === 'buff' ? t.team === u.team && !t.totem : A.k === 'heal' ? !t.totem : (L.castAims(A) === 'area' || t !== u) && !t.gate && (A.k === 'dmg' || !t.totem));
  // keeps each cast on the unit it follows; one that fell or went out of sight leaves the cast on the hex it was last seen on
  L.castTrack = (units, hidden) => { for (const u of units) { const c = u.cast; if (!c || !c.t || c.boss) continue; const t = c.t;
    if (t.hp <= 0 || t.dead || (t.baseTeam !== u.baseTeam && hidden(t, u))) c.t = null; else if (!c.tile || c.tile.x !== t.x || c.tile.y !== t.y) c.tile = { x: t.x, y: t.y }; } };
  L.castLeave = (units, t) => { for (const u of units) if (u.cast && u.cast.t === t && !u.cast.boss) { u.cast.t = null; u.cast.tile = { x: t.x, y: t.y }; } };   // t is falling where it stands
  // who a one-target cast left on a hex strikes: whoever stands there, friend or foe (friendly_fire.md); nobody unseen, and never its own caster with an attack
  L.castFinds = (u, A, o, hidden) => { if (!o || o.hp <= 0 || o.gate || (o.baseTeam !== u.baseTeam && hidden(o, u))) return null; if (A.k === 'dmg') return o === u ? null : o; if (o.totem) return null; return A.k === 'debuff' ? (o === u ? null : o) : A.k === 'buff' && o.team !== u.team ? null : o; };

  // =====================================================================================
  // Passives with rules of their own (design/build_spec_2026-12-22.md, phase 2; texts and numbers in passives.js). A unit's passives are in u.pas (a Set,
  // innate and slotted). Each engine sets L.pv.env for its battle: { units(), dist(a, b), ht(x, y), round(), active(), cur(), apply(t, fx, src), heal(t, n, src),
  // shield(t, n), loss(t, n, src), elem(src, t, power, element, label), strike(w, t), push(t, from, hexes, src), ap(n), hidden(t, v), nbrs(x, y), ground(u), fields(), rand(), say(text) }.
  // Units taken outside a battle (the shell's previews) have no u.pas and no env, and every rule here is then silent.
  // =====================================================================================
  const PV = L.pv = { env: null, st: {} }, num = id => (G().passives[id] || {}).n || {};
  const has = PV.has = (u, id) => !!(u && u.pas && u.pas.has(id));
  PV.reset = env => { PV.env = env; PV.st = { tempo: null, torch: {} }; };
  const on = () => PV.env, near = (u, r, f) => on().units().filter(w => w !== u && w.hp > 0 && !w.totem && !w.obj && on().dist(w, u) <= r && f(w));
  const allies = (u, r) => near(u, r, w => w.team === u.team), foesBy = (u, r) => near(u, r, w => w.team !== u.team);
  const harmed = t => { const S = SSR(); return Object.keys(S).some(k => S[k].negative && (S[k].tick ? t.st[k] : t.st[k] > 0)); };
  PV.elementOf = A => { const p = partsOf(A).find(x => x.element); return p ? p.element : (A && A.tags || []).find(t => t in PENALTY()) || null; };
  let pen = null; const PENALTY = () => { if (!pen) { pen = {}; const S = SSR(); for (const k in S) if (S[k].resElement && S[k].resPerStack < 0) pen[S[k].resElement] = k; } return pen; };
  // ---- standing numbers ----
  PV.guardArmor = t => { if (!t || !t.pas) return 0; let a = 0;
    if (t.hitSet && has(t, 'battle_tested')) a += num('battle_tested').armor * Math.min(num('battle_tested').max, t.hitSet.size);
    if (t.still && has(t, 'still_point')) a += num('still_point').armor;
    a += L.rune.held(t, 'cold') * G().combatRules.runes.armor;   // a held Frost rune
    if (on() && has(t, 'dread_armor')) a += num('dread_armor').armor * Math.min(num('dread_armor').max, foesBy(t, 1).filter(harmed).length);
    return a; };
  PV.guardRes = t => t && t.still && has(t, 'still_point') ? num('still_point').armor : 0;
  PV.cut = t => !on() || !t || !t.st || t.totem || t.obj ? 0 : (al => al.length && (has(t, 'shield_brother') || al.some(w => has(w, 'shield_brother'))) ? num('shield_brother').cut : 0)(PV.any('shield_brother') ? allies(t, 1) : []);
  PV.any = id => !!on() && on().units().some(w => has(w, id));   // a cheap way out when nobody has it
  PV.crit = u => (u && u.breathCrit || 0) * (num('measured_breath').crit || 0);
  PV.sureCrit = (u, A) => !!(u && L.isSpell(A) && has(u, 'from_nowhere') && (u.nowhere || (u.st && u.st.vanish > 0)));
  PV.dealt = u => { if (!u || !u.pas) return 1; let m = 1;
    if (has(u, 'vow_of_mercy')) m *= num('vow_of_mercy').dealt;
    if (on() && has(u, 'thick_of_it')) m *= 1 + num('thick_of_it').per * Math.min(num('thick_of_it').max, foesBy(u, 1).filter(f => !on().hidden(f, u)).length);
    if (has(u, 'lone_wolf') && PV.alone(u)) m *= num('lone_wolf').mult;
    return m; };
  PV.give = u => (has(u, 'vow_of_mercy') ? num('vow_of_mercy').give : 1) * (on() && has(u, 'chorus') && allies(u, 1).length >= 2 ? num('chorus').give : 1);
  PV.haste = u => has(u, 'standing_ritual') && !u.movedAny ? num('standing_ritual').haste : 0;
  PV.reach = (u, A) => A && A.r > 1 && u && L.shooter(u.wpn) && has(u, 'spellstring') && L.isSpell(A) && !A.self && !L.usesWeapon(A) ? Math.max(0, (u.wpn.r || 0) - A.r) : 0;
  const kindOf = A => !A ? null : L.usesWeapon(A) ? 'w' : L.isSpell(A) ? 's' : null;
  PV.canShatter = (u, A, h) => !!(h && h.st && h.st.freeze > 0 && h.frozenBy && h.frozenBy.team === u.team && has(h.frozenBy, 'shatter_point') && L.usesWeapon(A) && !(on() && h.frozenIn && h.frozenIn === on().cur()));
  PV.hitMult = (u, A, h, dh) => { if (!on() || h.team === u.team && !h.totem) return 1; let m = L.nw.hitMult(u, h) * L.nw.hitMult6(u, h, A);
    if (has(u, 'demolisher') && (h.totem || h.obj || (h.st && h.st.shield > 0))) m *= num('demolisher').mult;
    if (has(u, 'from_on_high') && dh > 0) m *= 1 + num('from_on_high').per * Math.min(num('from_on_high').max, dh);
    if (has(u, 'syncopation')) { const k = kindOf(A); if (k && u.sync && u.sync !== k) m *= num('syncopation').mult; }
    if (h.leadBy && h.leadBy !== u && h.leadBy.team === u.team) m *= num('lead_by_example').mult;
    if (PV.canShatter(u, A, h)) m *= num('shatter_point').mult;
    return m; };
  // Spellfist: the finisher takes the last spell's element
  PV.finisher = (u, A) => A && A.finisher && u && u.fistEl && has(u, 'spellfist') && A.parts && !A.fisted ? Object.assign({}, A, { fisted: 1, parts: A.parts.map(p => Object.assign({}, p, { element: u.fistEl })) }) : A;
  // what a buff gives: Resonance's extra turn, stronger shields
  const TURNLESS = new Set(['shield', 'deathSave']);
  PV.buffFx = (u, A, fx) => { if (!fx || !u || !u.pas || !A || (A.k !== 'buff' && A.k !== 'self')) return fx; const g = PV.give(u), long = A.k === 'buff' && has(u, 'resonance'); if (g === 1 && !long) return fx; const o = {}, S = SSR();
    for (const k in fx) { let v = fx[k]; if (k === 'shield') v = Math.round(v * g); else if (long && !TURNLESS.has(k) && S[k] && !S[k].negative) v = Array.isArray(v) ? [v[0] + 1, ...v.slice(1)] : v + 1; o[k] = v; } return o; };
  PV.poet = u => has(u, 'war_poet') ? num('war_poet').per * Math.min(num('war_poet').max, u.poet || 0) : 0;
  // Walking Totem: the last totem's aura goes where the Shaman goes
  PV.walks = totems => totems.length > 0 || PV.any('walking_totem');
  PV.walkers = () => !on() ? [] : on().units().filter(w => w.walkTotem && has(w, 'walking_totem')).map(w => ({ hp: 1, x: w.x, y: w.y, totem: w.walkTotem.kind, pulse: Math.round((w.walkTotem.pulse || 0) * num('walking_totem').share), baseTeam: w.baseTeam, team: w.team, owner: w, n: w.walkTotem.n }));
  // Living Cover: is the ally a on the hex just before t, on the straight way from s?
  PV.covered = (s, t, A, team) => { if (!on() || !t || t.totem || !A || (A.k !== 'dmg' && A.k !== 'debuff') || A.area && A.area !== 'chain') return false;
    const d = on().dist(s, t); if (d < 2 || t.team === team) return false; if (L.nw.barred(s, t)) return true; if (!PV.any('living_cover')) return false;
    const c = p => ({ q: p.x - (p.y - (p.y & 1)) / 2, r: p.y }), a = c(s), b = c(t), f = (d - 1) / d, q = a.q + (b.q - a.q) * f, r = a.r + (b.r - a.r) * f;
    let x = Math.round(q), z = Math.round(r), y = Math.round(-q - r); const dx = Math.abs(x - q), dy = Math.abs(y + q + r), dz = Math.abs(z - r); if (dx > dy && dx > dz) x = -y - z; else if (dz >= dy) z = -x - y;
    const hx = x + (z - (z & 1)) / 2; return on().units().some(w => w !== t && w.team === t.team && w.x === hx && w.y === z && has(w, 'living_cover')); };
  // Afterimage flanks from anywhere; Pack Tactics (yours, or your owner's) when you and any other ally both stand next to the foe
  PV.flanks = (u, t) => !!u && !!t && t.team !== u.team && (!!(u.pas && u.afterimg) || !!on() && (has(u, 'pack_tactics') || has(u.owner, 'pack_tactics')) && on().dist(u, t) === 1 && near(t, 1, w => w !== u && w.team === u.team).length > 0);
  PV.alone = u => !!on() && !allies(u, num('lone_wolf').r).length;
  PV.noHeal = (u, m) => m !== u && has(m, 'lone_wolf') && m.team === u.team && PV.alone(m);   // Lone Wolf: out of reach of friends, out of reach of their heals
  // ---- mana ----
  const mana = (u, pct) => { if (u.manaMax) u.mana = Math.min(u.manaMax, u.mana + Math.max(1, Math.round(u.manaMax * pct / 100))); };
  PV.bloodCost = (u, short) => Math.max(1, Math.ceil(u.max * num('blood_casting').hp * short));
  PV.bloodPays = (u, short) => short > 0 && has(u, 'blood_casting') && u.hp > PV.bloodCost(u, short);
  PV.payMana = (u, mc) => { const short = mc - u.mana; if (!PV.bloodPays(u, short)) return mc; const n = PV.bloodCost(u, short); u.hp -= n; on() && on().say(`${u.n} pays ${n} HP for the spell`); return u.mana; };
  PV.cleansed = c => { const s = c > 0 && on() && on().cur(), u = s && s.u; if (u && has(u, 'faithful')) mana(u, num('faithful').mana * c); };
  // ---- the turn ----
  PV.turnStart = u => { u.hitSet = null; u.still = false; u.attacked = false; u.breathCrit = u.breath || 0; u.breath = 0; u.tempoMv = 0; u.firstHit = false; u.lingered = false; if (!on() || u.follows || u.obj) return 0; L.nw.turnStart(u);
    const T = PV.st.tempo; PV.st.tempo = null; if (T && T.u !== u && T.u.hp > 0 && T.u.baseTeam === u.baseTeam) u.tempoMv = 1;
    let ap = u.pvAP || 0; u.pvAP = 0; const by = PV.st.torch[u.baseTeam]; if (by && by !== u && !u.owner) { PV.st.torch[u.baseTeam] = null; ap++; on().say(`${u.n} takes the torch from ${by.n} (+1 AP)`); }
    return ap; };
  PV.turnEnd = (u, left) => { if (!on()) return; left = Math.max(0, left);
    if (left && has(u, 'stored_breath')) mana(u, num('stored_breath').mana * left);
    if (has(u, 'measured_breath')) u.breath = left;
    if (has(u, 'still_point') && !u.attacked) u.still = true;
    if (left >= num('pass_the_torch').ap && has(u, 'pass_the_torch')) PV.st.torch[u.baseTeam] = u;
    if (has(u, 'tempo')) PV.st.tempo = { u };
    if (has(u, 'overgrown') && PV.onOwnGround(u)) on().apply(u, { thorns: num('overgrown').turns }, u);
    u.tempoMv = 0; };
  PV.onOwnGround = (u, p) => on().fields().some(g => g.owner === u && g.x === (p || u).x && g.y === (p || u).y);
  // Serene Aura: after the usual countdown, a second one for the harmful statuses of a unit beside the holder
  PV.fade = (u, keys, gone) => { if (!PV.any('serene_aura') || !allies(u, 1).some(w => has(w, 'serene_aura'))) return; const S = SSR(); for (const k of keys) if (S[k].negative && u.st[k] > 0 && --u.st[k] <= 0) gone(k); };
  // ---- using a skill ----
  PV.before = (u, A, t, tile) => { u.aimAt = t ? { x: t.x, y: t.y, unit: t } : tile ? { x: tile.x, y: tile.y } : null;   // a release opens toward where the strike was aimed, whatever became of the foe
    u.actHit = new Set(); u.attuned = new Set(); u.leyline = false; if (A && A.k === 'dmg') u.attacked = true; if (on()) L.nw.before(u, A, t); };
  PV.used = (u, A) => { if (A && L.isSpell(A) && on() && has(u, 'tailwind')) u.st.quick = Math.max(u.st.quick || 0, 2); };
  PV.after = (u, A) => { if (!on() || !A) return; const aim = u.aimAt; u.aimAt = null; L.rune.after(u, A, aim); RW.after(u, A, aim); L.nw.after(u, A, aim); L.nw.after6(u, A, aim); const n = u.actHit ? u.actHit.size : 0, k = kindOf(A);
    if (n >= 2 && has(u, 'line_breaker')) on().shield(u, Math.max(1, Math.round(num('line_breaker').shield * u.pa)));
    if (k === 'w' && n) { u.afterimg = false; if (u.primed && u.primedUsed) u.primed = null; u.primedUsed = false; }
    if (k) u.sync = k; u.nowhere = false;
    if (L.isSpell(A) && !L.usesWeapon(A) && has(u, 'spell_primer')) { const e = PV.elementOf(A); if (e && PENALTY()[e]) u.primed = PENALTY()[e]; }
    PV.lasting(); };
  PV.lasting = () => { if (!PV.any('lasting_ground')) return; for (const e of on().fields()) if (e.owner && !e.longer && has(e.owner, 'lasting_ground')) { e.longer = true; e.turns += num('lasting_ground').turns; } };
  // after a buff: Crowd Work, Reflected. enchant(t, turns): the engine's way to lay the same enchantment
  PV.buffed = (u, A, grp, enchant) => { if (!on() || !A || A.k !== 'buff') return; const others = grp.filter(m => m !== u && m.team === u.team && !m.totem && !m.obj);
    if (others.length >= 2 && has(u, 'crowd_work')) { const c = L.manaCost(A, u); if (c > 0 && u.manaMax) u.mana = Math.min(u.manaMax, u.mana + Math.round(c * num('crowd_work').share)); }
    if (others.length && !grp.includes(u) && has(u, 'reflected')) { const fx = L.wardFx(u, A) || {}, o = {}, S = SSR();
      for (const k in fx) { const v = fx[k]; if (k === 'shield') o[k] = Math.max(1, Math.round(v / 2)); else if (S[k] && !S[k].negative && !TURNLESS.has(k) && k !== 'riding' && k !== 'runeward' && k !== 'grounding' && k !== 'intercept') { const h = Array.isArray(v) ? [Math.ceil(v[0] / 2), ...v.slice(1)] : Math.ceil(v / 2); if (Array.isArray(h) || !(u.st[k] >= h)) o[k] = h; } }
      if (Object.keys(o).length) on().apply(u, o, u);
      if (A.enchant && enchant) enchant(u, Math.max(1, Math.ceil((A.turns || 2) / 2))); } };
  PV.healed = (u, m) => { if (m !== u && m.team === u.team && has(u, 'lifted_spirits')) m.st.quick = Math.max(m.st.quick || 0, 1); };
  // ---- a hit that cost HP (or shield): called by hurt() beside onHit ----
  let reacting = false;
  PV.struck = (u, t, A) => { if (t.pas && u.team !== t.team && (t.flow || 0) > 0) L.flowBreak(t); if (on() && u.team !== t.team) { L.nw.struck(u, t, A); L.nw.counter(u, t, A); } if (t.runes) L.rune.answer(u, t, A); };
  PV.onHit = (u, t, d, A) => { if (!on() || t.totem || t.obj || u.team === t.team) return; L.nw.onHit(u, t, d, A); if (u.st.fire_tonic > 0 && u.tonicN) { const n = u.tonicN; u.st.fire_tonic = 0; u.tonicN = 0; if (t.hp > 0) on().elem(u, t, n, 'fire', 'fire_tonic'); } const E = on(), alive = t.hp > 0, wpn = L.usesWeapon(A), S = SSR(), P = PENALTY();
    if (PV.canShatter(u, A, t)) { t.st.freeze = 0; t.frozenBy = null; E.say(`${t.n} is shattered`); }
    if (t.leadBy && t.leadBy !== u && t.leadBy.team === u.team) t.leadBy = null;
    if (has(u, 'lead_by_example')) t.leadBy = u;
    RW.struck(u, t); if (u.actHit) u.actHit.add(t); if (has(u, 'battle_tested') && E.active() === u) (u.hitSet = u.hitSet || new Set()).add(t);
    if (has(u, 'tithe')) { const m = near(u, 99, w => w.team === u.team && w.hp < w.max && !PV.noHeal(u, w)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (m) E.heal(m, Math.max(1, Math.round(d * num('tithe').share)), u); }
    if (wpn) {
      if (has(u, 'mana_leech') && t.manaMax && t.mana > 0) { const n = Math.min(t.mana, Math.max(1, Math.round(t.manaMax * num('mana_leech').mana))); t.mana -= n; u.mana = Math.min(u.manaMax || 0, u.mana + n); }
      if (has(u, 'leyline_shot') && !u.leyline && Object.values(P).some(k => t.st[k] > 0)) { u.leyline = true; mana(u, num('leyline_shot').mana); }
      if (has(u, 'war_poet') && u.songs && u.songs.length) u.poet = Math.min(num('war_poet').max, (u.poet || 0) + 1);
      if (alive && u.wardEl) { const e = u.wardEl; u.wardEl = null; E.elem(u, t, Math.max(1, Math.round(num('spellward').k * u.ma)), e, 'spellward'); }
      if (alive && t.hp > 0 && u.primed) { E.apply(t, { [u.primed]: num('spell_primer').turns }, u); u.primedUsed = true; }
      if (alive && has(t, 'thornhide')) E.apply(t, { thorns: num('thornhide').turns }, t);
      if (alive && has(u, 'ground_eater')) PV.eat(u, t);
    }
    if (!alive || t.hp <= 0) return;
    if (has(u, 'attunement') && !(A && A.isAttack)) { const e = PV.elementOf(A); if (e && P[e] && partsOf(A).length && u.attuned && !u.attuned.has(t)) { u.attuned.add(t); if (E.rand() < num('attunement').chance) E.apply(t, { [P[e]]: num('attunement').turns }, u); } }
    if (has(u, 'lingering_wounds') && !u.lingered && (t.st.poison || t.st.bleed)) { u.lingered = true; for (const k of ['poison', 'bleed']) if (t.st[k]) { for (const i of L.dotInsts(t.st[k])) i.n++; if (t.st[k].inst) L.dotSum(t.st[k]); } }
    if (A && A.area && has(u, 'suppression')) { t.guard = false; t.armed = []; E.apply(t, { suppressed: 1 }, u); }
    if (E.active() === u && !u.firstHit) { u.firstHit = true; if (has(u, 'momentum') && (u.hexMoved || 0) >= num('momentum').hexes) E.push(t, u, 1, u); }
    if (!reacting && (t.st.stun > 0 || t.st.root > 0) && t.hp > 0) for (const w of near(t, 1, w => w !== u && w.team === u.team && has(w, 'pile_on') && w.pileRound !== E.round())) { if (t.hp <= 0) break; w.pileRound = E.round(); react(w, t, 'piles on'); } };
  const react = (w, t, verb) => { reacting = true; try { on().strike(w, t, verb); } finally { reacting = false; } };
  PV.eat = (u, t) => { const E = on(), n = num('ground_eater'), g = new Set(E.ground(u)), dot = Math.max(1, Math.round(n.dot * Math.max(u.pa, u.ma)));
    if (g.has('burn')) E.apply(t, { burn: [n.turns, dot] }, u); if (g.has('thorn') || g.has('briar')) E.apply(t, { bleed: [n.turns, dot] }, u);
    if (g.has('water')) E.apply(t, { static: 3 }, u); if (g.has('ice')) E.apply(t, { chill: 2 }, u);
    if (g.has('holy') && t.hp > 0) E.elem(u, t, Math.max(1, Math.round(n.holy * u.ma)), 'holy', 'ground_eater');
    if (g.has('vine')) { const f = near(t, 2, w => w.team === t.team && !E.hidden(w, u)).sort((a, b) => E.dist(a, t) - E.dist(b, t) || a.hp - b.hp)[0]; if (f) E.elem(u, f, Math.max(1, Math.round(n.lash * u.pa)), 'nature', 'ground_eater'); } };
  // ---- statuses: before and after applyFx ----
  PV.fxStart = t => ({ freeze: t.st.freeze > 0 });
  let spreading = false;
  PV.fxEnd = (t, fx, src, was) => { if (!on()) return; const S = SSR(), E = on(); if (src && t.st.freeze > 0 && !was.freeze) { t.frozenBy = src; t.frozenIn = E.cur(); }
    for (const k in fx) if (S[k] && S[k].negative && k !== 'fear') t.newest = [k, fx[k]];
    if (!src || spreading) return; spreading = true; try {
      if (fx.burn && t.st.burn && t.st.poison && src.team !== t.team && has(src, 'volatile_blood')) { const n = Math.max(0, L.dotInsts(t.st.poison).reduce((s, i) => s + L.dotDefence(t, 'poison', i.d), 0)); if (n) { E.say(`The poison in ${t.n} flares`); E.loss(t, n, src); } }
      if (fx.regen && src.team === t.team && has(src, 'creeping_growth') && t.st.regen) { const m = near(t, 1, w => w.team === t.team && !w.st.regen).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], v = fx.regen; if (m && typeof v[1] === 'number') E.apply(m, { regen: [v[0], Math.max(1, Math.round(v[1] * num('creeping_growth').share))] }, src); }
      if (fx.fear && t.st.fear > 0 && src.team !== t.team && has(src, 'spreading_dread') && t.newest) { const [k, v] = t.newest; if (!hard(k) && (S[k].tick ? t.st[k] : t.st[k] > 0)) for (const f of near(t, 1, w => w.team === t.team)) E.apply(f, { [k]: v }, src); }
    } finally { spreading = false; } };
  const hard = k => { const D = SSR()[k] || {}; return !!(D.skipsTurn || D.switchesTeam || ['confused', 'mez', 'charm', 'stun', 'freeze', 'fear', 'quarry', 'contract', 'judged'].includes(k)); };
  let chained = false;
  PV.discharged = (src, t) => { if (chained || !src || !has(src, 'chain_reaction')) return; chained = true; try { for (const f of near(t, 1, w => w.team === t.team)) on().apply(f, { static: 3 }, src); } finally { chained = false; } };
  // ---- shoves. info = { moved, hit: [x, y] of what stopped it, or null } ----
  PV.held = t => !!(t && t.st && t.st.shield > 0 && has(t, 'anchored'));
  PV.shoved = (t, src, info) => { if (!on() || t.hp <= 0 || t.totem || t.obj) return; const E = on();
    if (info.hit) { const w = E.units().find(w => w !== t && w.x === info.hit[0] && w.y === info.hit[1] && w.team !== t.team && has(w, 'anvil')); if (w) { E.say(`${t.n} breaks on ${w.n}`); E.loss(t, L.collisionDmg(t), w); if (t.hp <= 0) return; } }
    if (!src || src.team === t.team) return;
    if (has(src, 'off_balance') && (info.moved || info.hit)) E.apply(t, { exposed: num('off_balance').turns }, src);
    if (info.moved && !reacting) for (const w of near(t, 1, w => w !== src && w.team === src.team && has(w, 'follow_through') && !w.tf.follow_through)) { if (t.hp <= 0) break; w.tf.follow_through = true; react(w, t, 'follows through on'); } };
  // ---- deaths ----
  PV.fell = (v, killer) => { if (!on() || v.totem || v.obj) return; L.nw.fell(v, killer); const E = on(), S = SSR();
    for (const w of E.units()) { if (w === v) continue;
      if (w.quarry === v && has(w, 'blood_in_the_water')) { const f = E.units().filter(f => f !== v && f.hp > 0 && f.team === v.team && !f.obj && !E.hidden(f, w)).sort((a, b) => E.dist(a, v) - E.dist(b, v))[0]; if (f) { w.quarry = f; f.st.quarry = num('blood_in_the_water').turns; E.say(`${f.n} is ${w.n}'s new Quarry`); } }
      if (w.team === v.team && !v.owner && has(w, 'avenger')) { if (E.active() === w) E.ap(1); else w.pvAP = (w.pvAP || 0) + 1; if (killer && killer.hp > 0 && killer.team !== v.team) E.apply(killer, { judged: num('avenger').turns }, w); } }
    if (killer && killer.team !== v.team && has(killer, 'death_rattle')) { const f = E.units().filter(f => f !== v && f.hp > 0 && f.team === v.team && !f.obj).sort((a, b) => E.dist(a, v) - E.dist(b, v))[0];
      if (f) for (const k in S) if (S[k].negative && !hard(k)) { if (S[k].tick) { if (v.st[k]) for (const i of L.dotInsts(v.st[k])) E.apply(f, { [k]: [i.n, i.d] }, killer); } else if (v.st[k] > 0) for (let i = 0; i < Math.max(1, L.stacks(v, k)); i++) E.apply(f, { [k]: v.st[k] }, killer); } } };
  // ---- moving ----
  PV.trail = (u, path) => { if (has(u, 'pathfinder')) u.trail = new Set(path.map(p => p[0] + ',' + p[1])); };
  PV.trails = u => { if (!PV.any('pathfinder')) return null; const s = new Set(); for (const w of on().units()) if (w !== u && w.team === u.team && w.trail) for (const k of w.trail) s.add(k); return s.size ? s : null; };
  // Blood Scent: extra hexes, only to a hex nearer to a Bloodied foe. mv: the move asked for
  PV.scent = (u, mv, walk) => { if (!on() || !has(u, 'blood_scent') || mv !== walk || u.hasMovedThisTurn) return null; const B = G().combatRules.resourceCosts.bloodiedThreshold, fs = on().units().filter(f => f.team !== u.team && f.hp > 0 && f.hp <= f.max * B && !f.obj && !on().hidden(f, u)); if (!fs.length) return null;
    return { mv: num('blood_scent').mv, ok: (x, y) => fs.some(f => on().dist({ x, y }, f) < on().dist(u, f)) }; };
  // Teleport (user, 2027-01-01; as in FFT): a Move goes straight to its hex. Sure within Move, then `miss`% less for each hex beyond.
  PV.warps = u => has(u, 'teleport');
  PV.warpOdds = (u, x, y, mv, scent) => { if (scent === undefined) scent = PV.scent(u, mv, mv); return Math.max(0, 100 - num('teleport').miss * Math.max(0, on().dist(u, { x, y }) - mv - (scent && scent.ok(x, y) ? scent.mv : 0))); };
  // hex -> the one-step path reach() would give, nearest first; .odds: hex -> its chance. free(x, y): may it stand there. far: the gambles too (the AI takes only sure ones)
  PV.warpMap = (u, W, H, mv, free, far) => { const out = new Map(), odds = new Map(), scent = PV.scent(u, mv, mv), scare = L.fearOf(u), c = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x === u.x && y === u.y) continue; const p = PV.warpOdds(u, x, y, mv, scent); if (p > 0 && (far || p >= 100) && free(x, y) && L.fearOk(scare, u, x, y, on().dist)) c.push([on().dist(u, { x, y }), x, y, p]); }
    for (const [, x, y, p] of c.sort((a, b) => a[0] - b[0])) { out.set(x + ',' + y, [[x, y]]); odds.set(x + ',' + y, p); }
    out.odds = odds; return out; };
  // Shared Soul: what a summon is given
  PV.shared = (owner, slotted) => has(owner, 'shared_soul') ? (slotted || []).filter(p => p !== 'shared_soul').slice(0, 1) : [];
  // ---- what the screens say ----
  PV.words = u => { if (!u || !u.pas) return []; const o = L.rune.words(u).concat(RW.words(u), L.nw.words(u)), a = PV.guardArmor(u); if (a) o.push('+' + a + '% armor (passives and runes)'); if (u.breathCrit) o.push('+' + PV.crit(u) + '% crit'); if (u.primed) o.push('next weapon hit: ' + SSR()[u.primed].label); if (u.fistEl) o.push('next finisher: ' + u.fistEl); if (u.afterimg) o.push('next weapon hit flanks'); if (u.walkTotem && has(u, 'walking_totem')) o.push('carrying ' + u.walkTotem.n); return o; };
  // ---- the AI: what passives add to a skill on a foe, and to a hex. Values at level-1 scale, like the rest of ai.js ----
  PV.aiSkill = (u, A, t) => { if (!on()) return 0; let v = 0; const fx = A.fx || {}, shove = (A.triggers || []).some(g => (g.effects || []).some(e => e.type === 'push' || e.type === 'pull'));
    if (shove && !PV.held(t)) { if (has(u, 'off_balance')) v += 1.5; if (PV.any('follow_through') && near(t, 2, w => w !== u && w.team === u.team && has(w, 'follow_through') && !w.tf.follow_through).length) v += 2; }
    if ((fx.stun || fx.root) && near(t, 1, w => w !== u && w.team === u.team && has(w, 'pile_on')).length) v += 1.5;
    if (has(u, 'shatter_point') && (fx.freeze || fx.chill && L.stacks(t, 'chill') >= 2) && near(t, 5, w => w.team === u.team).length) v += 2;
    if (A.area && has(u, 'suppression') && t.guard) v += 2; if (has(u, 'lead_by_example') && t.leadBy !== u) v += 0.7; if (L.usesWeapon(A) && has(u, 'war_poet') && (u.songs || []).length && (u.poet || 0) < 3) v += 1;
    if (has(u, 'mana_leech') && L.usesWeapon(A) && t.manaMax && t.mana > 0) v += 0.5; if (has(u, 'death_rattle') && harmed(t)) v += 0.3;
    if (has(u, 'spreading_dread') && fx.fear) v += near(t, 1, w => w.team === t.team).length;
    const short = L.manaCost(A, u) - (u.mana || 0); if (short > 0 && has(u, 'blood_casting')) v -= PV.bloodCost(u, short) / (u.factor || 1) * (u.hp < u.max * 0.5 ? 1.5 : 1);
    return v; };
  PV.aiTile = (u, x, y) => { if (!on() || !u.pas) return 0; const E = on(), p = { x, y }; let v = 0; const mates = E.units().filter(w => w !== u && w.team === u.team && !w.totem && !w.obj), by = r => mates.filter(w => E.dist(w, p) <= r);
    if ((has(u, 'shield_brother') || PV.any('shield_brother') && by(1).some(w => has(w, 'shield_brother'))) && by(1).length) v += 1.2;
    if (has(u, 'lone_wolf') && mates.length) { const near2 = by(num('lone_wolf').r).length > 0, hurt = u.hp < u.max * 0.5 && mates.some(w => (w.ab || []).some(a => (G().abilities[a] || {}).k === 'heal')); v += hurt ? (near2 ? 2 : -1) : near2 ? -2 : 1; }   // hurt, with a healer about: back to where it can be healed
    if (has(u, 'pack_tactics') && E.units().some(f => f.team !== u.team && !f.obj && !f.totem && !E.hidden(f, u) && E.dist(f, p) === 1 && mates.some(w => E.dist(w, f) === 1))) v += 1;
    if (has(u, 'chorus') && by(1).length >= 2) v += 1.5; if (has(u, 'serene_aura')) v += Math.min(2, by(1).filter(harmed).length);
    v += RW.aiTile(u, x, y);
    if (has(u, 'overgrown') && PV.onOwnGround(u, p)) v += 1.5; if (has(u, 'ground_eater') && E.ground(Object.assign({}, u, p)).length) v += 1.5;
    return v; };

  // =====================================================================================
  // Rune Guard: runes (design/rune_guard.md; numbers in combatRules.runes). u.runes = { fire, cold, electric, arcane }: stacks held, kept until released.
  // Uses L.pv.env like the passives above. m.runeRes: what a release left on an ally, live while its Rune Ward status lasts.
  // =====================================================================================
  const RD = () => G().combatRules.runes, DRAWN = [['burn', 'fire'], ['chill', 'cold'], ['static', 'electric']];
  const RN = L.rune = {};
  const held = RN.held = (u, el) => (u && u.runes && u.runes[el]) || 0;
  RN.total = u => u && u.runes ? Object.values(u.runes).reduce((a, b) => a + b, 0) : 0;
  RN.gain = (u, el, n) => { const b = held(u, el), v = Math.min(RD().max, b + (n || 1)); if (v > b) { u.runes = Object.assign({}, u.runes, { [el]: v }); if (on()) on().say(`${u.n} holds ${RD().kinds[el].n} ${v}`); } return v > b; };
  // Percent resist the runes give against one element: his own, or what a release left on an ally
  RN.res = (t, el) => { if (!el || !t) return 0; const n = held(t, el); return Math.max(n ? RD().self[n] : 0, t.runeRes && t.st && t.st.runeward > 0 ? t.runeRes[el] || 0 : 0); };
  // The element a Rune Strike lets go: the one chosen, else the fullest he holds
  RN.which = (u, A, R) => { R = R || (u && u.runes) || {}; if (A && typeof A.release === 'string') return R[A.release] ? A.release : null; return Object.keys(RD().kinds).filter(k => R[k]).sort((a, b) => R[b] - R[a])[0] || null; };
  // Why a rune skill can't be used now ('' if it can)
  RN.block = (u, A) => typeof A.release === 'string' ? (held(u, A.release) ? '' : 'You hold no ' + RD().kinds[A.release].n + ' rune.') : A.rune ? (held(u, A.rune) >= RD().max ? 'You hold ' + RD().max + ' of that rune already.' : '')
    : A.retrace ? (!RN.total(u) ? 'You hold no rune.' : Object.keys(u.runes).every(k => !u.runes[k] || u.runes[k] >= RD().max) ? 'Every rune you hold is full.' : '') : '';
  RN.drawable = t => { const k = DRAWN.find(([s]) => SSR()[s].tick ? t.st[s] : t.st[s] > 0); return k || null; };
  // The hexes one rune covers on release, and the units on them: { foes, friends }
  RN.shape = (el, n) => RD().kinds[el].shape(n);
  RN.caught = (u, el, n, aim) => { const E = on(), all = E.caught(RN.shape(el, n), u, aim).filter(f => f !== u && !f.totem); return { foes: all.filter(f => f.team !== u.team), friends: all.filter(f => f.team === u.team && !f.obj) }; };
  // Every hex a release would cover: Set of 'x,y' (the aim preview)
  RN.tiles = (u, aim, A) => { const s = new Set(), el = RN.which(u, A); if (on() && el) for (const [x, y] of on().tiles(RN.shape(el, u.runes[el]), u, aim)) s.add(x + ',' + y); return s; };
  // What the held runes would do on release: [{ h, d }], d the burst damage after Resist (below zero: absorbed), null for a friend. Without Burn, detonation and chains.
  RN.forecast = (u, aim, A) => { const m = new Map(), el = RN.which(u, A); if (on() && el) { const n = u.runes[el], c = RN.caught(u, el, n, aim); for (const f of c.foes) m.set(f, (m.get(f) || 0) + L.elemHit(RD().power * n * u.ma, f, el)); for (const f of c.friends) m.set(f, null); } return [...m].map(([h, d]) => ({ h, d })); };
  RN.release = (u, aim, A) => {
    if (!on() || !RN.total(u) || u.hp <= 0) return; const E = on(), D = RD(), one = RN.which(u, A); if (!one) return; const R = { [one]: u.runes[one] }, rest = Object.assign({}, u.runes); delete rest[one]; u.runes = Object.values(rest).some(n => n > 0) ? rest : null;   // one element a strike (user, 2026-12-23)
    E.say(`${u.n} releases ${Object.keys(R).filter(k => R[k]).map(k => D.kinds[k].n + ' ' + R[k]).join(', ')}`);
    const got = Object.keys(D.kinds).filter(el => R[el]).map(el => ({ el, n: R[el], hit: RN.caught(u, el, R[el], aim) }));   // who is where, before anyone falls
    for (const { el, n, hit } of got) for (const m of hit.friends) if (m.hp > 0) { if (!(m.st.runeward > 0)) m.runeRes = {}; m.runeRes[el] = Math.max(m.runeRes[el] || 0, D.ally[n]); E.apply(m, { runeward: D.allyTurns }, u); if (el === 'arcane' && n >= 3) E.shield(m, Math.max(1, Math.round(D.wardShield * u.ma))); }
    for (const { el, n } of got) if (E.show) E.show(RN.shape(el, n), el, u, aim);
    for (const { el, n, hit } of got) { const p = Math.max(1, Math.round(D.power * n * u.ma)), done = new Set(hit.foes);
      for (const f of hit.foes) { if (u.hp <= 0) return; if (f.hp <= 0) continue; if (n >= 3 && el === 'arcane' && !f.obj) E.strip(f, 1);
        E.elem(u, f, p, el, 'rune_strike'); if (f.hp <= 0 || f.obj) continue;
        if (n >= 2) E.apply(f, D.kinds[el].fx(u.ma), u); if (n < 3 || f.hp <= 0) continue;
        if (el === 'fire' && f.st.burn) { const b = L.dotTotal(f.st.burn); f.st.burn = null; if (b > 0) { E.say(`${f.n}'s Burn detonates`); E.elem(u, f, b, 'fire', 'rune_strike'); } }
        if (el === 'cold') E.apply(f, { fatigue: 1 }, u); }
      if (el === 'electric' && n >= 3) for (const f of hit.foes) { const o = near(f, D.chain.radius, w => w.team === f.team && !done.has(w)).sort((a, b) => E.dist(a, f) - E.dist(b, f) || a.x - b.x || a.y - b.y)[0]; if (o) { done.add(o); E.say(`Lightning jumps to ${o.n}`); E.elem(u, o, Math.max(1, Math.round(p * D.chain.share)), el, 'rune_strike'); } } } };
  // After a skill resolved (PV.after): what the rune skills do
  RN.after = (u, A, aim) => { if (!on() || u.hp <= 0) return; const E = on();
    if (A.rune) RN.gain(u, A.rune);
    if (A.retrace) for (const el in u.runes || {}) if (u.runes[el]) RN.gain(u, el);
    if (A.release && aim) RN.release(u, aim, A);
    if (A.undertow) for (const f of near(u, A.undertow.radius, w => w.team !== u.team && !w.obj).sort((a, b) => E.dist(a, u) - E.dist(b, u) || a.x - b.x || a.y - b.y)) if (f.hp > 0 && E.dist(f, u) > 1) E.pull(f, u, A.undertow.hexes, u);
    if (A.drawOut && aim && aim.unit) { const t = aim.unit, k = RN.drawable(t); if (k) { t.st[k[0]] = SSR()[k[0]].tick ? null : 0; E.say(`${u.n} draws ${SSR()[k[0]].label} out of ${t.n}`); RN.gain(u, k[1]); } } };
  const ELEMS = A => [...new Set(partsOf(A).map(p => p.element).filter(Boolean))];
  // A foe's hit reaches t, whatever then becomes of its damage: Rune Catcher, Spellward (hurt() calls it before Resist)
  RN.touch = (u, t, A) => { if (!on() || !t || t.totem || u.team === t.team || !t.pas) return; const els = ELEMS(A); if (!els.length) return;
    if (has(t, 'spellward')) t.wardEl = els[0];
    if (has(t, 'rune_catcher')) { const c = t.caught = t.caught || new Map(), el = els.find(e => DRAWN.some(d => d[1] === e)); if (el && c.get(u) !== on().turn()) { c.set(u, on().turn()); RN.gain(t, el); } } };
  // Held runes answer a blow that cost HP: Fire burns a melee attacker, Storm sets any attacker's next turn back
  RN.answer = (u, t, A) => { if (!on() || u.hp <= 0 || u.team === t.team) return; const D = RD(), f = held(t, 'fire'), s = held(t, 'electric');
    if (s) u.meter -= D.shockBack * s; if (f && L.meleeHit(u, A, on().dist(u, t))) on().elem(t, u, Math.max(1, Math.round(D.burnBack * f * t.ma)), 'fire', 'fire_rune'); };
  // Grounding: half of an elemental spell's damage to an ally beside him goes to him, met by his own Resist. Returns what the ally is spared.
  RN.ground = (u, t, A, d) => { if (!on() || t.totem || t.obj || d < 2 || u.team === t.team || !A || !L.isSpell(A) || !ELEMS(A).length) return 0;
    const g = near(t, 1, w => w.team === t.team && w.st.grounding > 0)[0]; if (!g) return 0; const n = Math.floor(d / 2), el = ELEMS(A)[0];
    on().say(`${g.n} grounds ${n}`); RN.touch(u, g, A); on().elem(u, g, n, el, 'grounding'); return n; };
  RN.letsGo = (u, A) => { const el = RN.which(u, A); return el ? RD().kinds[el].n + ' ' + u.runes[el] : 'nothing'; };
  RN.words = u => { const o = []; if (RN.total(u)) o.push('runes: ' + Object.keys(RD().kinds).filter(k => held(u, k)).map(k => RD().kinds[k].n + ' ' + held(u, k)).join(', ')); if (u.wardEl) o.push('next weapon hit carries ' + u.wardEl); return o; };
  // ---- the AI ----
  const foesOf = u => on().units().filter(f => f.team !== u.team && !f.obj && !f.totem && !on().hidden(f, u));
  // What a release toward aim is worth now, at level-1 scale. R: the runes to weigh (default: those held)
  RN.worth = (u, aim, R, A) => { R = R || u.runes; if (!on() || !R) return 0; const els = A && typeof A.release === 'string' ? [RN.which(u, A, R)].filter(Boolean) : Object.keys(R).filter(k => R[k]); return els.length ? Math.max(...els.map(el => worthOf(u, aim, el, R[el]))) : 0; };   // the best single element, unless one is chosen
  const worthOf = (u, aim, el, n) => { const D = RD(), lvl = u.factor || 1; let v = 0; const n0 = n;
    { const h = RN.caught(u, el, n, aim), p = D.power * n * u.ma;
      for (const f of h.foes) { const d = Math.max(0, L.elemHit(p, f, el)); v += Math.min(d, f.hp) / lvl + (d >= f.hp ? 8 : 0); if (f.obj || n < 2) continue; v += el === 'cold' ? 1.5 + (L.stacks(f, 'chill') >= 2 ? 6 : 0) : el === 'electric' ? 1.5 + (L.stacks(f, 'static') >= 2 ? 6 : 0) : 1.5;
        if (n >= 3) v += el === 'cold' ? 3 : el === 'fire' ? 1.5 + (f.st.burn ? L.dotTotal(f.st.burn) / lvl * 0.7 : 0) : 2; }
      v += h.friends.length * n * 0.4; if (el === 'arcane' && n >= 3) v += h.friends.length * D.wardShield * u.ma / lvl * 0.6; }
    return v - n0 * 0.7; };   // a rune let go no longer guards him
  // What a rune skill is worth. left: AP in hand; cd: free cooldowns are checked by the caller
  RN.ai = (u, A, left) => { const E = on(); if (!E) return 0; const fs = foesOf(u), d0 = Math.min(99, ...fs.map(f => E.dist(f, u))), lvl = u.factor || 1;
    if (A.undertow) { const c = fs.filter(f => E.dist(f, u) === 2); return c.length ? 1.5 * c.length + (RN.total(u) >= 3 ? 1.5 * c.length : 0) : 0; }
    if (A.fx && A.fx.grounding) { if (u.st.grounding > 0) return 0; const c = near(u, 1, w => w.team === u.team && !w.obj).length, m = fs.filter(f => E.dist(f, u) <= 7 && (f.ab || []).some(a => { const X = G().abilities[a]; return X && X.k === 'dmg' && L.isSpell(X) && ELEMS(X).length; })).length; return c && m ? 1.5 + Math.min(2, c) * Math.min(2, m) : 0; }
    const strike = (u.ab || []).includes('rune_strike') && !(u.cd && u.cd.rune_strike > 0), aim = fs.filter(f => E.dist(f, u) <= 1)[0], soon = d0 <= (u.mv || 3) + 2;
    const add = els => { const R = Object.assign({}, u.runes); let guard = 0; for (const el of els) { const b = R[el] || 0; if (b >= RD().max) continue; R[el] = b + 1; const casters = fs.filter(f => E.dist(f, u) <= 7 && (f.ab || []).some(a => ELEMS(G().abilities[a]).includes(el))).length; guard += Math.min(3, casters * 1.2) + (el === 'cold' || el === 'electric' || el === 'fire' ? 0.6 : 0.2); }
      const gain = strike && aim ? Math.max(0, RN.worth(u, aim, R) - RN.worth(u, aim)) * (left - (A.c || 1) >= 2 ? 1 : 0.6) : 0; return (soon ? 2.5 : 1.5) + guard + gain + (A.fx && A.fx.holdline && d0 <= 1 && !(u.st.holdline > 0) ? 2 : 0); };
    if (A.rune) return add([A.rune]) + (A.fx && A.fx.shield ? A.fx.shield / lvl * (soon ? 0.6 : 0.15) : 0);
    if (A.retrace) { const els = Object.keys(u.runes || {}).filter(k => u.runes[k] && u.runes[k] < RD().max); return els.length ? add(els) : 0; }
    return 0; };

  // =====================================================================================
  // Class overhaul phase 4 (design/build_spec_2026-12-22.md): Warlord orders, Ascetic tether and Empty Vessel, Archer's Rain Mark, Marksman's Warning Shot,
  // Tracker's Drive the Prey and Spring, Warden's Root Walk. Uses L.pv.env. Keys on a skill: `choose` lists the variants a player picks from (each has `of`),
  // `place` is a skill aimed at one of the hexes L.rw.tiles gives, `cmd` an order, `command` what it costs.
  // =====================================================================================
  const RW = L.rw = { ordering: false, hop: false }, AB_ = () => G().abilities, CMD = () => G().combatRules.command;
  // A unit's skills with every choice opened up (Quiver -> its arrows), for whoever has to weigh them one by one
  RW.choices = (u, a) => { const A = AB_()[a]; if (!A || !A.choose) return null; if (A.ingredient || A.choose.some(k => AB_()[k].vial)) return A.choose.filter(k => (AB_()[k].mix || [AB_()[k].vial]).every(i => (u.ab || []).includes('mix_' + i))); if (!A.release) return A.choose; const h = A.choose.filter(k => L.rune.held(u, AB_()[k].release)); return h.length > 1 ? h : null; };   // Rune Strike asks only when he holds two elements or more
  RW.expand = (ab, u) => ab.some(a => AB_()[a] && AB_()[a].choose) ? [...new Set(ab.flatMap(a => RW.choices(u, a) || [a]))] : ab;
  RW.parent = a => (AB_()[a] && AB_()[a].of) || a;
  const group = (u, A) => A.of || Object.keys(AB_()).find(k => AB_()[k].choose && AB_()[k].choose[0] === (A.choose || [])[0]);
  // ---- Warlord ----
  RW.mark = u => u && u.cmdTarget && u.cmdTarget.hp > 0 && u.cmdTarget.st.command_mark > 0 ? u.cmdTarget : null;
  RW.nearBanner = (u, t) => !!on() && on().banners().some(b => b.owner === u && on().dist(b, t) <= 1);
  RW.canTake = (u, t) => !!on() && t !== u && t.hp > 0 && t.team === u.team && !t.totem && !t.obj && !t.follows && t.orderRound !== on().round() && !['stun', 'freeze', 'mez', 'charm', 'confused', 'dontAct'].some(k => t.st[k] > 0);
  // Whom an ordered ally attacks: the mark if it can, else the weakest foe it can reach
  RW.strikeAim = (u, w) => { const m = RW.mark(u); if (m && on().canAttack(w, m)) return m; return on().units().filter(f => f.team !== u.team && !f.obj && !f.totem && on().canAttack(w, f)).sort((a, b) => a.hp - b.hp || a.x - b.x || a.y - b.y)[0] || null; };
  RW.fighters = u => { const m = RW.mark(u); return !m ? [] : on().units().filter(w => RW.canTake(u, w) && on().canAttack(w, m)).sort((a, b) => on().dist(a, m) - on().dist(b, m) || a.x - b.x || a.y - b.y).slice(0, 2); };
  const order = (w, t) => { RW.ordering = true; try { on().strike(w, t, 'answers the order and strikes'); } finally { RW.ordering = false; } };
  // Called for every hit that cost HP: a Warlord whose mark an ally strikes gains Command, once a skill, and never from a strike he ordered
  RW.struck = (u, t) => { if (RW.ordering || !(t.st.command_mark > 0) || u.actHit && u.actHit.has(t)) return; for (const w of on().units()) if (w !== u && w.team === u.team && w.cmdTarget === t && (w.command || 0) < CMD().max) { w.command = (w.command || 0) + 1; on().say(`${w.n} gains Command (${w.command})`); } };
  // ---- Ascetic ----
  // The hexes strictly between him and his linked ally
  RW.tether = u => { const l = L.linkOf(u); if (!l || !on()) return []; const SH = window.GAME_SHAPES, a = SH.toCube(u.x, u.y), b = SH.toCube(l.x, l.y), n = on().dist(u, l), out = [];
    for (let i = 1; i < n; i++) { const f = i / n, q = a.q + (b.q - a.q) * f + 1e-6, r = a.r + (b.r - a.r) * f + 2e-6, s = -q - r; let x = Math.round(q), z = Math.round(r); const y = Math.round(s), dx = Math.abs(x - q), dy = Math.abs(y - s), dz = Math.abs(z - r);
      if (dx > dy && dx > dz) x = -y - z; else if (dz >= dy) z = -x - y; const h = SH.fromCube(x, z); out.push([h.x, h.y]); } return out; };
  RW.onTether = u => { const t = RW.tether(u); return t.length ? on().units().filter(f => f.team !== u.team && !f.obj && t.some(([x, y]) => f.x === x && f.y === y)) : []; };
  RW.karma = u => { if (u && (u.ab || []).includes('dragon_palm')) u.karma = Math.min(G().combatRules.link.karma, (u.karma || 0) + 1); };
  // Empty Vessel: who a foe's blow or harmful status on t strikes instead, or null
  RW.vessel = (t, src) => { if (RW.hop || !on() || !t || t.totem || !src || src.team === t.team) return null; return on().units().find(a => a !== t && a.st.vessel > 0 && L.linkOf(a) === t) || null; };
  // A debuff Transference moves: to the foe struck, or to one on the Tether when that one is down or has it already
  RW.passTo = (u, t, k) => { const has1 = f => SSR()[k].tick ? f.st[k] : f.st[k] > 0; if (t && t.hp > 0 && !has1(t)) return t; return RW.onTether(u).find(f => f !== t && !has1(f)) || (t && t.hp > 0 ? t : null); };
  // ---- skills aimed at a set of hexes ----
  const DIR6 = () => window.GAME_SHAPES.DIRS;
  const driven = (u, A) => { const q = u.quarry, E = on(); if (!q || q.hp <= 0 || !(q.st.quarry > 0) || q.pushImmune || q.size > 1 || E.blocked(q, 'forcedMove') || !E.inRange(u, A, q.x, q.y)) return []; const SH = window.GAME_SHAPES, c = SH.toCube(q.x, q.y), out = [];
    for (const [dq, dr] of DIR6()) { const from = SH.fromCube(c.q - dq, c.r - dr), P = E.pushPath(q, from, A.hexes || 2); P.steps.forEach((s, i) => { if (!out.some(o => o.x === s[0] && o.y === s[1])) out.push({ x: s[0], y: s[1], from, n: i + 1, P }); }); } return out; };
  RW.driven = driven;
  RW.takers = (u, A) => on().units().filter(t => RW.canTake(u, t) && !on().blocked(t, 'move') && (on().dist(u, t) <= CMD().range || RW.nearBanner(u, t)));
  RW.tiles = (u, A) => { const E = on(); if (!E) return []; if (L.nw.places[A.place]) return L.nw.places[A.place].tiles(u, A);
    if (A.place === 'drive') return driven(u, A).map(o => [o.x, o.y]);
    if (A.place === 'spring') return E.traps().filter(r => r.owner === u && AB_()[r.a].chain && E.inRange(u, A, r.x, r.y)).map(r => [r.x, r.y]);
    if (A.place === 'root') return E.wilds().some(w => w.owner === u && w.x === u.x && w.y === u.y) && !E.blocked(u, 'dash') ? E.wilds().filter(w => w.owner === u && !(w.x === u.x && w.y === u.y) && E.free(u, w.x, w.y)).map(w => [w.x, w.y]) : [];
    if (A.place === 'advance') { const t = u.orderFor; if (t && RW.takers(u, A).includes(t)) return [...E.reach(t, A.mv || 3).keys()].map(k => k.split(',').map(Number)); return RW.takers(u, A).map(t => [t.x, t.y]); }
    return []; };
  // Do it at (x, y). May return a promise (the game walks an ordered ally hex by hex).
  RW.place = (u, A, p) => { const E = on(); { const N = L.nw.places[A.place]; if (N) { const r = N.tiles(u, A).some(t => t[0] === p.x && t[1] === p.y) && (!N.first || u.orderFor) ? N.go(u, A, p) : undefined; u.orderFor = null; return r; } }
    if (A.place === 'drive') { const o = driven(u, A).find(o => o.x === p.x && o.y === p.y); if (!o) return; E.say(`${u.n} drives ${u.quarry.n}`); return void E.push(u.quarry, o.from, o.n, u); }
    if (A.place === 'spring') { const r = E.traps().find(r => r.owner === u && r.x === p.x && r.y === p.y && AB_()[r.a].chain); if (r) { E.say(`${u.n} springs ${AB_()[r.a].n}`); E.chain(r); } return; }
    if (A.place === 'root') { E.say(`${u.n} sinks into the roots`); return void E.leap(u, p.x, p.y); }
    if (A.place === 'advance') { const t = u.orderFor; u.orderFor = null; if (!t || !E.reach(t, A.mv || 3).has(p.x + ',' + p.y)) return; u.command = Math.max(0, (u.command || 0) - A.command); t.orderRound = E.round(); E.say(`${t.n} advances`); return E.walk(t, p.x, p.y, A.mv || 3); } };
  // ---- what stops a skill, and whom an order may go to ----
  const once = (u, A) => { const g = group(u, A); return g && u.onceAt && u.onceAt[g] === on().turn(); };
  RW.block = (u, A) => { if (!on()) return ''; { const b = L.nw.block(u, A); if (b) return b; }
    if (A.command && (u.command || 0) < A.command) return `Needs ${A.command} Command (you have ${u.command || 0}).`;
    if ((A.free || A.oncePerTurn) && (A.of || A.choose) && once(u, A)) return 'Once a turn.';
    if ((A.needsLink || A.onlyLink) && !L.linkOf(u)) return 'You have no linked ally.';
    if (A.cmd === 'fight') return !RW.mark(u) ? 'You have no mark.' : !RW.fighters(u).length ? 'No ally can reach your mark.' : '';
    if (A.place) { const f = u.orderFor; u.orderFor = null; const n = RW.tiles(u, A).length; u.orderFor = f; if (!n) return L.nw.places[A.place] ? L.nw.places[A.place].none : A.place === 'drive' ? 'No Quarry in range that can be pushed.' : A.place === 'spring' ? 'None of your traps is in range.' : A.place === 'root' ? 'Stand on ground you grew, with another hex of it free.' : 'No ally can take the order.'; }
    return ''; };
  RW.targetOk = (u, A, t) => !L.nw.targetOk(u, A, t) ? false : A.onlyLink ? t === L.linkOf(u) : A.cmd ? RW.canTake(u, t) && (A.cmd !== 'strike' || !!RW.strikeAim(u, t)) : true;
  RW.farOk = (u, A, t) => !!A.cmd && RW.nearBanner(u, t);   // orders reach anyone beside the banner
  // After a skill resolved (PV.after). aim: where it was pointed, with .unit when at someone
  RW.after = (u, A, aim) => { const E = on(); if (!E) return; const t = aim && aim.unit;
    if ((A.free || A.oncePerTurn) && A.of) (u.onceAt = u.onceAt || {})[A.of] = E.turn();
    if (A.cmdMark && t && t.hp > 0 && t.team !== u.team && !t.totem) { const o = RW.mark(u); if (o && o !== t) o.st.command_mark = 0; u.cmdTarget = t; E.apply(t, { command_mark: A.cmdMark }, u); }
    if (A.command) { u.command = Math.max(0, (u.command || 0) - A.command);
      if (A.cmd === 'hold' && t) { t.orderRound = E.round(); if (!(t.st.suppressed > 0)) t.guard = true; }
      if (A.cmd === 'strike' && t) { const f = RW.strikeAim(u, t); t.orderRound = E.round(); if (f) order(t, f); }
      if (A.cmd === 'fight') { const m = RW.mark(u); for (const w of RW.fighters(u)) { w.orderRound = E.round(); if (m && m.hp > 0) order(w, m); } } }
    if (A.warns && t) t.warnedBy = u;
    if (A.giveManaPct && t && t.manaMax) t.mana = Math.min(t.manaMax, t.mana + Math.max(1, Math.round(t.manaMax * A.giveManaPct)));
    if (A.k === 'dmg' && L.usesWeapon(A) && u.hp > 0 && L.linkOf(u) && (u.ab || []).includes('spirit_link')) for (const f of RW.onTether(u)) if (f.hp > 0) { E.say(`The Tether burns ${f.n}`); E.elem(u, f, Math.max(1, Math.round(G().combatRules.link.tether * u.pa)), null, 'spirit_link'); }
    if (A.spendKarma) u.karma = 0; };
  // ---- movement: Warning Shot stops a step that brings the warned foe nearer; a Rain Mark shoots whoever enters it ----
  RW.warn = (m, to) => { const w = m.st.warned > 0 && m.warnedBy; if (!w || !on() || w.hp <= 0 || w.team === m.team || on().dist(to, w) >= on().dist(m, w)) return false; m.st.warned = 0; on().say(`${m.n} is stopped by ${w.n}'s warning`); on().strike(w, m, 'shoots'); return true; };
  RW.rainLay = (rains, u, tiles, A, aim) => L.nw.zone(u, tiles, A, aim) ? undefined : A.smoke ? L.nw.lay(u, 'smoke', tiles, { turns: A.smoke }) : A.seed ? L.nw.lay(u, 'seed', tiles, { turns: 99, n: A.seed, heal: Math.max(1, Math.round(L.base(u, A) * PV.give(u))) }) : L.nw.lay(u, 'rain', tiles, { turns: 1, a: A.zone });
  RW.rainOn = (rains, m) => { const out = []; for (const r of rains) if ((r.kind === 'rain' || r.kind === 'arrow') && r.team !== m.team && r.owner.hp > 0 && r.tiles.has(m.x + ',' + m.y) && !r.hit.has(m)) { r.hit.add(m); out.push(r); } for (const r of out) if (r.kind === 'arrow') rains.splice(rains.indexOf(r), 1); return out; };
  RW.words = u => { const o = []; if (u.command) o.push('Command ' + u.command); if (RW.mark(u)) o.push('mark: ' + u.cmdTarget.n); if (u.karma) o.push('Karma ' + u.karma); return o; };
  // ---- the AI: leaning on a hex ----
  RW.aiTile = (u, x, y) => { const E = on(), w = u.st.warned > 0 && u.warnedBy; let v = 0; if (w && w.hp > 0 && E.dist({ x, y }, w) < E.dist(u, w)) v -= 5; for (const r of E.rains()) if ((r.kind === 'rain' || r.kind === 'linger') && r.team !== u.team && !r.hit.has(u) && r.tiles.has(x + ',' + y)) v -= 3; for (const r of E.rains()) if (r.tiles.has(x + ',' + y)) { if (r.kind === 'tree') v += 1.5; if (r.kind === 'fumes') v += r.harm ? -3 : r.team === u.team ? 1.5 : 0; if (r.kind === 'null' && (u.ab || []).some(a => AB_()[a] && L.isSpell(AB_()[a]))) v -= 4; } return v; };

  // =====================================================================================
  // Class overhaul phase 5 (design/build_spec_2026-12-22.md): the new skill or two of each class. Uses L.pv.env, and hangs off L.rw and L.pv like phase 4.
  // Unit state: vigilBy/vigilN, wildNext, plant {x, y, d}, lastTurn ('due' | 'on': Not Yet's turn), chainBy, trialBy, priceBy, cupBy/cupN, merged {pet, hp}, playing {a, x, y, n}, lastSong.
  // Clouds, seeds and Linger's ground live in the engines' `rains` list with a `kind`.
  // =====================================================================================
  const NW = L.nw = {}, AW = id => (AB_()[id] || {}), px = p => [p.x + (p.y & 1 ? 0.5 : 0), p.y * 0.8660254];
  const on5 = (u, k) => !!(u && u.st && u.st[k] > 0), fair = (u, t) => t.team !== u.team && !t.obj && !t.totem && !on().hidden(t, u);
  // ---- Wild Spark: the element of the next one is rolled ahead, so the player sees it ----
  const SPARKS = ['fire', 'cold', 'electric'], rollSpark = u => { if ((u.ab || []).includes('wild_spark') && !u.wildNext) u.wildNext = SPARKS[Math.floor(on().rand() * 3)]; };
  const sparked = new WeakMap(), kin = (n, r) => { source.set(n, source.get(r) || r); return n; };
  NW.shape = (u, r) => {   // the end of L.resolve: what the holder's state makes of a skill
    if (r.wildEl && u.wildNext) { let m = sparked.get(r); if (!m) sparked.set(r, m = {}); r = m[u.wildNext] || (m[u.wildNext] = kin(Object.assign({}, r, { n: r.n + ' (' + L.cap(u.wildNext) + ')', parts: r.parts.map(p => Object.assign({}, p, { element: u.wildNext })), tags: r.tags.map(t => t === 'fire' ? u.wildNext : t) }), r)); }
    if (falling(u) && NW.skies(r) && !r.skyfall) { let m = sparked.get(r); if (!m) sparked.set(r, m = {}); r = m.sky || (m.sky = kin(Object.assign({}, r, r.shot === 'bolt' ? { shot: 'lob' } : null, r.sky, { skyfall: 1 }), r)); }
    if (r.mix) r = NW.brew(u, r);
    return r; };
  // ---- Linger and Skyfall: metamagic for the next damage spell ----
  // Skyfall (design/wizard_metamagic.md): a straight bolt falls from overhead (`shot: 'lob'`), and a skill's own `sky` block says what else changes. A spell it can't change doesn't use it up.
  NW.shapes = A => !!A && A.k === 'dmg' && L.isSpell(A) && !A.isAttack;
  NW.skies = A => NW.shapes(A) && !!(A.skyfall || A.sky || A.shot === 'bolt');
  const falling = u => u.metaNow ? !!u.metaNow.skyfall : on5(u, 'skyfall');
  // ---- the Alchemist's mixtures (combatRules.mixtures): what Concentrate and Double Batch make of the next one ----
  const MXS = ['mx_strong', 'mx_wide', 'mx_fumes'], mx = (u, k) => u.metaNow ? !!u.metaNow[k] : on5(u, k);
  NW.brew = (u, r) => { const st = mx(u, 'mx_strong'), wd = mx(u, 'mx_wide'); if (!st && !wd || r.brewed) return r; const key = 'mx' + (st ? 1 : 0) + (wd ? 1 : 0); let m = sparked.get(r); if (!m) sparked.set(r, m = {}); if (m[key]) return m[key];
    const M = G().combatRules.mixtures, o = Object.assign({}, r, { brewed: 1 });
    if (st) { const k = 1 + M.strong, up = n => Math.max(1, Math.round(n * k)), amt = (r.parts || []).length || r.tonic || r.giveMana || Object.values(r.fx || {}).some(Array.isArray);
      if (r.parts) o.parts = r.parts.map(p => Object.assign({}, p, { k: p.k * k })); if (r.tonic) o.tonic = up(r.tonic); if (r.giveMana) o.giveMana = up(r.giveMana);
      if (!amt && r.stagger) o.stagger = up(r.stagger);
      if (r.fx) { o.fx = {}; for (const f in r.fx) { const v = r.fx[f]; o.fx[f] = Array.isArray(v) ? [v[0], up(v[1])] : f === 'shield' ? up(v) : amt ? v : v + 1; } } }
    if (wd) Object.assign(o, { area: 'splash', radius: 1, rimShare: M.rim });
    return m[key] = kin(o, r); };
  L.rimFx = (A, fx, m, ctr) => { const s = L.areaShare(A, m, ctr); return s === 1 || !fx || !fx.shield ? fx : Object.assign({}, fx, { shield: Math.max(1, Math.round(fx.shield * s)) }); };
  const brewed = (u, A, aim) => { const E = on(); u.lastMix = A.mix.join(); const wide = !!A.area, who = wide ? E.caught(A, u, aim) : aim.unit ? [aim.unit] : [], M = G().combatRules.mixtures, share = m => L.areaShare(A, m, aim);
    if (A.tonic) for (const m of who) if (m.team === u.team && m.st.fire_tonic > 0) m.tonicN = Math.max(1, Math.round(A.tonic * share(m)));
    if (A.blast) for (const m of who.slice().sort((p, q) => E.dist(q, aim) - E.dist(p, aim))) if (m.hp > 0 && !m.totem && !E.blocked(m, 'forcedMove')) { const mid = m.x === aim.x && m.y === aim.y; if (m !== u || !mid) E.push(m, mid || !wide ? u : { x: aim.x, y: aim.y }, 1, u); }
    if (u.metaNow && u.metaNow.mx_fumes && u.hp > 0) { const fx = A.fx || {}, dot = Object.values(fx).filter(Array.isArray).reduce((n, v) => n + v[0] * v[1], 0), st = {}; for (const k in fx) if (k !== 'shield' && !Array.isArray(fx[k])) st[k] = 1;
      const n = v => v > 0 ? Math.max(1, Math.round(v * M.cloud)) : 0, base = A.k === 'dmg' || A.k === 'heal' ? L.base(u, A) : 0;
      NW.lay(u, 'fumes', wide ? E.shape(u, A, aim) : [[aim.x, aim.y]], { turns: M.cloudTurns, name: A.n, harm: A.k === 'dmg' || A.k === 'debuff', el: PV.elementOf(A) || 'arcane', dmg: A.k === 'dmg' || A.k === 'debuff' ? n(base + (A.k === 'debuff' ? dot : 0)) : 0, heal: A.k === 'heal' ? n(base) : 0, shield: n(fx.shield || 0), mana: n(A.giveMana || 0), tonic: n(A.tonic || 0), st }); } };
  const breathe = (u, r) => { const E = on(); E.say(`${u.n} stands in the fumes`);
    if (r.dmg) E.elem(r.owner, u, r.dmg, r.el, 'fumes'); if (u.hp <= 0) return;
    if (r.heal && !PV.noHeal(r.owner, u)) E.heal(u, r.heal, r.owner); if (r.shield) E.shield(u, r.shield); if (r.mana && u.manaMax) u.mana = Math.min(u.manaMax, u.mana + r.mana);
    if (!r.hit.has(u)) { r.hit.add(u); if (Object.keys(r.st).length) { E.apply(u, r.st, r.owner); if (r.tonic) u.tonicN = r.tonic; } } };
  NW.meta = (u, A, meta) => { if (A && A.mix) { if (!MXS.some(k => on5(u, k))) return meta; const m = Object.assign({}, meta); for (const k of MXS) if (on5(u, k)) { m[k] = true; u.st[k] = 0; } return m; } const sky = on5(u, 'skyfall') && NW.skies(A); if (!NW.shapes(A) || !(on5(u, 'linger') || sky)) return meta; const m = Object.assign({}, meta);
    if (on5(u, 'linger')) { m.linger = true; u.st.linger = 0; } if (sky) { m.skyfall = true; u.st.skyfall = 0; } return m; };
  NW.skyMult = (u, A) => u && A && A.skyPower && !(u.metaNow ? u.metaNow.widen : on5(u, 'widen')) ? A.skyPower : 1;   // Lightning on one hex; widened to a burst it hits as usual
  // ---- buffs that can be lifted, best first ----
  const LOOT = ['deathSave', 'undying', 'shield', 'empowered', 'steeled', 'breath', 'orders', 'haste', 'evasion', 'thorns', 'regen', 'bloodthirst', 'warded', 'clarity', 'standfast', 'farsight', 'quick', 'feral', 'rage', 'focus', 'tranquil', 'unmovable', 'vanish'];
  NW.best = t => LOOT.find(k => SSR()[k] && (SSR()[k].tick ? t.st[k] : t.st[k] > 0)) || null;
  const pull = (t, k) => { const v = t.st[k], n = t.stk && t.stk[k]; t.st[k] = SSR()[k].tick ? null : 0; if (t.stk) t.stk[k] = 0; return { v, n }; };
  // ---- targeting ----
  NW.targetOk = (u, A, t) => !(L.freeCast(u, A) && t !== u.freeBlink.t) && NW.ok6(u, A, t) && !(t.totem === 'keg' && t.owner !== u) && !(A.fx && A.fx.soul_claim && (t.owner || t.obj || big(t))) && !(A.notSelf && t === u) && !(A.needsSt && !(t.st[A.needsSt] > 0)) && !(A.steals && !NW.best(t)) && !(A.k === 'debuff' && A.nw && t.totem) && !(A.nw && A.k === 'buff' && t.obj);
  NW.block = (u, A) => { const b6 = NW.block6(u, A); if (b6) return b6;
    if (A.onceFight && u.oncePer && u.oncePer.has(A.n)) return 'Once a fight.';
    if (A.playOn && !u.lastSong) return 'Play an area song first.';
    if ((A.finale || A.verseWide) && !(u.songs && u.songs.length)) return 'No verse is waiting.';
    if (A.follows && u.merged) return 'Your Warder is with you.';
    return ''; };
  // Smoke Pot, Plant the Shield: may s not aim at t from where it stands? (a foe, 2 or more hexes off)
  const inSmoke = t => on().rains().some(r => r.kind === 'smoke' && r.tiles.has(t.x + ',' + t.y));
  NW.behind = (w, d, t) => { const n = on().dist(w, t); if (!n || n > G().combatRules.standBehind) return false; const a = px(w), b = px(t), vx = b[0] - a[0], vy = b[1] - a[1]; return -(vx * d[0] + vy * d[1]) / Math.hypot(vx, vy) > 0.85; };
  NW.facing = (w, p) => { const a = px(w), b = px(p), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  NW.standing = w => !!(w.plant && w.hp > 0 && w.x === w.plant.x && w.y === w.plant.y);
  NW.barred = (s, t) => { const E = on(); if (inSmoke(t)) return true;
    return E.units().some(w => w !== t && w.team === t.team && NW.standing(w) && NW.behind(w, w.plant.d, t) && (() => { const f = NW.facing(w, s); return f[0] * w.plant.d[0] + f[1] * w.plant.d[1] > 0; })()); };
  NW.coneOf = (w, d) => { const o = [], E = on(), r = G().combatRules.standBehind; for (let y = w.y - r; y <= w.y + r; y++) for (let x = w.x - r - 1; x <= w.x + r + 1; x++) if (E.inb(x, y) && NW.behind(w, d, { x, y })) o.push([x, y]); return o; };
  // ---- places: { tiles(u, A) -> [[x, y]], go(u, A, p), none: why there is no hex }. Those in TWO ask for a unit first (u.orderFor), from first(u, A). ----
  const around = (c, r) => { const o = []; for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r - 1; x <= c.x + r + 1; x++) if (on().inb(x, y) && on().dist({ x, y }, c) <= r) o.push([x, y]); return o; };
  const line = (a, b) => { const SH = window.GAME_SHAPES, A = SH.toCube(a.x, a.y), B = SH.toCube(b.x, b.y), n = on().dist(a, b), out = [];
    for (let i = 1; i < n; i++) { const f = i / n, q = A.q + (B.q - A.q) * f + 1e-6, r = A.r + (B.r - A.r) * f + 2e-6, s = -q - r; let x = Math.round(q), z = Math.round(r); const y = Math.round(s), dx = Math.abs(x - q), dy = Math.abs(y - s), dz = Math.abs(z - r); if (dx > dy && dx > dz) x = -y - z; else if (dz >= dy) z = -x - y; const h = SH.fromCube(x, z); out.push([h.x, h.y]); } return out; };
  const stormOf = u => on().storms().find(s => s.owner === u), rifts2 = u => on().rifts().filter(r => r.owner === u);
  const big = t => t.size > 1 || t.bossDef || t.pushImmune;
  const byRift = (u, r) => on().units().filter(t => !t.obj && !big(t) && on().dist(t, r) === 1 && (t.team === u.team || !on().hidden(t, u)) && !on().blocked(t, 'forcedMove'));
  const PL = NW.places = {
    plant: { none: 'No side to face.', tiles: u => on().nbrs(u.x, u.y).filter(([x, y]) => on().inb(x, y)), go: (u, A, p) => { u.plant = { x: u.x, y: u.y, d: NW.facing(u, p) }; on().say(`${u.n} plants the shield`); } },
    rites: { none: 'No fallen ally in range.', tiles: (u, A) => on().corpses().filter(c => c.who && c.who.baseTeam === u.baseTeam && on().inRange(u, A, c.x, c.y)).map(c => [c.x, c.y]),
      go: (u, A, p) => { const E = on(), c = E.corpses().find(c => c.x === p.x && c.y === p.y); if (!c) return; c.until += A.bodyTurns; E.say(`${u.n} gives ${c.who.n} the last rites`); for (const m of E.units()) if (m.team === u.team && !m.totem && !m.obj && E.dist(m, p) <= 2) E.shield(m, Math.max(1, Math.round(A.ritesShield * PV.give(u)))); } },
    totem: { none: 'You have no totem that can move.', first: u => on().totems().filter(t => t.owner === u && NW.isAura(t)), tiles: (u, A) => { const E = on(), f = PL.totem.first(u, A), t = f.includes(u.orderFor) ? u.orderFor : null, to = t => around(t, A.hexes).filter(([x, y]) => E.free(u, x, y) && !E.rock(x, y)); return t ? to(t) : f.filter(t => to(t).length).map(t => [t.x, t.y]); },
      go: (u, A, p) => { const t = u.orderFor; t.x = p.x; t.y = p.y; on().say(`${t.n} walks`); } },
    puppet: { none: 'No foe in range can reach another.', first: (u, A) => on().units().filter(w => fair(u, w) && !big(w) && !L.fears(u, w) && on().inRange(u, A, w.x, w.y) && PL.puppet.marks(u, w).length), marks: (u, w) => on().units().filter(t => t !== w && fair(u, t) && on().canAttack(w, t)),
      tiles: (u, A) => { const f = PL.puppet.first(u, A); return f.includes(u.orderFor) ? PL.puppet.marks(u, u.orderFor).map(t => [t.x, t.y]) : f.map(t => [t.x, t.y]); },
      go: (u, A, p) => { const w = u.orderFor, t = PL.puppet.marks(u, w).find(t => t.x === p.x && t.y === p.y); if (t) on().strike(w, t, 'is made to strike'); } },
    keg: { none: 'No free hex in range.', tiles: (u, A) => { const E = on(); return around(u, A.r + 2).filter(([x, y]) => E.inRange(u, A, x, y) && E.free(u, x, y) && !E.rock(x, y)); },
      go: (u, A, p) => { const E = on(), T = E.totems(), old = NW.kegOf(u); if (old) { old.hp = 0; old.dead = true; T.splice(T.indexOf(old), 1); } const k = E.plant(u, A, 'powder_keg', p); k.turns = 3; k.team = u.team === 'P' ? 'E' : 'P'; } },
    trade: { none: 'You need a unit beside each of your two rifts.', first: u => { const r = rifts2(u); if (r.length < 2) return []; const a = byRift(u, r[0]), b = byRift(u, r[1]); return on().units().filter(t => a.includes(t) && b.some(o => o !== t) || b.includes(t) && a.some(o => o !== t)); },
      others: (u, t) => { const [p, q] = rifts2(u), a = byRift(u, p), b = byRift(u, q), o = new Set(); if (a.includes(t)) b.forEach(x => o.add(x)); if (b.includes(t)) a.forEach(x => o.add(x)); o.delete(t); return [...o]; },
      tiles: (u, A) => { const f = PL.trade.first(u, A); return f.includes(u.orderFor) ? PL.trade.others(u, u.orderFor).map(t => [t.x, t.y]) : f.map(t => [t.x, t.y]); },
      go: (u, A, p) => { const a = u.orderFor, b = PL.trade.others(u, a).find(t => t.x === p.x && t.y === p.y); if (b) { on().say(`${a.n} and ${b.n} trade places`); on().swap(a, b); L.shadeGain(u, 1); } } },
    star: { none: 'No lower ground to leap to.', tiles: (u, A) => { const E = on(); return E.blocked(u, 'dash') ? [] : around(u, A.r).filter(([x, y]) => E.dist(u, { x, y }) >= 2 && E.free(u, x, y) && E.ht(x, y) <= E.ht(u.x, u.y) + NW.loft(u) - 1 && L.fearOk(L.fearOf(u), u, x, y, E.dist)); },
      hits: (u, A, p) => { const l = line(u, p); return on().units().filter(t => fair(u, t) && l.some(([x, y]) => t.x === x && t.y === y)); },
      go: (u, A, p) => { const E = on(), ts = PL.star.hits(u, A, p), B = Object.assign({}, A, { k: 'dmg' }); E.say(`${u.n} falls like a star`); E.leap(u, p.x, p.y); for (const t of ts) if (u.hp > 0 && t.hp > 0) E.hit(u, t, Math.max(1, Math.round(L.base(u, A))), B, 'falling_star'); } },
    eye: { none: 'You have no storm.', tiles: (u, A) => { const s = stormOf(u); return s ? around(s, A.hexes).filter(([x, y]) => x !== s.x || y !== s.y) : []; },
      go: (u, A, p) => { const E = on(), s = stormOf(u); s.x = p.x; s.y = p.y; E.say(`${u.n} moves the storm`); for (const f of E.units().filter(f => f.team !== u.team && !f.obj && E.dist(f, s) <= s.radius && E.dist(f, s) > 0).sort((a, b) => E.dist(a, s) - E.dist(b, s) || a.x - b.x || a.y - b.y)) if (f.hp > 0) E.pull(f, { x: s.x, y: s.y, into: true }, 1, u); } },
    waymark: { none: 'No free hex in range.', tiles: (u, A) => { const E = on(); return E.blocked(u, 'blink') ? [] : around(u, A.r + 2).filter(([x, y]) => E.dist(u, { x, y }) && E.inRange(u, A, x, y) && E.free(u, x, y) && L.fearOk(L.fearOf(u), u, x, y, E.dist)); },
      go: (u, A, p) => { if (!on().free(u, p.x, p.y) || on().blocked(u, 'blink')) return; on().say(`${u.n} steps to the waymark`); on().leap(u, p.x, p.y); } }
  };
  // Skills that ask for a unit first, then a hex: whom they may ask for (null: this one does not ask)
  RW.firsts = (u, A) => !A || !A.place ? null : A.place === 'advance' ? RW.takers(u, A) : PL[A.place] && PL[A.place].first ? PL[A.place].first(u, A) : null;
  // ---- once a skill has resolved (PV.before, PV.after) ----
  NW.before = (u, A, t) => { if (A && A.shatters && t && t.team !== u.team && L.stacks(t, 'exposed') > 0) { u.shattered = t; if (t.st.shield > 0 || t.guard) on().say(`${t.n}'s guard shatters`); t.st.shield = 0; t.guard = false; } };
  NW.lay = (u, kind, tiles, o) => { const R = on().rains(); for (let i = R.length - 1; i >= 0; i--) if (R[i].owner === u && R[i].kind === kind) R.splice(i, 1); R.push(Object.assign({ kind, tiles: new Set(tiles.map(p => p.join())), owner: u, team: u.baseTeam, turns: 2, hit: new Set() }, o)); };
  NW.after = (u, A, aim) => { const E = on(), t = aim && aim.unit;
    if (u.shattered) { const c = u.shattered; u.shattered = null; if (c.st) c.st.exposed = 0; for (const f of near(c, 1, w => w.team === c.team && !w.obj)) E.apply(f, { exposed: 3 }, u); }
    if (A.wildEl) { u.wildNext = null; rollSpark(u); }
    if (A.mix && aim) brewed(u, A, aim);
    if (A.fx && A.fx.mx_strong) u.st.mx_wide = 0; if (A.fx && A.fx.mx_wide) u.st.mx_strong = 0;
    if (u.metaNow && u.metaNow.linger && aim && u.hp > 0) { const el = PV.elementOf(A) || 'arcane'; NW.lay(u, 'linger', A.area && A.area !== 'chain' ? E.shape(u, A, aim) : A.widenSplash && u.metaNow.widen ? around(aim, G().combatRules.metamagic.splashRadius).filter(([x, y]) => !E.rock(x, y)) : [[aim.x, aim.y]], { el, dmg: Math.max(1, Math.round(AW('linger').lingerPer.x * u.ma)) }); }
    if ((A.tags || []).includes('song') && A.area && !A.spendVerse && (A.k === 'dmg' || A.k === 'heal' || A.k === 'buff' || A.k === 'debuff')) u.lastSong = { a: E.cur() && E.cur().u === u && AW(E.cur().a).n === A.n ? E.cur().a : Object.keys(AB_()).find(k => AB_()[k].n === A.n), x: aim ? aim.x : u.x, y: aim ? aim.y : u.y };
    if (A.rootVine && t && t.hp > 0 && t.st && t.st.root > 0) { const w = E.wilds(); L.wildLay(w, u, [[t.x, t.y]], { wild: A.rootVine }); w[w.length - 1].caught.add(t); E.say(`Vines grow under ${t.n}`); }   // the Warden's roots (user, 2026-12-23); they don't root the same foe again
    if (!A.nw || u.hp <= 0) return;
    if (A.onceFight) (u.oncePer = u.oncePer || new Set()).add(A.n);
    if (A.coverShield) E.shield(u, Math.max(1, Math.round(A.coverShield * PV.give(u))));
    if (A.scan) { for (const f of E.units()) if (f.team !== u.team && f.st.vanish > 0 && E.dist(f, u) <= A.scan) { f.st.vanish = 0; E.say(`${u.n} finds ${f.n}`); } for (const d of E.totems()) if (d.totem === 'decoy' && d.baseTeam !== u.baseTeam && !d.known && E.dist(d, u) <= A.scan) { d.known = true; E.say(`${u.n} sees through ${d.n}'s double`); } for (const r of E.traps()) if (r.team !== u.baseTeam && E.dist(r, u) <= A.scan) r.seen = u.baseTeam; }
    if (A.playOn && u.lastSong) u.playing = Object.assign({ n: A.playOn + 1 }, u.lastSong);
    if (A.verseWide) { const s = u.songs[u.songs.length - 1]; s.wide = A.verseWide; E.say(`${AW(s.a).n} will carry further`); }
    if (A.finale) { const w = (u.songs || []).map(s => Object.assign({}, s)); E.songs(u); if (u.hp > 0) u.songs = w; }
    if (A.merges) { const p = E.pet(u); if (p) { u.merged = { pet: p, hp: p.hp }; E.shield(u, p.hp); E.take(p); E.say(`${p.n} goes under ${u.n}'s skin`); } }
    if (!t || t.hp <= 0) return;
    if (A.fx) { if (A.fx.vigil) { t.vigilBy = u; t.vigilN = Math.max(1, Math.round(L.base(u, A) * PV.give(u))); } if (A.fx.dread_chain) t.chainBy = u; if (A.fx.trial) t.trialBy = u; if (A.fx.soul_claim) t.claimBy = u; if (A.fx.blood_price) t.priceBy = u; if (A.fx.poisoned_cup) { t.cupBy = u; t.cupN = A.wound; } }
    if (A.steals) { const k = NW.best(t); if (k) { const g = pull(t, k); E.say(`${u.n} lifts ${SSR()[k].label || k} from ${t.n}`); if (k === 'shield') E.shield(u, g.v); else if (k === 'deathSave') u.st.deathSave = Math.max(u.st.deathSave || 0, g.v); else { u.st[k] = SSR()[k].tick ? g.v : Math.max(u.st[k] || 0, g.v); if (g.n) (u.stk = u.stk || {})[k] = Math.max(u.stk[k] || 0, g.n); } } }
    if (A.confess) { const k = NW.best(t); if (k) { pull(t, k); E.say(`${t.n} confesses, and loses ${SSR()[k].label || k}`); } else E.hit(u, t, A.wound, Object.assign({}, A, { k: 'dmg', parts: [{ stat: 'magic', k: 1, element: 'holy' }] }), 'confess'); } };
  // ---- blows. price: who takes this hit instead (or null). lethal: what is left of a blow for d on t. cap: the same for loss that is not a blow ----
  NW.price = (t, u) => { const w = on5(t, 'blood_price') && u.team !== t.team ? t.priceBy : null; if (!w || w === t || w.hp <= 0) return null; t.st.blood_price = 0; on().say(`${w.n} pays the price for ${t.n}`); return w; };
  NW.cap = (t, n) => t && t.totem === 'keg' ? 0 : t && t.hp > 0 && n >= t.hp && (on5(t, 'undying') || t.lastTurn === 'due') ? t.hp - 1 : n;
  NW.lethal = (t, d) => { d = NW.cap(t, d); if (d >= t.hp && t.hp > 0 && on5(t, 'not_yet')) { t.st.not_yet = 0; t.lastTurn = 'due'; for (const k of ['poison', 'bleed', 'burn']) t.st[k] = null; on().say(`${t.n}: not yet!`); d = t.hp - 1; } return d; };
  NW.low = u => { if (!on5(u, 'vigil') || u.hp <= 0 || u.hp >= u.max * G().combatRules.vigilAt) return; u.st.vigil = 0; if (u.vigilBy && PV.noHeal(u.vigilBy, u)) return; on().say(`The vigil answers for ${u.n}`); on().heal(u, u.vigilN || 1, u.vigilBy); };
  NW.hitMult = (u, h) => { const T = G().combatRules.trial, m = on5(h, 'trial') && h.trialBy === u || on5(u, 'trial') && u.trialBy === h; if (m) return T.more; return on5(u, 'trial') && u.trialBy && u.trialBy.hp > 0 || on().units().some(f => on5(f, 'trial') && f.trialBy === u) ? T.less : 1; };
  NW.struck = (u, t, A) => { if (on5(t, 'roused') && t.hp > 0 && L.gainsRage(t)) L.stackApply(t, 'rage', SSR().rage.gainOnHurt); };
  // Mantis Stance (Monk): a foe that lands a physical attack from within his reach is struck back, once an attack
  const physical = A => !!A && A.k === 'dmg' && (A.tags || []).includes('physical');
  let countering = false;
  NW.counter = (u, t, A) => { if (countering || !on5(t, 'stance_mantis') || !physical(A) || t.hp <= 0 || u.hp <= 0 || (u.actHit && t.counterAct === u.actHit) || !on().canAttack(t, u)) return; t.counterAct = u.actHit; countering = true; try { on().strike(t, u, 'strikes back'); } finally { countering = false; } };
  // Willow Stance: rolled as a physical hit comes in; an evaded one misses like any other (the engines' Evasion)
  NW.willow = (h, A, rand) => { if (h && h.st.stance_willow > 0 && physical(A) && !(h.st.evasion > 0) && rand() < SSR().stance_willow.evade) h.st.evasion = 1; };
  // ---- Powder Keg: it stands with the totems, on the far side so its owner's attacks can find it; only they set it off ----
  NW.kegOf = u => on().totems().find(t => t.totem === 'keg' && t.owner === u) || null;
  NW.kegHits = (u, k) => { const A = L.resolve(u, AW('powder_keg')), p = Math.max(1, Math.round(L.base(u, A))); return on().units().filter(t => !t.obj && on().dist(t, k) === 1).map(t => ({ t, p, fall: 0 })); };
  NW.boom = (u, k) => { if (k.owner !== u || k.dead) return; const E = on(), T = E.totems(), A = Object.assign({}, L.resolve(u, AW('powder_keg')), { k: 'dmg' }), hits = NW.kegHits(u, k); k.dead = true; k.hp = 0; T.splice(T.indexOf(k), 1); E.say('The Powder Keg blows');
    for (const h of hits) if (h.t.hp > 0) E.hit(u, h.t, h.p, A, 'powder_keg'); for (const h of hits) if (h.t.hp > 0) E.push(h.t, { x: k.x, y: k.y }, 1, u); };
  // ---- the turn ----
  // Not Yet: this one is owed a turn before anyone else
  NW.owed = u => u.lastTurn === 'due';
  NW.turnStart = u => { rollSpark(u); if (u.lastTurn === 'due') { u.lastTurn = 'on'; on().say(`${u.n} has one turn left to earn a life`); } if (u.merged && !on5(u, 'one_skin')) unskin(u); };
  const unskin = u => { const E = on(), k = u.merged; u.merged = null; if (!k) return; let best = null; for (let r = 1; r < 6 && !best; r++) best = around(u, r).filter(([x, y]) => E.free(u, x, y))[0] || null; if (best) { k.pet.hp = Math.max(1, k.hp); E.put(k.pet, best[0], best[1]); E.say(`${k.pet.n} steps out beside ${u.n}`); } };
  // As a turn ends, before its statuses count down (also for a turn lost to a stun)
  NW.turnEnd = u => { L.freeCastEnd(u); const E = on(); if (!E || u.hp <= 0) return;
    if (u.playing) { if (--u.playing.n <= 0) u.playing = null; }
    if (on5(u, 'dread_chain') && u.chainBy && u.chainBy.hp > 0 && E.dist(u, u.chainBy) > 2) { E.say(`The chain drags ${u.n} back`); E.pull(u, u.chainBy, E.dist(u, u.chainBy) - 2, u.chainBy); if (u.hp > 0) E.apply(u, { fear: 2 }, u.chainBy); }
    if (u.hp > 0 && u.st.poisoned_cup === 1) { u.st.poisoned_cup = 0; E.say(`The poisoned cup takes ${u.n}`); E.elem(u.cupBy, u, u.cupN || 1, 'poison', 'poisoned_cup'); }
    if (u.merged && u.st.one_skin === 1 && u.hp > 0) { u.st.one_skin = 0; unskin(u); }
    NW.turnEnd6(u);
    if (u.lastTurn === 'on' && u.hp > 0) { u.lastTurn = null; E.say(`${u.n} falls at last`); E.loss(u, u.hp, null); } };
  // Claim the Soul: the marked foe's body gets up for the Necromancer, if he has a place for it
  const claim = v => { const w = on5(v, 'soul_claim') ? v.claimBy : null, E = on(); if (!w || w.hp <= 0 || v.owner || L.minionRoom(E.units(), w) < 1) return; const C = E.corpses(), i = C.findIndex(c => c.who === v); if (i < 0) return; C.splice(i, 1); E.say(`${w.n} claims the soul of ${v.n}`); E.raise(w, 'skel', v.x, v.y); };
  NW.fell = (v, killer) => { claim(v); if (killer && killer.lastTurn === 'on' && killer.team !== v.team) { killer.lastTurn = null; on().say(`${killer.n} has earned the day`); } };
  // The ground at the start of u's turn: his seeds sprout, and another's lingering spell burns him
  NW.ground = u => { const E = on(), R = E.rains(); underTree(u);
    for (const r of R.filter(r => r.kind === 'seed' && r.owner === u)) if (--r.n <= 0) { R.splice(R.indexOf(r), 1); E.say(`${u.n}'s seed sprouts`); for (const m of E.units()) if (!m.totem && !m.obj && r.tiles.has(m.x + ',' + m.y)) { if (m.team === u.team) { if (!PV.noHeal(u, m)) E.heal(m, r.heal, u); } else E.apply(m, { root: 1 }, u); } }
    for (const r of R.filter(r => r.kind === 'linger' && r.team !== u.baseTeam && r.tiles.has(u.x + ',' + u.y))) if (u.hp > 0) { E.say(`The ground still burns ${u.n}`); E.elem(r.owner, u, r.dmg, r.el, 'linger'); }
    for (const r of R.filter(r => r.kind === 'fumes' && (r.harm || r.team === u.team) && r.tiles.has(u.x + ',' + u.y))) if (u.hp > 0 && !u.totem && !u.obj) breathe(u, r); };
  // ---- movement ----
  // None Shall Pass: m has just walked from (x, y) of `from` into a holder's reach
  NW.reachOf = w => L.meleeWeapon(w.wpn) ? Math.max(1, w.wpn.r || 1) : 1;
  const stopper = (m, from, to) => { const E = on(); return E.units().find(w => w !== m && w.team !== m.team && on5(w, 'no_pass') && !L.fears(w, m) && E.dist(w, to) <= NW.reachOf(w) && E.dist(w, from) > NW.reachOf(w)) || null; };
  NW.halt = (m, from) => { const E = on(); if (!E || !from || m.hp <= 0) return false; const w = stopper(m, { x: from[0], y: from[1] }, m); if (w) E.say(`${m.n} is stopped by ${w.n}`); return !!w; };
  // ... and so must one that dashes or charges in (user, 2026-12-25). Leaps, blinks and teleports go over it.
  // cells: the hexes run through, in order. Returns null, or how many of them the runner gets (n) before `by` stops it: the last free one.
  // A shut siege gate, or the wall beside it, stops a charge too (user, 2026-12-26): barred() names it and the first cell it bars.
  NW.rushCut = (m, cells, free) => { if (!on()) return null; let prev = { x: m.x, y: m.y }; const bar = on().barred ? on().barred(m, cells) : null;
    for (let i = 0; i < cells.length; i++) { const by = bar && bar.i === i ? bar : stopper(m, prev, cells[i]); if (by) { let n = i + 1; while (n > 0 && !free(cells[n - 1].x, cells[n - 1].y)) n--; return { n, by }; } prev = cells[i]; }
    return null; };
  const RUSH = new Set(['shield_charge', 'reaving_charge', 'zealous_charge', 'fall_back']);   // the skills that run to where they land
  // Root and Pin stop every dash, charge and leap outright: the skill cannot be used. A blink or teleport still works (user, 2026-12-25).
  // BLINK: how the landing hex is chosen: 'beside' the target, or any free hex within that many.
  const BLINK = { blink_strike: 'beside', double_blink: 'beside', shadowstep: 'beside', flash_step: 3, blink_back: 3 }, LEAPS = new Set(['savage_pounce', 'heavens_descent', 'm_burrow']);
  NW.blinkKind = id => BLINK[id] || null;
  // A charge, leap or blink that cannot get beside its target may not be aimed at it: it used to strike from where it stood, like a shot (user, 2026-12-25).
  NW.canLand = (u, id, t) => { const bl = BLINK[id] === 'beside'; if (!bl && !LEAPS.has(id) && !(RUSH.has(id) && id !== 'fall_back')) return true;
    const E = on(); if (!E || !E.rushHex || E.dist(u, t) <= NW.reachOf(u)) return true; if (E.blocked(u, bl ? 'blink' : 'dash') || !E.rushHex(u, id, t)) return false; const by = NW.rushFails(u, id, t); return !(by && by.gate); };
  NW.dashes = (A, id) => RUSH.has(id) || LEAPS.has(id) || !!A.trample || A.k === 'move';
  const lineTo = (a, b) => { const SH = window.GAME_SHAPES, p = SH.toCube(a.x, a.y), q = SH.toCube(b.x, b.y), n = on().dist(a, b), out = [];
    for (let i = 1; i <= n; i++) { const fq = p.q + (q.q - p.q) * i / n + 1e-6, fr = p.r + (q.r - p.r) * i / n + 2e-6, fs = -fq - fr; let cq = Math.round(fq), cr = Math.round(fr); const cs = Math.round(fs), dq = Math.abs(cq - fq), dr = Math.abs(cr - fr), ds = Math.abs(cs - fs);
      if (dq > dr && dq > ds) cq = -cr - cs; else if (dr > ds) cr = -cq - cs; out.push(SH.fromCube(cq, cr)); }
    return out; };
  // Where a charge to hex h really ends: { x, y, by } when it is cut short, else null
  NW.rushEnd = (m, id, h) => { if (!RUSH.has(id) || !h || !on()) return null; const cells = lineTo(m, h), c = NW.rushCut(m, cells, (x, y) => on().free(m, x, y)); if (!c) return null; const p = c.n ? cells[c.n - 1] : m; return { x: p.x, y: p.y, by: c.by }; };
  const shortOf = (u, p, t) => on().dist(p, t) > NW.reachOf(u);
  // Would this charge at t be stopped out of reach of it? For the AI and the forecast. Returns who stops it, or null.
  NW.rushFails = (u, id, t) => { if (!t || !RUSH.has(id) || !on() || !on().rushHex) return null; const e = NW.rushEnd(u, id, on().rushHex(u, id, t)); return e && shortOf(u, e, t) ? e.by : null; };
  // After the run: true when it was cut short and the blow has no one in reach
  NW.rushShort = (u, A, t) => { const cut = u.rushCut; u.rushCut = false; if (!cut || !A || A.k !== 'dmg' || !t || !shortOf(u, u, t)) return false; on().say(`${u.n}'s ${A.n} falls short`); return true; };
  NW.mv = (u, d) => u && u.playing ? Math.min(d, 2 - (u.mv || 0)) : d;
  NW.sure = u => on5(u, 'sure_foot');
  // ---- songs ----
  NW.sounds = u => !!(u.songs && u.songs.length || u.playing);
  NW.playDue = u => u.playing ? [{ a: u.playing.a, x: u.playing.x, y: u.playing.y, t: null, half: 1 }] : [];
  const halves = new WeakMap(), halfFx = fx => { if (!fx) return fx; const o = {}; for (const k in fx) { const v = fx[k]; o[k] = Array.isArray(v) ? [v[0], isCoef(v[1]) ? Object.assign({}, v[1], { x: v[1].x / 2 }) : v[1] / 2] : isCoef(v) ? Object.assign({}, v, { x: v.x / 2 }) : Math.max(1, Math.ceil(v / 2)); } return o; };
  NW.half = A => { let h = halves.get(A); if (!h) { h = Object.assign({}, A, { cd: 0, encore: null, fx: halfFx(A.fx) }); if (A.parts) h.parts = A.parts.map(p => Object.assign({}, p, { k: p.k / 2 })); if (A.randomEach) h.randomEach = A.randomEach.map(halfFx); halves.set(A, h); } return h; };
  NW.further = (A, n) => Object.assign({}, A, { radius: (A.radius || 1) + n });   // Counterpoint: the verse reaches n hexes further
  // Spellbreaker Arrow: the foe ready to shoot this caster, or null
  NW.breaker = (u, units) => { const E = on(); if (!E) return null; return units.find(w => w.hp > 0 && w.team !== u.team && on5(w, 'spellbreak') && !L.fears(w, u) && !E.hidden(u, w) && E.canHit(w, Object.assign({}, L.resolve(w, AW('spellbreaker_arrow')), { k: 'dmg' }), u)) || null; };
  NW.words = u => { const o = []; if (NW.standing(u)) o.push('shield planted'); if (u.wildNext) o.push('next Wild Spark: ' + u.wildNext); if (u.merged) o.push('Warder within'); if (u.playing) o.push('playing on: ' + AW(u.playing.a).n); if (u.lastTurn) o.push('last turn'); if (u.pins) o.push('arrows ' + u.pins.n); if (u.lastArrow) o.push('last arrow: ' + AW(u.lastArrow).n); if (u.wayOut) o.push('way out marked'); return o; };

  // =====================================================================================
  // Class overhaul phase 6: the tenth skill of 25 classes. Unit state: pins {by, n}, throwing, fate, callBy, mantleN, holdN, wayOut {x, y}, lastArrow, reapBy.
  // The Tree of Life, a Null Arrow's ground, a hung arrow and the Way Out mark live in `rains` with a `kind`; a Living Wall in `wilds` (vines) and `walls` (live: 1, for both sides).
  // =====================================================================================
  const CR6 = () => G().combatRules, traps6 = u => on().traps().filter(r => r.owner === u && AB_()[r.a].chain), mins = u => on().units().filter(t => t.owner === u && t.minion > 0);
  NW.isAura = t => t.totem === 'ward' || t.totem === 'flame' || t.totem === 'tide';
  NW.loft = u => on5(u, 'aloft') ? CR6().loft : 0;
  NW.hedge = (walls, x, y) => walls.some(w => w.live && w.x === x && w.y === y) ? { h: 2, name: 'the living wall' } : 0;
  NW.nulled = p => on().rains().some(r => r.kind === 'null' && r.tiles.has(p.x + ',' + p.y));
  const give = (u, n) => Math.max(1, Math.round(n * PV.give(u)));
  Object.assign(PL, {
    reposition: { none: 'None of your traps in range can move.', first: (u, A) => traps6(u).filter(r => on().inRange(u, A, r.x, r.y) && PL.reposition.to(u, A, r).length), to: (u, A, r) => around(r, A.hexes).filter(([x, y]) => on().free(u, x, y) && !on().traps().some(q => q.x === x && q.y === y)),
      tiles: (u, A) => { const f = PL.reposition.first(u, A); return f.includes(u.orderFor) ? PL.reposition.to(u, A, u.orderFor) : f.map(r => [r.x, r.y]); }, go: (u, A, p) => { const r = u.orderFor; r.x = p.x; r.y = p.y; r.seen = null; on().say(`${u.n} moves a trap`); } },
    shatterTotem: { none: 'You have no totem to break.', tiles: u => on().totems().filter(t => t.owner === u && NW.isAura(t)).map(t => [t.x, t.y]),
      hits: t => { const R = CR6().totems.radius, foe = t.totem === 'flame'; return on().units().filter(m => !m.obj && on().dist(m, t) <= R && (m.team === t.baseTeam) !== foe); },
      go: (u, A, p) => { const E = on(), T = E.totems(), t = T.find(t => t.x === p.x && t.y === p.y && t.owner === u); if (!t) return; const hits = PL.shatterTotem.hits(t), n = A.pulses; t.hp = 0; t.dead = true; T.splice(T.indexOf(t), 1); E.say(`${u.n} breaks the ${t.n}`);
        for (const m of hits) { if (m.hp <= 0) continue; if (t.totem === 'ward') E.shield(m, Math.max(1, t.pulse * n)); else if (t.totem === 'flame') { E.apply(m, { scorched: 2 }, u); if (m.hp > 0) E.elem(u, m, Math.max(1, t.pulse * n), 'fire', 'break_totem'); } else if (m.manaMax) m.mana = Math.min(m.manaMax, m.mana + CR6().totems.tideMana * n); } } },
    toll: { none: 'You have no minion to give up.', first: u => mins(u), to: (u, A) => on().units().filter(t => t.team === u.team && !t.obj && !t.totem && t !== u.orderFor && (t === u || on().inRange(u, A, t.x, t.y))),
      tiles: (u, A) => mins(u).includes(u.orderFor) ? PL.toll.to(u, A).map(t => [t.x, t.y]) : mins(u).map(t => [t.x, t.y]),
      go: (u, A, p) => { const E = on(), m = u.orderFor, t = PL.toll.to(u, A).find(t => t.x === p.x && t.y === p.y); if (!t) return; E.say(`${u.n} gives up ${m.n}`); m.hp = 0; m.dead = true; L.corpseAdd(E.corpses(), { x: m.x, y: m.y, bones: 1 }, E.round()); { const c = L.corpseAt(E.corpses(), m.x, m.y); if (c) c.who = null; } if (!PV.noHeal(u, t)) E.heal(t, give(u, L.base(u, A)), u); E.shield(t, give(u, A.graveShield)); } },
    fate: { none: 'You need two foes within range.', of: (u, A) => on().units().filter(t => fair(u, t) && !L.fears(u, t) && on().inRange(u, A, t.x, t.y)), first: (u, A) => { const f = PL.fate.of(u, A); return f.length > 1 ? f : []; },
      tiles: (u, A) => PL.fate.first(u, A).filter(t => t !== u.orderFor).map(t => [t.x, t.y]),
      go: (u, A, p) => { const E = on(), a = u.orderFor, b = PL.fate.of(u, A).find(t => t.x === p.x && t.y === p.y); if (!b || a === b) return; E.say(`${a.n} and ${b.n} share one fate`); for (const [t, o] of [[a, b], [b, a]]) { E.apply(t, { shared_fate: A.fateTurns }, u); t.fate = o; } } },
    double: { none: 'No free hex beside a foe within reach.', strike: (u, A) => { const id = !A.strikes || A.strikes === 'attack' ? u.attackId : A.strikes; return [id, L.resolve(u, AW(id))]; },
      to: (u, A, t) => { const E = on(), S = PL.double.strike(u, A)[1], ghost = Object.assign(Object.create(u), {}); return around(t, 2).filter(([x, y]) => { const p = { x, y }; if (E.dist(p, t) !== 1 || !E.dist(p, u) || E.dist(p, u) > A.r || !E.free(u, x, y) || !L.fearOk(L.fearOf(u), u, x, y, E.dist)) return false; Object.defineProperty(ghost, 'x', { value: x, configurable: true }); Object.defineProperty(ghost, 'y', { value: y, configurable: true }); return E.canHit(ghost, S, t); }); },
      first: (u, A) => on().units().filter(t => fair(u, t) && !L.fears(u, t) && PL.double.to(u, A, t).length),
      tiles: (u, A) => { const f = PL.double.first(u, A); return f.includes(u.orderFor) ? PL.double.to(u, A, u.orderFor) : f.map(t => [t.x, t.y]); },
      go: (u, A, p) => { const E = on(), t = u.orderFor, id = PL.double.strike(u, A)[0], P = AW('shadow_double'), T = E.totems(); for (const k of P.choose.concat('shadow_double')) u.cd[k] = P.cd; if (AW(id).cd) u.cd[id] = AW(id).cd;
        for (let i = T.length - 1; i >= 0; i--) if (T[i].owner === u && T[i].totem === 'decoy') T.splice(i, 1);
        const k = E.plant(u, Object.assign({}, A, { totem: 'decoy', totemHp: 1, quiet: 1 }), 'shadow_double', p); if (!k || k.totem !== 'decoy') return;
        NW.guise(u, k, A); E.tell(u, `${u.n}'s double steps out`); return E.strikeAs(k, id, t); } },
    hang: { none: 'No free hex in range.', tiles: (u, A) => { const E = on(); return around(u, A.r + 2).filter(([x, y]) => E.dist(u, { x, y }) && E.inRange(u, A, x, y) && E.free(u, x, y)); }, go: (u, A, p) => { NW.lay(u, 'arrow', [[p.x, p.y]], { turns: A.hangs, a: u.lastArrow }); on().say(`${u.n} hangs an arrow in the air`); } },
    ride: { none: 'No Lightning Rod or Static foe within reach.', tiles: (u, A) => { const E = on(); if (E.blocked(u, 'blink')) return []; const at = E.rods().filter(r => r.owner === u).concat(E.units().filter(t => fair(u, t) && t.st.static > 0)).filter(t => E.dist(u, t) <= A.r), seen = new Set(), out = [];
      for (const t of at) for (const [x, y] of E.nbrs(t.x, t.y)) { const k = x + ',' + y; if (!seen.has(k) && E.free(u, x, y) && L.fearOk(L.fearOf(u), u, x, y, E.dist)) { seen.add(k); out.push([x, y]); } } return out; }, go: (u, A, p) => { on().say(`${u.n} rides the lightning`); on().leap(u, p.x, p.y); } }
  });
  // Zones of this phase: what RW.rainLay lays
  NW.zone = (u, tiles, A, aim) => { const E = on();
    if (A.tree) NW.lay(u, 'tree', tiles, { turns: A.tree, x: aim.x, y: aim.y, regen: give(u, A.treeRegen) });
    else if (A.nullify) NW.lay(u, 'null', tiles, { turns: A.nullify });
    else if (A.livingWall) { const W = E.walls(); for (let i = W.length - 1; i >= 0; i--) if (W[i].owner === u && W[i].live) W.splice(i, 1); const t = tiles.filter(([x, y]) => E.free(u, x, y)); L.wildLay(E.wilds(), u, t, A); for (const [x, y] of t) W.push({ x, y, team: '-', owner: u, turns: A.livingWall, live: 1 }); }
    else return false; return true; };
  NW.zoneSay = (u, A) => `${u.n} ${A.smoke ? 'throws a Smoke Pot' : A.seed ? 'plants a seedling' : A.tree ? 'plants a Tree of Life' : A.nullify ? 'silences the ground' : A.livingWall ? 'grows a living wall' : 'marks the ground for arrows'}`;
  NW.zoneTip = A => A.smoke ? 'No foe can target anyone in the cloud from 2 or more hexes away.' : A.seed ? 'It sprouts as your second turn from now starts.' : A.tree ? 'Anybody who starts or ends a turn here gains Regeneration, foes too.' : A.nullify ? 'Nobody in these hexes can start a spell until your next turn, friend or foe.' : A.livingWall ? 'Nobody can walk through it. Only arcing shots clear it.' : 'Each foe that moves in or through is shot once, until your next turn.';
  const underTree = u => { const E = on(); for (const r of E.rains()) if (r.kind === 'tree' && r.tiles.has(u.x + ',' + u.y)) { E.say(`The Tree of Life touches ${u.n}`); E.apply(u, { regen: [CR6().treeTurns, r.regen] }, r.owner); } };
  // The next hit on a Weak Point: spends it, and says whether Guard is ignored too (armor: L.partPct)
  NW.weakOn = (u, t) => !!u && on5(t, 'weak_point') && u.team !== t.team;
  NW.weak = (u, t) => { if (!NW.weakOn(u, t)) return false; t.st.weak_point = 0; on().say(`The weak point on ${t.n} is found`); return true; };
  // A share of what a skill deals, by who it is aimed at: Pincushion's arrows, Hold or Charge
  NW.hitMult6 = (u, h, A) => { let m = 1; if (A && A.pins && h.pins && h.pins.by === u) m *= 1 + A.pins * h.pins.n; if (on5(u, 'hold_charge') && on().active() === u && (u.hexMoved || 0) >= 2) m *= CR6().chargeMult; return m; };
  let sharing = false;
  // A blow of u's cost t (a foe) HP
  NW.onHit = (u, t, d, A) => { const E = on();
    if (A && !A.pins && (u.ab || []).includes('pincushion') && L.usesWeapon(A) && !L.meleeWeapon(u.wpn)) t.pins = { by: u, n: Math.min(CR6().arrowPins, (t.pins && t.pins.by === u ? t.pins.n : 0) + 1) };
    if (on5(u, 'hold_charge') && E.active() === u && (u.hexMoved || 0) >= 2) u.st.hold_charge = 0;
    if (on5(t, 'mantle') && u.hp > 0 && E.dist(u, t) === 1) E.apply(u, { poison: [CR6().mantleTurns, t.mantleN || 1] }, t);
    if (sharing) return; sharing = true;
    try { const f = on5(t, 'shared_fate') && t.fate; if (f && f.hp > 0 && f !== t && on5(f, 'shared_fate') && f.fate === t) { E.say(`${f.n} shares the blow`); E.loss(f, Math.max(1, Math.round(d * AW('shared_fate').fateShare)), u); }
      if (on5(u, 'reap') && u.hp > 0 && u.reapBy) { E.say(`${u.n} reaps what it sows`); E.elem(u.reapBy, u, Math.max(1, Math.round(d * CR6().reapShare)), 'holy', 'reap_sow'); } } finally { sharing = false; } };
  // Shadow Double: everything a look can tell is its caster's; it breaks once it has lost A.decoyHp of the full HP
  const OWN = new Set(['st', 'stk', 'trig', 'tf', 'bf', 'cd', 'x', 'y', 'meter', 'owner', 'totem', 'turns', 'pulse', 'cast', 'link', 'contract', 'quarry', 'lastHit', 'canGuard', 'pushImmune', 'guard', 'dead', 'ruse', 'songs', 'liens', 'law', 'walkTotem', 'orderFor', 'wayOut', 'usedAb', 'armed', 'shade', 'charge', 'minion', 'follows', 'lurk', 'cartUnit', 'root', 'cmdTarget', 'riposte', 'fate', 'callBy', 'reapBy', 'oncePer', 'pins']);
  NW.guise = (u, k, A) => { if (u.uid != null && !u.tally) u.tally = { uses: 0, helps: 0 }; for (const f in u) if (!OWN.has(f)) k[f] = u[f]; k.turns = 2; k.shade = 0; k.trig = {}; k.pushImmune = true; k.canGuard = false; k.st.vanish = 1; k.leftHex = { x: u.x, y: u.y }; k.breakAt = Math.max(0, k.hp - Math.max(1, Math.round(u.max * A.decoyHp))); };
  NW.cracked = t => t.totem === 'decoy' && t.hp <= (t.breakAt || 0) ? (t.hp = 0, true) : false;
  NW.fooled = t => t.totem === 'decoy' && !t.known && !!t.owner && t.owner.hp > 0 && t.owner.st.vanish > 0;   // what the AI takes for the real one
  NW.fade = (u, all) => { const T = on().totems(); for (let i = T.length - 1; i >= 0; i--) if (T[i].owner === u && T[i].totem === 'decoy' && (all || T[i].turns <= 1)) { on().say(`${T[i].n} fades: it was only a shadow`); T[i].hp = 0; T[i].dead = true; T.splice(i, 1); } };
  // A Shadow Double falls: it bursts
  NW.broke = v => { const o = v.owner; if (v.totem !== 'decoy' || !o || !on()) return; const E = on(), A = L.resolve(o, AW('shadow_double')), p = Math.max(1, Math.round(L.base(o, A))); E.say(`It was only a shadow: ${v.n}'s double bursts`); for (const f of E.units().filter(f => f.team !== o.team && !f.obj && E.dist(f, v) === 1)) if (f.hp > 0) E.elem(o, f, p, 'dark', 'shadow_double'); };
  // After any skill of u's (NW.after); aim still holds where the foe stood
  NW.after6 = (u, A, aim) => { const E = on(), t = aim && aim.unit;
    if (on5(u, 'called') && !A.isAttack) { const w = u.callBy; u.st.called = 0; if (w && w.hp > 0) { w.verse = Math.min((CR6().verse && CR6().verse.max) || 6, (w.verse || 0) + AW('call_response').bankVerses); E.say(`${w.n} answers ${u.n} (${w.verse} verses)`); } }
    if (A.spray && E.cur() && E.cur().u === u && AW(E.cur().a).spray) u.lastArrow = E.cur().a;
    if (A.pins && t) t.pins = null;
    if (u.hp <= 0) return;
    if (A.shoveStep && t && !t.totem && !t.obj) { if (t.hp > 0) E.push(t, u, A.shoveStep, u); if (u.hp > 0 && E.dist(u, aim) === 1 && E.free(u, aim.x, aim.y) && !E.blocked(u, 'dash')) E.leap(u, aim.x, aim.y); }
    if (A.drags && t && t.hp > 0 && !t.totem && !t.obj) E.pull(t, u, A.drags, u);
    if (!A.nw) return;
    if (A.mantleDot) u.mantleN = Math.max(1, Math.round(A.mantleDot));
    if (A.orderAll) for (const m of E.units()) if (m.team === u.team && !m.obj && !m.totem && !m.follows && E.dist(m, u) <= A.orderAll) { E.apply(m, { hold_charge: 1 }, u); m.holdN = Math.max(1, Math.round(A.holdShield)); }
    if (A.wayOut) { u.wayOut = { x: u.x, y: u.y }; NW.lay(u, 'mark', [[u.x, u.y]], { turns: 1 }); }
    if (A.howl) { const p = E.pet(u); if (p) { E.say(`${p.n} howls`); for (const f of E.units()) if (f.team !== u.team && !f.obj && !f.totem && E.dist(f, p) <= A.howl) E.apply(f, { fear: 1 }, p); } }
    if (A.severs) { const l = L.linkOf(u); if (l) { const p = Math.max(1, Math.round(L.base(u, A) * (1 + A.severs * (u.karma || 0)))), B = Object.assign({}, A, { k: 'dmg' }), hits = NW.severHits(u, l); u.karma = 0; u.link = null; E.say(`${u.n} cuts the link to ${l.n}`); for (const f of hits) if (f.hp > 0) E.hit(u, f, p, B, 'sever'); } }
    if (!t || t.hp <= 0) return;
    if (A.bankVerses) t.callBy = u; if (A.fx && A.fx.reap) t.reapBy = u;
    if (A.layHands) { const h0 = t.hp; E.heal(t, Math.round(u.max * A.layHands), u); const c = Math.min(u.hp - 1, Math.round((t.hp - h0) / 2)); if (c > 0) E.loss(u, c, null); }
    if (A.swapWounds) { const s = NW.woundShare(u, t, A); if (s > 0) { E.say(`${u.n} and ${t.n} trade wounds`); E.heal(u, Math.round(u.max * s), u); E.loss(t, Math.max(1, Math.round(t.max * s)), u); } } };
  NW.severHits = (u, l) => on().units().filter(f => f.team !== u.team && !f.obj && (on().dist(f, u) === 1 || on().dist(f, l) === 1));
  NW.woundShare = (u, t, A) => Math.max(0, Math.min(A.swapWounds, t.hp / t.max - u.hp / u.max));
  NW.ok6 = (u, A, t) => !(t.totem === 'keg' && t.owner !== u) && !(A.swapWounds && (big(t) || t.obj || NW.woundShare(u, t, A) < 0.02)) && !(A.layHands && t.hp >= t.max);
  const useable = (u, x) => (u.ab || []).includes(x) && !(u.cd[x] > 0) && !L.weaponBlocked(u, AW(x)), REAL = ['umbral_ambush', 'blink_strike'];
  const dblBlock = (u, A) => { if (!A.needsVanish) return ''; if (!(u.st.vanish > 0)) return 'Only from Vanish.'; const x = A.strikes; if (!x) return '';
    if (x === 'attack') return REAL.some(r => useable(u, r) && L.manaCost(AW(r), u) + L.manaCost(A, u) <= u.mana) ? 'Use Umbral Ambush or Blink Strike while you can.' : L.weaponBlocked(u, AW(u.attackId)) ? 'You are Disarmed.' : '';
    return !(u.ab || []).includes(x) ? `Learn ${AW(x).n} first.` : u.cd[x] > 0 ? `${AW(x).n} is cooling down.` : L.weaponBlocked(u, AW(x)) ? 'You are Disarmed.' : ''; };
  NW.block6 = (u, A) => dblBlock(u, A) || (A.place === 'hang' && !u.lastArrow ? 'Use Ember, Frost or Arc Strike first.' : A.wayOut && u.wayOut ? 'Your way out is already marked.' : L.isSpell(A) && !A.isAttack && NW.nulled(u) ? 'No spell can be started from this ground.' : '');
  NW.turnEnd6 = u => { const E = on();
    if (on5(u, 'hold_charge') && !(u.hexMoved > 0) && !u.movedAny) { E.say(`${u.n} holds`); E.shield(u, u.holdN || 1); }
    if (u.wayOut) { const w = u.wayOut; u.wayOut = null; if ((u.x !== w.x || u.y !== w.y) && E.free(u, w.x, w.y) && !E.blocked(u, 'blink')) { E.say(`${u.n} is gone again`); E.leap(u, w.x, w.y); } L.fieldDropKind(E.rains(), u, 'mark'); }
    NW.fade(u);
    if (u.hp > 0 && !u.totem) underTree(u); };
  L.fieldDropKind = (list, u, kind) => { for (let i = list.length - 1; i >= 0; i--) if (list[i].owner === u && list[i].kind === kind) list.splice(i, 1); };

  window.GAME_LOADOUT = L;
  if (window.GAME_DATA && window.GAME_DATA.gear && window.GAME_DATA.abilities) L.registerAttacks();
})();
