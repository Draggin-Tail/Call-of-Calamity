// Effect values (design/effect_values.md): every status field, status, trigger and skill key has a price; prices have the right sign.
// Run: cd tests && node teffects.js | grep -v ^PASS        LIST=1 prints every player skill's extras at the balance reference.
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  ' + JSON.stringify(info))); if (!c) fails++; };
const w = require('./real_ld.js')(), D = w.GAME_DATA, LO = w.GAME_LOADOUT, E = require('../' + (process.env.GAME_DIR || 'game').replace(/^\.\.\//, '') + '/data/effect_values.js');
const S = D.combatRules.statuses;
const miss = E.missing(D);
ok('everything a skill or status uses has a price (' + miss.length + ' missing)', !miss.length, miss.slice(0, 40));
const v = (n, t, k) => E.status(S, n, t, k).v;
ok('harmful statuses are worth less than nothing to their bearer', ['slow', 'wither', 'stun', 'exposed', 'blind', 'root', 'pin', 'silence', 'fatigue', 'chill', 'grievous', 'marked', 'scorched', 'charm', 'mez', 'disarm', 'fear', 'dizzy', 'disrupt'].every(n => v(n, 1) < 0),
  ['slow', 'wither', 'stun', 'exposed', 'blind', 'root', 'pin', 'silence', 'fatigue', 'chill', 'grievous', 'marked', 'scorched', 'charm', 'mez', 'disarm', 'fear', 'dizzy', 'disrupt'].filter(n => v(n, 1) >= 0));
ok('helpful statuses are worth something to their bearer', ['haste', 'empowered', 'steeled', 'quick', 'orders', 'evasion', 'warded', 'standfast', 'clarity', 'farsight', 'focus', 'bloodthirst', 'tranquil'].every(n => v(n, 1) > 0),
  ['haste', 'empowered', 'steeled', 'quick', 'orders', 'evasion', 'warded', 'standfast', 'clarity', 'farsight', 'focus', 'bloodthirst', 'tranquil'].filter(n => v(n, 1) <= 0));
ok('a stun costs a turn (as likely in the fight as any); a mesmerize less (it can break)', Math.abs(v('stun', 1) + E.REF.out * (0.8 + E.REF.castChance)) < 0.01 && v('mez', 1) > v('stun', 1));
{ const a = n => Math.abs(v('slow', n)); ok('longer lasts more, but fades', a(3) > a(2) && a(3) > 2 * a(1) && a(3) < 3 * a(1)); }
ok('stacks add up', Math.abs(v('exposed', 2, 2) - 2 * v('exposed', 2, 1)) < 1e-9);
ok('damage over time counts its ticks, fading, times the share that counts', Math.abs(v('bleed', [3, 4]) + 4 * (1 + 0.8 + 0.64) * E.REF.dotEff) < 1e-9 && v('regen', [2, 5]) > 0);
ok('a turn of anything is worth no more than the turns that still matter', Math.abs(v('slow', 20) - v('slow', E.REF.turnsLeft)) < 1e-9);
// every player skill prices without errors, and riders count for their user
const unit = cls => { const u = LO.derive(cls, D.classes[cls].gear || {}, []); u.mods = { power: u.power, coefs: u.coefs }; return u; }, rows = [];
let bad = [];
for (const cls of Object.keys(D.classes).filter(c => D.classes[c].selectable !== false)) { const u = unit(cls);
  for (const id of D.classes[cls].ab) { const A = D.abilities[id]; if (!A) continue; let R, p, dmg = 0;
    try { R = LO.resolve(u, A); const sc = LO.skillCalc(u, A, id); dmg = sc && sc.kind === 'dmg' ? sc.total : 0; p = E.price(R, S, null, dmg); } catch (e) { bad.push(id + ': ' + e.message); continue; }
    if (!isFinite(p.total)) bad.push(id + ': not a number'); rows.push([cls, A.n, A.c + 'AP', dmg, p.total, p.parts.map(x => x.key + ' ' + x.v).join(', ')]); } }
ok('every player skill prices to a number', !bad.length, bad.slice(0, 10));
const by = id => rows.find(r => r[1] === id);
ok('Shield Bash\'s stagger is worth something (its shove, on open ground, about nothing)', by('Shield Bash')[4] > 1.5, by('Shield Bash'));
ok('Pocket Sand\'s Blind and Slow are worth something', by('Pocket Sand')[4] > 3, by('Pocket Sand'));
if (process.env.LIST) for (const r of rows.filter(r => r[4]).sort((a, b) => b[4] - a[4])) console.log(r.join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
