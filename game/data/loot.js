/* Loot and shops (design/loot_and_shops.md; shops: design/shops_and_merchants.md).
   - Shops: three styles, smith, outfitter and arcanum (L.styles). A shop always carries its style's whole line; only the tier varies (gear_tiers.js).
     The one exception is the arcanum's elemental wands and staves: it holds L.elements of each, drawn again every four days.
     A capital has all three styles, a market one, a village or a town one narrower kind (L.kinds, L.places), never the same as its nearest neighbor's. C.NODES[id].shopStyles lists the styles, .shopKind the kind; C.shopStyle(item) says whose line an item is in.
   - Drops: after a won fight, one chance at one item a slain foe was wearing (even weights), plus a separate chance at a small purse of gold.
     Wild monsters, summons and the arena drop nothing (but see the tier 11 finds below). The roll is seeded by the fight, the day, the foes slain and the battle count, so a reload does not reroll it.
   - Tier 11 (design/gear_tiers_11.md) is only found, by a party of level 50: a won road or war fight (L.elite.chance, more when its leader fell),
     and always from the boss of a plot stronghold. The land the fight is in favours two elements.
   - Result: C.applyEncounterResult returns { drops: [itemId], purse: gold } besides what it returned before. Everything is in GAME_CAMPAIGN.LOOT to tune. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA, LO = window.GAME_LOADOUT;
    if (!C || !S || !D || !C.STORY_WORLD || !C.GOLD || !C.applyEncounterResult || !C.encounterBuilds || !D.gearTiers || C.LOOT) return false;
    const G = D.gear, T = D.gearTiers;
    const L = C.LOOT = {
      styles: {                                                                           // every sellable tier 1 item is in one line, in the order it is shown
        smith: { name: 'Smith', desc: 'Swords, axes, hammers, polearms, shields and plate.',
          items: 'iron_sword iron_mace hand_axe spear halberd greatsword battle_axe maul runeblade scepter spellcleaver round_shield tower_shield plate_helm plate_armor vigor_ring' },
        outfitter: { name: 'Outfitter', desc: 'Bows, crossbows, daggers, fist weapons, bucklers and leather.',
          items: 'steel_dagger javelin longbow hand_crossbow crossbow katana wraps knuckles claws hexblade runebow buckler chain_coif chain_hauberk traveler_boots swift_charm focus_charm' },
        arcanum: { name: 'Arcanum', desc: 'Wands, staves, books, relics, robes and charms. The wands and staves change every few days.',
          items: 'lute warstaff spellbook battle_codex tome_focus holy_relic totem warding_totem silk_hood mystic_robe mana_ring sage_pendant healer_locket siphon_band warding_amulet ember_ward frost_ward storm_ward',
          wands: 'wand_fire wand_cold wand_storm wand_arcane wand_holy wand_shadow wand_nature wand_poison', staves: 'staff_fire staff_cold staff_storm staff_arcane staff_holy staff_shadow staff_nature staff_poison' }
      },
      kinds: {                                                                            // a village or a town sells one narrower kind; `style` is the line whose jobs and tier it goes by (shop_unlocks.js)
        blades: { style: 'smith', name: 'Blades', desc: 'Swords, daggers and everything else with an edge and a hilt.', items: 'iron_sword steel_dagger greatsword katana runeblade hexblade spellcleaver' },
        axes: { style: 'smith', name: 'Axes and hammers', desc: 'Axes, maces, mauls, spears and halberds.', items: 'iron_mace hand_axe spear halberd battle_axe maul scepter' },
        heavy: { style: 'smith', name: 'Heavy armor', desc: 'Plate, and the shields that go with it.', items: 'round_shield tower_shield plate_helm plate_armor' },
        bows: { style: 'outfitter', name: 'Bows', desc: 'Bows, crossbows and javelins.', items: 'javelin longbow hand_crossbow crossbow runebow' },
        leather: { style: 'outfitter', name: 'Leather', desc: 'Leather armor, bucklers, and wraps and claws for the hands.', items: 'wraps knuckles claws buckler chain_coif chain_hauberk' },
        wands: { style: 'arcanum', name: 'Wands and staves', desc: 'Wands and staves. Most of them change every few days.', items: 'warstaff', elements: 3 },
        robes: { style: 'arcanum', name: 'Robes and relics', desc: 'Robes, books, relics, totems and lutes.', items: 'lute spellbook battle_codex tome_focus holy_relic totem warding_totem silk_hood mystic_robe' },
        accessories: { style: 'arcanum', name: 'Accessories', desc: 'Rings, charms, amulets and boots.', items: 'vigor_ring mana_ring traveler_boots swift_charm focus_charm sage_pendant healer_locket siphon_band warding_amulet ember_ward frost_ward storm_ward' }
      },
      elements: 2,                                                                        // how many elemental wands, and how many staves, an arcanum holds at a time
      restockDays: 4,
      byType: { capital: 'smith outfitter arcanum', market: 'smith', other: 'blades' },   // a capital has all three; the rest are fallbacks for a place not listed below
      places: {                                                                           // a market has a whole style, a village or a town a kind; never the same as the nearest shop by road (tests/tloot.js checks it)
        harrow_farms: 'wands', wayfarers_rest: 'axes', driftmoor_farm: 'heavy', hobbs_reach: 'robes', kingsway_cross: 'blades', rivermeet: 'accessories', pennant_green: 'bows', pilgrims_well: 'axes',
        stonebridge: 'smith', low_docks: 'arcanum', greywater_landing: 'bows', tollhouse_quay: 'bows', stilt_market: 'arcanum', grain_exchange: 'smith', canalgate: 'blades', mercers_row: 'outfitter', tollbridge_camp: 'leather', barge_landing: 'robes',
        synod_gardens: 'arcanum', orchard_row: 'leather', pilgrims_stair: 'heavy', scriptorium_row: 'arcanum', lamplighters_rest: 'axes',
        cradlepine: 'blades', bramblewick: 'wands', seedwatch: 'bows', tanglewick: 'accessories',
        anvil_works: 'smith', glimmer_vein: 'leather', frostgate: 'robes', pickaxe_row: 'wands', stonehearth: 'blades', cogsmith_row: 'outfitter',
        koestielve: 'outfitter', frozen_ford: 'heavy', rimewater: 'accessories',
        barley_wharf: 'leather', copperfield: 'axes', peat_cuts: 'wands', slagmarket: 'smith',
        marshlight: 'heavy', bilgeport: 'outfitter', toadstool_market: 'arcanum'
      },
      fixedShops: ['the_sandring'],                                                      // places that set their own stock (the arena stall) have no style
      friendly: { low_docks: ['wand_shadow', 'staff_shadow'] },                           // always there at Friendly or Allied standing, whatever the draw (joins the place's shopFriendly list)
      drop: {
        ordinary: 0.30, leaderFell: 0.50, named: 1, floor: 0.35, boss: 1, bossRepeat: 0.5, replay: 0.5,   // chance of one item
        leaderAccessory: 0.25                                                             // when a leader fell and an item drops, the share that is an accessory instead
      },
      purse: {                                                                            // [chance, share of the standard pay for a fight at that level (C.goldFor)]
        ordinary: [0.35, 0.15], leaderFell: [0.60, 0.25], named: [1, 0.25], floor: [0.35, 0.15], boss: [1, 0.25], min: 5
      },
      elite: { level: 50, chance: 0.05, leaderFell: 0.15, favourWeight: 4,                 // tier 11 finds
        lands: { crownlands: ['holy', 'electric'], free_marches: ['electric', 'nature'], dwarven_holds: ['fire', 'arcane'], iceflow: ['cold', 'electric'], river_cities: ['poison', 'dark'],
          voldun: ['arcane', 'holy'], elven_realms: ['nature', 'arcane'], orc_lands: ['fire', 'dark'], goblin_fens: ['poison', 'nature'] } },
      signature: {                                                                        // foe class: extra items it can drop besides what it wears
        necro: ['staff_shadow', 'siphon_band'], shadowmage: ['staff_shadow'], shadowknight: ['siphon_band'], blood_knight: ['siphon_band']
      },
      iceFaction: 'ivory'                                                                 // any caster of this faction can drop the Frost Staff
    };
    const NOT_LEADERS = ['siphon_band'];                                                 // never a leader's accessory: it has its own carriers (L.signature)
    const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const rng = seed => { let x = hsh(seed) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
    const baseItems = Object.keys(G).filter(i => !(G[i].tier > 1) && !G[i].unique && !G[i].token && G[i].price);
    const sellable = baseItems.filter(i => !NOT_LEADERS.includes(i));

    // ---- shops: three styles ----
    const lines = {}, styleOf = {};
    Object.entries(L.styles).forEach(([s, x]) => { lines[s] = x.items.split(' '); [x.items, x.wands, x.staves].filter(Boolean).forEach(l => l.split(' ').forEach(i => { styleOf[i] = s; })); });
    { const bad = Object.keys(styleOf).filter(i => !G[i]).concat(baseItems.filter(i => !styleOf[i])); if (bad.length) throw new Error('loot: not in exactly one shop line, or unknown: ' + bad.join(', ')); }
    { const seen = {}; Object.entries(L.kinds).forEach(([k, x]) => x.items.split(' ').forEach(i => { seen[i] = (seen[i] || 0) + 1; })); const fixed = [].concat(...Object.values(lines)), bad = fixed.filter(i => seen[i] !== 1).concat(Object.keys(seen).filter(i => !fixed.includes(i))); if (bad.length) throw new Error('loot: not in exactly one shop kind: ' + bad.join(', ')); }
    C.shopStyle = id => styleOf[T.baseOf(id)] || null;
    C.shopKind = id => L.kinds[(C.NODES[id] || {}).shopKind] || null;
    C.shopStyleAt = (id, item) => { const k = C.shopKind(id); return k ? k.style : C.shopStyle(item); };   // whose jobs and tier an item goes by at this place: a blade shop's daggers go by the smith
    Object.keys(C.NODES).forEach(id => {
      const n = C.NODES[id]; if (!n.shop || n.arena || n.fixedShop || L.fixedShops.includes(id)) return;
      const own = n.type === 'capital' ? L.byType.capital : L.places[id] || L.byType[n.type] || L.byType.other, kind = L.kinds[own];
      if (kind) { n.shopKind = own; n.shopStyles = [kind.style]; n.shop = kind.items.split(' '); return; }
      n.shopStyles = own.split(' '); n.shop = [].concat(...n.shopStyles.map(s => lines[s]));
    });
    Object.entries(L.friendly).forEach(([id, items]) => { const n = C.NODES[id]; if (n && n.shop) n.shopFriendly = [...new Set((n.shopFriendly || []).concat(items))]; });
    // the wands and staves an arcanum holds now: a draw per place, per game and per restock
    C.shopElements = (st, id) => {
      const x = L.styles.arcanum, kind = C.shopKind(id), count = (kind && kind.elements) || L.elements, r = rng('elements|' + C.tavernLuck(st) + id + '|' + Math.floor(st.world.day / L.restockDays));
      return [].concat(...[x.wands, x.staves].map(l => { const pool = l.split(' '), out = []; while (out.length < count && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }));
    };
    // a styled shop never sells out and takes no pedlar's odds and ends; the core rotation is left to places with their own stock
    { const rs0 = C.rotateStock; C.rotateStock = function (st, id, base) {
        const n = C.NODES[id]; if (!n || !n.shopStyles) return rs0.apply(this, arguments);
        const kind = C.shopKind(id), has = i => kind || n.shopStyles.includes(styleOf[i]); return { stock: [...new Set(((kind ? kind.elements : n.shopStyles.includes('arcanum')) ? C.shopElements(st, id) : []).concat(base.filter(has)))], notes: [] };
      }; }

    // ---- tier 11 finds ----
    // the element first (the land's two weigh more), then any piece of that element
    C.elitePick = (area, r) => {
      const fav = L.elite.lands[area] || [], list = T.elite.elements, w = list.map(e => fav.includes(e) ? L.elite.favourWeight : 1);
      let x = r() * w.reduce((a, b) => a + b, 0), el = list[list.length - 1];
      for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) { el = list[i]; break; } }
      const pool = T.eliteIds.filter(i => G[i].element === el); return pool[Math.floor(r() * pool.length)];
    };
    const partyAt = st => { const l = (st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 1; };
    // { chance, area } for a fight before it is settled, or null if it can give no tier 11 piece
    C.eliteChance = (st, encId, optionId, res) => {
      const E = C.ENCOUNTERS[encId]; if (!E || E.arena || !(res && res.won) || res.draw || partyAt(st) < L.elite.level) return null;
      if (E.dungeon) { const d = C.DUNGEONS[E.dungeon]; return d && d.plot && E.floor === d.floors.length ? { chance: 1, area: C.areaOf(d.parent) } : null; }
      const war = /^atk_/.test(encId); if (encId !== 'wander' && !war) return null;
      const info = C.encounterBuilds(encId, optionId), lead = info && info.objective && info.objective.type === 'leader' ? info.builds[info.objective.leader || 0] : null;
      const fell = !!(lead && (res.kills || []).some(k => k.victimTeam === 'E' && String(k.victim) === String(lead.id)));
      const w = st.world.wander || {};
      return { chance: fell ? L.elite.leaderFell : L.elite.chance, area: C.areaOf(war ? st.world.location : w.to || w.at || st.world.location) };
    };
    { const ae1 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) {
        const f = C.eliteChance(st, encId, optionId, res), seed = 'elite|' + encId + '|' + st.world.day + '|' + (st.campaign && st.campaign.battles || []).length + '|' + (res && res.turns || 0) + '|' + ((res && res.kills) || []).map(k => k.victim).join(',');
        const out = ae1.apply(this, arguments); if (!f || !out || !out.ok) return out;
        const r = rng(seed); if (r() < f.chance) { const id = C.elitePick(f.area, r); st.inventory.items[id] = (st.inventory.items[id] || 0) + 1; out.drops = (out.drops || []).concat(id); }
        return out; }; }

    // ---- drops ----
    const wearsGear = b => b && b.gear && Object.keys(b.gear).length && D.classes[b.primary] && D.classes[b.primary].selectable !== false && !D.classes[b.primary].monster;
    const canDrop = id => G[id] && !G[id].unique && !G[id].token && G[id].price;
    const isCaster = b => { const c = D.classes[b.primary] || {}; return c.role === 'caster' || c.role === 'healer' || b.primary === 'apprentice' || b.primary === 'shadowmage'; };
    function pickDrop(info, slain, leaderFell, r) {
      const band = T.tierForLevel(info.rec || 1);
      if (leaderFell && r() < L.drop.leaderAccessory) {
        const acc = sellable.filter(i => G[i].slot === 'Accessory' && T.reached(i, band)); if (acc.length) return T.tierItem(acc[Math.floor(r() * acc.length)], band);
      }
      const pool = [];
      slain.forEach(b => {
        const worn = Object.values(b.gear).filter(i => canDrop(i) && T.reached(i, band)); worn.forEach(i => pool.push(i));
        const tier = Math.max(1, ...worn.map(i => T.tierOfItem(i)));
        (L.signature[b.primary] || []).forEach(i => { if (canDrop(i)) pool.push(T.tierItem(i, tier)); });
        if (isCaster(b) && b.faction === L.iceFaction && canDrop('staff_cold')) pool.push(T.tierItem('staff_cold', tier));
      });
      return pool.length ? pool[Math.floor(r() * pool.length)] : null;
    }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) {
        const E = C.ENCOUNTERS[encId], won = !!(res && res.won), info = won && E && !E.arena ? C.encounterBuilds(encId, optionId) : null;
        const replay = !!(encId !== 'wander' && st.campaign && st.campaign.completed && st.campaign.completed.includes(encId));
        const dg = info && E.dungeon ? C.dungeonStatus(st, E.dungeon) : null, battles = (st.campaign && st.campaign.battles || []).length, day = st.world.day;
        const out = ae0.apply(this, arguments); if (!info || !out || !out.ok) return out;
        const killed = new Set((res.kills || []).filter(k => k.victimTeam === 'E').map(k => String(k.victim)));
        const slain = info.builds.filter(b => killed.has(String(b.id)) && wearsGear(b)); if (!slain.length) return out;
        const lead = info.objective && info.objective.type === 'leader' ? info.builds[info.objective.leader || 0] : null, leaderFell = !!(lead && killed.has(String(lead.id)));
        const named = slain.some(b => C.NAMED && C.NAMED[b.name]);
        let cd = L.drop.ordinary, cp = L.purse.ordinary;
        if (E.dungeon) { const boss = dg && E.floor === dg.floors; if (boss) { cd = dg.clears > 0 ? L.drop.bossRepeat : L.drop.boss; cp = L.purse.boss; } else { cd = L.drop.floor; cp = L.purse.floor; } }
        else if (named) { cd = L.drop.named; cp = L.purse.named; } else if (leaderFell) { cd = L.drop.leaderFell; cp = L.purse.leaderFell; }
        if (replay) cd *= L.drop.replay;
        const r = rng('loot|' + encId + '|' + day + '|' + slain.map(b => b.id).join(',') + '|' + battles), rollDrop = r(), rollPurse = r();
        if (rollDrop < cd) { const id = pickDrop(info, slain, leaderFell, r); if (id && G[id]) { st.inventory.items[id] = (st.inventory.items[id] || 0) + 1; out.drops = [id]; } }
        if (rollPurse < cp[0]) { const g = Math.max(L.purse.min, Math.round(C.goldFor(info.rec || 1) * cp[1] * (replay ? L.drop.replay : 1))); st.inventory.gold += g; out.purse = g; }
        return out; }; }
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
