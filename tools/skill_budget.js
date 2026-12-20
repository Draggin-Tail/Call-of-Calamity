// Skill budget audit (design/skill_budget.md, step 1). Read-only: changes nothing in the game.
// For every player skill it works out a power budget from its limits (AP curve, cooldown, cast time, mana, area)
// and compares it with what the skill delivers (its number for a level-1 unit of its class with starting gear, plus its riders priced in damage points).
// Run: cd tests && node ../tools/skill_budget.js [--all] [--csv] [--class=wizard]
//   default: only skills off budget (ratio under 0.75 or over 1.3), worst first. --all lists every skill.
// Riders are priced by the effect table (game/data/effect_values.js). The budget's own figures below (curve, cooldown, cast time, mana, area) are still drafts.
const path = require('path');
const w = require(path.join(__dirname, '..', 'tests', 'real_ld.js'))();
const D = w.GAME_DATA, LO = w.GAME_LOADOUT, AB = D.abilities, EFX = require(path.join(__dirname, '..', 'game', 'data', 'effect_values.js'));
EFX.useRules(D.combatRules);   // set-up prices read the game's own numbers
const args = process.argv.slice(2), ALL = args.includes('--all'), CSV = args.includes('--csv');
const CLS = (args.find(a => a.startsWith('--class=')) || '').slice(8);

const P = {
  curve: { 2: 1.15, 3: 1.45, 4: 1.5 },   // what a bigger skill should deliver per AP over a 1-AP one (built into the skill coefficients)
  perAP: 4.7,                     // what a plain 1-AP skill delivers per AP with an iron sword (measured 2026-11-29)
  cdPerTurn: 0.10, cdMax: 3,      // each turn of cooldown buys +10% (up to 3 turns)
  ctPer100: 0.25,                 // cast time: ct 40 = +10%, ct 80 = +20%
  manaPerPoint: 0.04,             // each mana above the default (2 per AP) buys +4%; below it costs 4%
  areaPerTarget: 0.6,             // an area skill's budget per target hit, as a share of a single-target one
  dotShare: 0.8,                  // DoTs and regen count at 80% of their total (they can be cleansed or wasted)
  staggerPer10: 2, pushPerHex: 2, movePerHex: 1.5, shieldShare: 1,
  // statuses, damage points per turn
  status: { slow: 3, wither: 3, chill: 2, exposed: 3, taunt: 3, fatigue: 2, pin: 4, root: 4, grievous: 2, confused: 6, blind: 4, charm: 8,
    silence: 4, mez: 8, disarm: 4, fear: 5, marked: 3, judged: 3, quarry: 2,
    haste: 3, standfast: 2, clarity: 2, quickcast: 3, warded: 2, unmovable: 1, vanish: 4, evasion: 3, thorns: 2, deathSave: 6,
    empowered: 3, steeled: 3, zoc: 2, siege: 2, farsight: 1, bloodthirst: 2, reckless: 2, widen: 2, reach: 2, twin: 3, wrath: 2 }
};
const DOTS = ['burn', 'bleed', 'poison', 'regen'];
// Keys with effects too special to price by formula: the skill is marked for a look by hand.
const SPECIAL = ['triggers', 'summonId', 'swap', 'swapPet', 'swapMeter', 'transferStatus', 'cleanse', 'refundAP', 'drain', 'drainAlly', 'drainPerDebuff', 'drainIfPulled',
  'spendCharge', 'spendVerse', 'charge', 'echo', 'perDistinct', 'detonateRegen', 'consumeStatus', 'randomEach', 'exorcism', 'shieldScale', 'orderAlly', 'banner', 'pincer', 'trample', 'doctrine', 'wall', 'ledgerHeal', 'persist', 'markQuarry', 'petStrike', 'free'];

