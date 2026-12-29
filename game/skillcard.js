/* Skill cards: one layout for the battle hold card and the learn, status and class screens, and the second line of a battle menu row.
   A number worked out for the unit looking is wrapped in .gc-n so it reads as one that changes with level and gear. Every tag and effect is a box that explains itself when held or tapped. */
(function () {
  const LO = () => window.GAME_LOADOUT, CR = () => window.GAME_DATA.combatRules;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const TAGS = {
    'Weapon': "Uses your weapon's crit and on-hit effects.", 'Weapon range': 'Reaches as far as your weapon does.',
    'Melee only': 'Needs a melee weapon.', 'Bladed only': 'Needs a sword, dagger, katana, axe, spear or polearm.', 'Shield only': 'Needs a shield.',
    'Fists only': 'Needs fist weapons or bare hands.', 'Bow / crossbow only': 'Needs a bow or crossbow.', 'Crossbow only': 'Needs a crossbow.', 'Ranged only': 'Needs a ranged weapon.',
    damage: 'Deals damage.', heal: 'Restores HP.', buff: 'Helps you or an ally.', debuff: 'Weakens a foe.', self: 'Affects the user.',
    melee: 'A close blow. Parry and other melee defences answer it.', ranged: 'Made from a distance. Ranged cover reduces it.',
    physical: 'Physical: armor reduces it.', magic: 'Magic: Resist reduces it.', spell: 'A spell. Silence stops it.',
    fire: 'Fire damage. Fire Resist reduces it.', cold: 'Cold damage. Cold Resist reduces it.', electric: 'Electric damage. Electric Resist reduces it.',
    holy: 'Holy damage. Holy Resist reduces it.', dark: 'Dark damage. Dark Resist reduces it.', poison: 'Poison damage. Poison Resist reduces it.',
    nature: 'Nature damage. Nature Resist reduces it.', arcane: 'Arcane damage. Arcane Resist reduces it.',
    area: 'Can hit more than one unit.', line: 'Hits along a straight line.', zone: 'Controls the ground around a unit.', terrain: 'Changes the ground.',
    stagger: 'Builds stagger, which can break a spell being cast.', dash: 'Moves the user as part of the skill.', stance: 'Stays on until you use it again or switch.',
    pierce: 'Ignores shield and Guard.', ward: 'A protection that springs when the right kind of hit lands.', shield: 'Gives a shield that absorbs damage.',
    support: 'Helps allies.', equip: 'Readies your gear.', coating: 'Coats your blade for your next hits.', 'self-cost': 'Costs you something besides AP and mana.',
    bleed: 'Causes bleeding over time.', drain: 'Heals from the damage dealt.', multi: 'Strikes more than once.', arrow: 'Changes the arrows you shoot.',
    aim: 'Uses or builds Aim.', mark: 'Marks one target.', trap: 'Hidden on a tile until a foe steps there.', revive: 'Brings back a fallen ally.',
    totem: 'Places a totem that acts on its own.', water: 'Water magic.', spirit: 'Works through your linked ally.', control: 'Limits what a foe can do.',
    metamagic: 'Changes your next spell.', mana: 'Gives or takes mana.', summon: 'Calls a unit to fight beside you.', enchant: "Adds an element to an ally's attacks.",
    song: 'A song. Songweavers bank a verse for each one.', blink: 'Jumps without walking the ground between.', stealth: 'Hides the user.', push: 'Moves a unit against its will.',
    cleanse: 'Removes harmful statuses.', doctrine: 'A Warlord order. One is active at a time.', execute: 'Stronger against badly hurt targets.',
    pet: 'Works with your companion.', swap: 'Trades places.', lifelink: 'Shares the damage dealt as healing.'
  };
  const AREA = { splash: 'Burst', ring: 'Ring', line: 'Line', cone: 'Cone', star: 'Star', wall: 'Wall', arc: 'Sweep', all: 'Whole field', chain: 'Chain' };
  const AREA_INFO = { splash: 'The target hex and those around it.', ring: 'Every hex around you.', line: 'A straight line.', cone: 'A widening spray.', star: 'Lines in every direction.', wall: 'Three hexes side by side.', arc: 'A sweep in front of you.', all: 'The whole battlefield.', chain: 'Jumps from one foe to the next.' };

  // Statuses and special rules a skill carries, as [label, explanation].
  function effects(R) {
    const out = [], seen = {}, add = (l, d) => { if (l && !seen[l]) { seen[l] = 1; out.push([l, d || '']); } };
    for (const fx of [R.fx, R.spray && R.spray.fx]) for (const k in fx || {}) { const s = CR().statuses[k]; if (s && s.label) add(s.label, s.desc); }
    if (R.stagger) add('Stagger', TAGS.stagger);
    if (R.ignore) add('Pierce', TAGS.pierce);
    if (R.drain) add('Drain', TAGS.drain);
    if (R.area) add(AREA[R.area], AREA_INFO[R.area]);
    return out;
  }
  const tags = (A, have) => LO().weaponTags(A).concat((A.tags || []).filter(t => t !== 'weapon')).filter(t => !have.some(e => e[0].toLowerCase() === t)).map(t => [LO().cap(t), TAGS[t] || '']);

  // What the skill does in numbers for this unit: { n, label } or null.
  function power(u, A, id) {
    if (!u) return null;
    const c = LO().skillCalc(u, A, id);
    if (!c || !c.total) return null;
    return { n: c.total, label: c.kind === 'heal' ? 'Heal' : c.kind === 'shield' ? 'Shield' : 'Damage' };
  }
  const resolve = (u, A) => u ? LO().resolve(u, A) : A;
  const rangeText = (u, A, R) => A.wr && !u ? 'Weapon' : R.r > 1 ? String(R.r) : R.r === 1 ? 'Melee' : null;

  // What a row with no number, range or effect says instead, by tag.
  const BLANK = [['arrow', 'changes your arrows'], ['coating', 'coats your blade'], ['stance', 'stance'], ['trap', 'trap'], ['totem', 'totem'], ['song', 'song'], ['metamagic', 'next spell'], ['summon', 'summon'], ['buff', 'buff'], ['support', 'support']];

  /* The second line of a battle menu row, as HTML: damage, range, mana, waits and costs, then effects. o = { id, unit, mana, fit }
     fit: about how many letters one line holds. The numbers always show; an effect that would pass it is left for the hold card. */
  function row(A, o) {
    const u = o.unit, R = resolve(u, A), n = v => '<span class="gc-n">' + esc(v) + '</span>', out = [], p = power(u, A, o.id);
    if (p) out.push(n(p.n) + (p.label === 'Damage' ? ' dmg' : ' ' + p.label.toLowerCase()));
    const r = rangeText(u, A, R);
    if (r === 'Melee') out.push(A.wr ? n('melee') : 'melee'); else if (r) out.push('range ' + (A.wr || R.r !== A.r ? n(r) : esc(r)));
    if (R.mv) out.push('move ' + esc(R.mv));
    if (o.mana) out.push((o.mana !== A.m ? n(o.mana) : o.mana) + ' MP');
    if (R.cd) out.push('cd ' + R.cd);
    if (R.late) out.push('lands next turn'); else if (R.ct) out.push('cast ' + Math.min(CR().cast.maxCt, R.ct) + '%');
    if (R.hpCostPct) out.push('-' + Math.round(R.hpCostPct * 100) + '% HP');
    if (R.k === 'summon' && !R.place) out.push(R.revive ? 'needs a body' : 'summon');
    if (R.corpse) out.push('needs a corpse');
    const all = out.slice(), len = x => x.replace(/<[^>]*>/g, '').length + 3;
    let used = all.reduce((t, x) => t + len(x), 0);
    for (const e of effects(R)) { if (e[0] === A.n || p && p.label === 'Shield' && e[0] === 'Shield') continue; const x = esc(e[0]); if (all.length && o.fit && used + len(x) > o.fit + 3) continue; all.push(x); used += len(x); }
    const kind = BLANK.find(t => (A.tags || []).includes(t[0]));
    if (kind && !p && !r && all.length === out.length && !all.includes(kind[1])) all.push(kind[1]); // only waits and costs so far: say what it is
    if (!all.length) all.push(esc(kind ? kind[1] : A.k === 'heal' ? 'heal' : A.k === 'dmg' ? 'attack' : 'on yourself'));
    return all.map(x => '<span class="gc-bit">' + x + '</span>').join(' · ');
  }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
  function chips(card, title, list) {
    if (!list.length) return;
    const sec = el('div', 'gc-sec'), wrap = el('div', 'gc-chips'), info = el('div', 'gc-info');
    sec.append(el('div', 'gc-h', title), wrap, info);
    list.forEach(([label, desc]) => {
      const b = el('button', 'gc-chip', label); b.type = 'button'; let t = 0;
      const show = () => { wrap.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); info.textContent = desc || label; };
      b.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(show, 350); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, () => clearTimeout(t)));
      b.addEventListener('click', e => { e.stopPropagation(); show(); });
      b.addEventListener('contextmenu', e => { e.preventDefault(); show(); });
      wrap.appendChild(b);
    });
    card.appendChild(sec);
  }

  /* The card. o = { id, name, unit, ap, mana, notes: [text], maths, tag } (maths: show the breakdown; tag: a word after the name) */
  function build(A, o) {
    const u = o.unit || null, R = resolve(u, A), card = el('div', 'gc'), head = el('div', 'gc-top'), cost = el('span', 'gc-cost');
    head.append(el('b', 'gc-name', o.name || A.n), cost);
    const ap = o.ap !== undefined ? o.ap : A.c, mana = o.mana !== undefined ? o.mana : u && A.mAdd ? LO().manaCost(A, u) : A.m;
    if (ap !== undefined) cost.appendChild(el('span', ap !== A.c ? 'gc-n' : '', ap + ' AP'));
    if (mana) { cost.appendChild(document.createTextNode(' · ')); cost.appendChild(el('span', mana !== A.m && !(A.mAdd && o.mana === undefined) ? 'gc-n' : '', mana + ' MP' + (A.mAdd && !(u && u.manaMax) ? ' + ' + A.mAdd + '% of max' : ''))); }
    card.appendChild(head);
    if (o.tag) card.appendChild(el('div', 'gc-sub', o.tag));
    const stats = el('div', 'gc-stats'), stat = (label, v, calc) => { const d = el('div', 'gc-stat'); d.append(el('small', '', label), el('b', calc ? 'gc-n' : '', v)); stats.appendChild(d); };
    const p = power(u, A, o.id), r = rangeText(u, A, R);
    if (p) stat(p.label, p.n, true);
    if (r) stat('Range', r, !!u && (!!A.wr || R.r !== A.r));
    if (R.mv) stat('Move', R.mv);
    if (R.cd) stat('Cooldown', R.cd);
    if (R.ct) stat('Cast', Math.min(CR().cast.maxCt, R.ct) + '%');
    if (stats.childNodes.length) card.appendChild(stats);
    const desc = el('div', 'gc-desc');
    (u ? LO().descParts(u, A) : [{ t: LO().pctDesc(A) }]).forEach(x => desc.appendChild(x.calc ? el('span', 'gc-n', x.t) : document.createTextNode(x.t)));
    card.appendChild(desc);
    const fx = effects(R);
    chips(card, 'Effects', fx);
    chips(card, 'Tags', tags(A, fx));
    (o.notes || []).filter(Boolean).forEach(n => card.appendChild(el('div', 'gc-note', n)));
    const t = o.maths && u ? LO().skillCalcText(u, A, o.id) : null;
    if (t && (t.detail || t.extra.length)) {
      const m = el('div', 'gc-sec gc-maths'); m.appendChild(el('div', 'gc-h', 'Your numbers'));
      [t.detail].concat(t.extra, A.k === 'dmg' ? ['Enemy armor and Resist reduce damage.'] : []).filter(Boolean).forEach(s => m.appendChild(el('div', '', s)));
      card.appendChild(m);
    }
    return card;
  }

  let back = null;
  const close = () => { if (back) back.remove(); back = null; };
  function open(A, o) {
    close();
    back = el('div', 'gc-back');
    const box = el('div', 'gc-box'), x = el('button', 'gc-close', 'Close');
    x.type = 'button'; x.addEventListener('click', close);
    box.append(build(A, o), x); back.appendChild(box);
    back.addEventListener('click', e => { if (e.target === back) close(); });
    document.body.appendChild(back);
  }

  const css = document.createElement('style');
  css.textContent = `
.gc{--calc:#6fe3c1;text-align:left;color:#e9e4d3;font:14px/1.4 system-ui}
.gc-n,#acts button.a small .gc-n{color:#6fe3c1;font-weight:700}
#acts button.a small .gc-bit{white-space:nowrap}
.gc-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.gc-name{font:700 18px 'Cardo',Palatino,Georgia,serif;color:#fff}
.gc-cost{color:#e2b24c;font-weight:700;font-size:13px;white-space:nowrap}
.gc-sub{color:#8da1af;font-size:12px}
.gc-stats{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.gc-stat{flex:1 1 64px;border:1px solid #3a5266;border-radius:6px;padding:3px 8px;background:#0d151d}
.gc-stat small{display:block;color:#8da1af;font-size:10px;text-transform:uppercase;letter-spacing:.08em}
.gc-stat b{font-size:16px}
.gc-desc{margin-top:8px}
.gc-sec{margin-top:9px;border-top:1px solid #3a5266;padding-top:6px}
.gc-h{color:#8da1af;font-size:10px;text-transform:uppercase;letter-spacing:.1em;margin-bottom:4px}
.gc-chips{display:flex;flex-wrap:wrap;gap:5px}
.gc .gc-chip{font:600 12px system-ui;color:#e9e4d3;background:#22344a;border:1px solid #4a6680;border-radius:6px;padding:4px 9px;min-height:28px;width:auto;margin:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.gc .gc-chip.on{border-color:#e2b24c;color:#e2b24c}
.gc-info:not(:empty){margin-top:5px;font-size:12.5px;color:#e2d3a8}
.gc-note{margin-top:6px;font-size:12px;color:#e2b24c}
.gc-maths{color:#a9c8ef;font-size:12.5px}
.gc-back{position:fixed;inset:0;z-index:45;background:#0009;display:flex;align-items:center;justify-content:center;padding:12px}
.gc-box{width:min(360px,100%);max-height:calc(var(--vh,1vh)*88);overflow:auto;background:#152331;border:1px solid #e2b24c;border-radius:10px;padding:12px 14px;box-shadow:0 8px 28px #000c}
.gc-close{display:block;width:100%;margin-top:10px;min-height:36px;border-radius:6px;border:1px solid #3a5266;background:#22344a;color:#e9e4d3;font:600 13px system-ui}
.gc-kit>.gc{border-top:1px solid #e2b24c66;padding:9px 0}
.gc-kit>.gc.no{opacity:.6}
#stv .stv-detb,#vic .stv-detb{background:#152331}
`;
  document.head.appendChild(css);
  window.GAME_CARD = { build, row, open, close, TAGS };
})();
