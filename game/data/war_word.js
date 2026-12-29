/* War word for everyone else (user, 2026-12-17; design/war_news.md). Major war news pops up on screen only when your sworn faction is in it
   (relations.js, C.relNews). Everything else is posted on notice boards and told as tavern rumours, from the same list (st.world.rel.news):
   - Notice boards (towns, markets, capitals, castles): the two newest items of the last 20 days that did not pop up for you.
   - Tavern rumours: on about one talk in three, a drinker tells an item of the last 40 days that did not pop up, once each.
   Needs relations.js (C.relNews, C.relState), campaign.js (C.noticeBoard, C.TV_PEOPLE, C.areaOf) and tavern_talk.js (C.talkAt).
   State: st.world.warHeard { key: day } (kept 60 days). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN;
    if (!C || !C.relNews || !C.relState || !C.noticeBoard || !C.talkAt || !C.TV_PEOPLE) return false;
    if (C.WAR_WORD) return true;
    const W = C.WAR_WORD = { kinds: ['war', 'peace', 'ally', 'attack', 'defect', 'fallen', 'union', 'incident', 'supply', 'grab', 'terms'], board: { days: 20, max: 2 }, rumour: { days: 40, chance: 33, keep: 60 } };
    const day = st => st.world.day, key = n => n.day + '|' + n.text;
    const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    // recent major news that did not pop up for the player, newest first
    C.warWordItems = function (st, days) {
      const r = st.world.rel; if (!r || !r.news) return [];
      return r.news.filter(n => W.kinds.includes(n.kind) && !n.pop && day(st) - n.day <= days).slice().reverse();
    };
    const heard = st => { const w = st.world, h = w.warHeard || (w.warHeard = {}); Object.keys(h).forEach(x => { if (day(st) - h[x] > W.rumour.keep) delete h[x]; }); return h; };
    // what the player knows: it popped up, they did it or saw it themselves (quiet), a board posted it or a tavern told it; the player's own story news is always theirs
    C.warKnown = (st, n) => !W.kinds.includes(n.kind) || !!n.pop || !!n.quiet || !!(st.world.warHeard && st.world.warHeard[key(n)]);
    // ---- notice boards ----
    { const nb0 = C.noticeBoard; C.noticeBoard = function (st, id) {
      const out = nb0.apply(this, arguments); if (!out) return out;
      const posted = C.warWordItems(st, W.board.days).slice(0, W.board.max), h = heard(st); posted.forEach(n => { if (!h[key(n)]) h[key(n)] = day(st); });   // a posted notice is something you have read
      const items = posted.map(n => 'Posted by the heralds: ' + n.text);
      if (!items.length) return out;
      return out.slice(0, 1).concat(items, out.slice(1)).slice(0, 5); }; }
    // ---- tavern rumours ----
    const lead = t => t.replace(/^The /, 'the ');
    const OPEN = [t => 'They are saying ' + lead(t), t => 'Word came up the road: ' + lead(t), t => 'Have you heard? ' + t];
    { const ta0 = C.talkAt; C.talkAt = function (st, at) {
      const h = heard(st);
      if (hash(C.tavernLuck(st) + at + '|warword|' + day(st) + '|' + (st.world.tvCount || 0)) % 100 < W.rumour.chance) {
        const fresh = C.warWordItems(st, W.rumour.days).filter(n => !h[key(n)]);
        if (fresh.length) {
          const n = fresh[hash(C.tavernLuck(st) + at + '|warpick|' + day(st)) % fresh.length], k = key(n); h[k] = day(st);
          const people = (C.TV_PEOPLE[C.areaOf ? C.areaOf(at) : ''] || []).concat(C.TV_PEOPLE.any), who = people[hash(C.tavernLuck(st) + at + '|warwho|' + day(st)) % people.length];
          return { who, faction: null, kind: 'hearsay', sub: 'war', text: OPEN[hash(k) % OPEN.length](n.text), saved: false, rumour: false, narr: 'The room mutters over it for a while.' };
        } }
      return ta0.apply(this, arguments); }; }
    C.validateWarWord = function () { const p = []; if (!Array.isArray(W.kinds) || !W.kinds.length) p.push('war word: no kinds'); return p; };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