const owners = {}; for (const [cid, C] of Object.entries(D.classes)) if (C.selectable !== false) for (const a of (C.ab || [])) (owners[a] = owners[a] || []).push(cid);
const rows = [];
for (const [id, A] of Object.entries(AB)) {
  if (A.isAttack || id.startsWith('atk_') || !A.c) continue;
  const own = owners[id] || []; if (!own.length) continue;                          // enemy-only and unused skills are skipped
  if (CLS && !own.includes(CLS)) continue;
  const u = LO.derive(own[0], D.classes[own[0]].gear || {}, []); u.mods = { power: u.power, coefs: u.coefs };
  const calc = LO.skillCalc(u, A, id) || { total: 0, kind: null };
  const notes = [];
  // what it delivers
  // riders: the effect table (game/data/effect_values.js, design/effect_values.md) at the balance reference, for this skill resolved for its class
  let num = calc.total || 0;
  const pr = EFX.price(LO.resolve(u, A), D.combatRules.statuses, null, calc.kind === 'dmg' ? num : 0), riders = pr.total;
  for (const x of pr.parts) if (EFX.SETUP[x.key]) notes.push('setup:' + x.key);   // resources and board objects: a first formula only (phase 6)
  const spec = SPECIAL.filter(k => A[k] !== undefined); if (spec.length) notes.push('special:' + spec.join('+'));
  const area = !!A.area;
  const delivered = num + riders;
  // its budget
  const curve = A.c >= 2 ? (P.curve[Math.min(4, A.c)] || 1) : 1;
  const mana = A.m !== undefined ? A.m : A.c * 2, extraMana = mana - A.c * 2;
  const budget = P.perAP * A.c * curve * (1 + P.cdPerTurn * Math.min(P.cdMax, A.cd || 0)) * (1 + P.ctPer100 * (A.ct || 0) / 100)
    * Math.max(0.5, 1 + P.manaPerPoint * extraMana) * (area ? P.areaPerTarget : 1);
  const ratio = delivered / budget;
  rows.push({ id, name: A.n, cls: own.join('/'), c: A.c, m: mana, cd: A.cd || 0, ct: A.ct || 0, area: area ? A.area : '', kind: calc.kind || A.k,
    num: Math.round(num), riders: Math.round(riders * 10) / 10, delivered: Math.round(delivered * 10) / 10, budget: Math.round(budget * 10) / 10, ratio: Math.round(ratio * 100) / 100, notes: notes.join(' ') });
}
rows.sort((a, b) => Math.abs(Math.log(b.ratio || 0.01)) - Math.abs(Math.log(a.ratio || 0.01)));
const handOnly = r => r.delivered === 0;   // nothing priceable (summons, swaps, charges, reactions): listed apart, judged by hand
const shown = ALL ? rows : rows.filter(r => !handOnly(r) && (r.ratio < 0.75 || r.ratio > 1.3));
if (CSV) { const K = Object.keys(rows[0]); console.log(K.join(',')); shown.forEach(r => console.log(K.map(k => JSON.stringify(r[k])).join(','))); }
else {
  console.log('skill'.padEnd(22) + 'class'.padEnd(22) + 'AP mana cd  ct  area     num rider deliv budget ratio  notes');
  for (const r of shown) console.log(r.name.slice(0, 21).padEnd(22) + r.cls.slice(0, 21).padEnd(22) + String(r.c).padEnd(3) + String(r.m).padEnd(5) + String(r.cd).padEnd(4) + String(r.ct).padEnd(4) + (r.area || '-').padEnd(9)
    + String(r.num).padStart(3) + String(r.riders).padStart(6) + String(r.delivered).padStart(6) + String(r.budget).padStart(7) + String(r.ratio).padStart(6) + '  ' + r.notes);
  const priced = rows.filter(r => !handOnly(r)), n = priced.length, over = priced.filter(r => r.ratio > 1.3).length, under = priced.filter(r => r.ratio < 0.75).length, spec = priced.filter(r => r.notes).length;
  console.log('\n' + n + ' priced skills: ' + over + ' over budget, ' + under + ' under, ' + (n - over - under) + ' on budget (' + spec + ' of them also have effects to judge by hand, see notes).');
  console.log((rows.length - n) + ' skills have nothing priceable (summons, swaps, charges, reactions) and are judged by hand: ' + rows.filter(handOnly).map(r => r.name).join(', ') + '.');
}
