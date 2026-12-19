/* Quest fights scale with the party (user, 2026-12-19).
   A one-time quest or story fight (an encounter with `once`, not a dungeon floor, hunt or arena bout) is fought at the party's
   level when the party has outgrown it, never below its written level. XP rises with it (written XP x (40 + 14 x level) over
   (40 + 14 x written level), the curve the written fights follow); gold by the rise in a fight's pay (C.goldFor).
   The level goes in before every other wrapper runs (this one is the outermost), so enemy level, kits and gear tiers, the enemy
   count by tier (C.scaleEnemies) and the pay all follow it. The encounter record is put back as written after each call. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN; if (C.QUEST_SCALE) return; C.QUEST_SCALE = { xp: lv => 40 + 14 * lv };
    const stNow = () => { try { return (window.GAME_SHELL && window.GAME_SHELL.state && window.GAME_SHELL.state()) || C._storyState || null; } catch (e) { return C._storyState || null; } };
    const partyLv = st => { if (!st || !st.party || !st.roster) return 0; const l = st.party.map(id => (st.roster.find(u => u.id === id) || {}).level || 1); return l.length ? Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / l.length)) : 0; };
    C.questScales = E => !!(E && E.once && !E.dungeon && !E.hunt && !E.arena && !E.small && E.rec);
    // the level a quest fight is fought at for this save (its written level when it doesn't scale)
    C.questLevel = (encId, st) => { const E = C.ENCOUNTERS[encId]; if (!E) return 0; return C.questScales(E) ? Math.max(E.rec, partyLv(st || stNow())) : (E.rec || 1); };
    const xpFor = (xp, from, to) => Math.round(xp * C.QUEST_SCALE.xp(to) / C.QUEST_SCALE.xp(from));
    const eb0 = C.encounterBuilds;
    C.encounterBuilds = function (encId, optionId) {
      const E = C.ENCOUNTERS[encId]; if (!C.questScales(E)) return eb0.apply(this, arguments);
      const was = E.rec, lv = C.questLevel(encId); if (lv <= was) return eb0.apply(this, arguments);
      E.rec = lv; let r; try { r = eb0.apply(this, arguments); } finally { E.rec = was; }
      if (r && r.reward && r.reward.xp) r.reward = Object.assign({}, r.reward, { xp: xpFor(r.reward.xp, was, lv) });
      // gold_economy.js paid written gold x goldMult(lv); pay written x goldMult(written level) x the rise in a fight's pay instead
      if (r && r.reward && r.reward.gold && C.goldFor && C.goldMult && E.goldScaled !== false) r.reward = Object.assign({}, r.reward, { gold: Math.round(r.reward.gold / C.goldMult(lv) * C.goldMult(was) * C.goldFor(lv) / C.goldFor(was)) });
      if (r) r.scaledFrom = was;
      return r;
    };
    // the save in play is known while a result is applied, which also reads the builds
    const ae0 = C.applyEncounterResult;
    C.applyEncounterResult = function (st) { C._storyState = st; return ae0.apply(this, arguments); };
  }
  const ready = () => { const C = window.GAME_CAMPAIGN; return C && C.encounterBuilds && C.applyEncounterResult && C.ENEMY_KITS && C.STORY_WORLD; };
  // wait for the enemy kits and the gold scaling to wrap first, so this wrapper is outside them (gold may be left out in tests)
  if (ready() && window.GAME_CAMPAIGN.GOLD) go();
  else if (typeof setTimeout === 'function') { let n = 0; (function wait() { if (ready() && (window.GAME_CAMPAIGN.GOLD || n > 200)) return go(); if (++n < 600) setTimeout(wait, 25); })(); }
})();
