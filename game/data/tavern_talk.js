/* Taverns v2, Phase C, part 1: faction talk (design/taverns_v2.md). Needs campaign.js (C.LORE, C.learn, C.rumourState, C.dossier)
   and taverns.js (the keeper settles unverified talk about the local owner, as with whispers).
   - On most visits (C.TALK.chance, by place and day) somebody in the room talks about one of the human factions (the Crown, the
     Syndicate, the Synod, the Broken Banner, the Hearthwatch; the realm after the union). Fallen factions are not talked about.
   - Four kinds of talk:
       where  (worked out from the live world: the faction's seat or nearest place, by compass direction and rough distance from
               here, the area they hold most of, and where their ground meets another faction's)
       leader (C.LORE kind 'figure': what the leader is like, and stories about them)
       ideal  (C.LORE kind 'ideal': what the faction believes)
       story  (C.LORE kind 'story': deeds the faction is praised or blamed for)
   - Lines about where a faction is are always true. Stories (and leader stories) carry `truth` and a `follow` visit: visiting the place
     settles them (campaign.js C.lore), and so does the keeper once you are a regular (taverns.js). False ones have a `falseText`.
   - Everything heard goes into the faction's dossier. Where-lines are kept as heard, with the place and day (the last three per faction); a where-line is only said when it is not
     already among them (a new tavern, or the borders have moved).
   State: st.world.tvTalk { where: { faction: [{ day, at, text }] } }, made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.LORE || !C.learn || !C.rumourState || !C.dossier || !C.tavernVisit || !C.KEEPERS || !C.TV_PEOPLE || !C.ownerOf || C.TALK) return false;
    const D = window.GAME_DATA;
    const hsh = s => { let x = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return x >>> 0; };
    const pick = (a, s) => a[hsh(s) % a.length];
    const nm = id => (C.NODES[id] || {}).name || id;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    // names as drinkers say them: "the Crown", "Crown country"
    const SHORT = { crown: 'Crown', syndicate: 'Syndicate', synod: 'Synod', broken_banner: 'Banner', hearthwatch: 'Hearthwatch' };
    const bare = f => SHORT[f] || C.tvName(f).replace(/^the /i, ''), the = f => 'the ' + bare(f), land = f => bare(f) + ' country';

    C.TALK = { chance: 65, factions: ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'], weights: { where: 30, leader: 25, ideal: 20, story: 25 }, keep: 3,
      dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] };

    // ---- what the room says: ideals, leaders and stories (all depth 0; stories true or false, settled by a visit) ----
    const T = (id, f, kind, text, o) => { C.LORE[id] = Object.assign({ id, faction: f, kind, depth: 0, text, talk: true }, o || {}); };
    const Y = (visit) => ({ truth: true, follow: { visit } }), N = (visit, falseText) => ({ truth: false, follow: { visit }, falseText });
    // --- the Crown: Lord Marshal Voss ---
    T('tk_c_i1', 'crown', 'ideal', 'Ask a Crown man what the realm needs and he says a king. Ask him which king and he says the law will tell us, in good time.');
    T('tk_c_i2', 'crown', 'ideal', 'The Crown believes a road is a promise. Keep it open and safe, and the rest of the realm will follow it home.');
    T('tk_c_l1', 'crown', 'figure', 'Lord Marshal Voss is up before his sergeants and walks the gate himself. The Swords say he has never asked a man to stand a watch he would not.');
    T('tk_c_l2', 'crown', 'figure', 'Voss does not drink at feasts. He lets the cup be filled, holds it through the toasts, and leaves it full on the table when he goes.');
    T('tk_c_l3', 'crown', 'figure', 'They say Voss sends coin every winter to the widows of the men he lost at Marrow Ford, and signs the letters with no name.', Y('sheepfold'));
    T('tk_c_l4', 'crown', 'figure', 'Voss keeps the old king\'s crown in a strongbox at Dunmere Keep, and tries it on when nobody is watching.', N('dunmere_keep', 'Dunmere\'s strongroom holds tax rolls and a mouse. The castellan laughs until he has to sit down.'));
    T('tk_c_s1', 'crown', 'story', 'When the Duskwater flooded two springs back, Crown Swords carried grain sacks on their own backs for a week and asked nothing for it.', Y('duskwater_mill'));
    T('tk_c_s2', 'crown', 'story', 'The Crown broke a whole band of raiders at Beacon Hill last autumn, with no help from anybody.', N('beacon_hill', 'The beacon-keeper remembers it differently: Banner riders did most of the fighting, and the Swords came up afterwards to take the prisoners.'));
    T('tk_c_s3', 'crown', 'story', 'A Crown tithe-man at Harrow Farms took the seed grain along with the harvest, and the lord who sent him called it a clerical error.', Y('harrow_farms'));
    T('tk_c_s4', 'crown', 'story', 'The Crown hanged a boy at Kingsway Cross for poaching one hare.', N('kingsway_cross', 'The boy was fined, flogged and sent home. Hard enough, but nobody hanged for a hare.'));
    // --- the Syndicate: Factor Odile Crane ---
    T('tk_y_i1', 'syndicate', 'ideal', 'The Syndicate says a fair price is the only fair thing left in the realm. Nobody can prove them wrong, which is how they like it.');
    T('tk_y_i2', 'syndicate', 'ideal', 'To a Syndicate factor a war is a bad debt and a famine is a bad debt. They would rather lend you bread than bury you.');
    T('tk_y_l1', 'syndicate', 'figure', 'Factor Odile Crane reads every contract twice: once for what it says, and once for what it forgot to say.');
    T('tk_y_l2', 'syndicate', 'figure', 'Nobody has seen Crane lose her temper. Her clerks say she lowers her voice instead, and that is worse.');
    T('tk_y_l3', 'syndicate', 'figure', 'Crane once tore up a fishing village\'s whole debt after a storm sank its boats, and paid the Partners the difference from her own purse.', Y('greywater_landing'));
    T('tk_y_l4', 'syndicate', 'figure', 'Crane started out as a cutpurse on the Low Docks, and she still keeps her old knife in her boot.', N('low_docks', 'Nobody on the Low Docks ever heard of her. She came up through the counting-house at Gildhaven, from a family of clerks.'));
    T('tk_y_s1', 'syndicate', 'story', 'The Syndicate paid for the Stonebridge span when the old bridge fell, and charged no toll on it for the first year.', Y('stonebridge'));
    T('tk_y_s2', 'syndicate', 'story', 'In the hungry winter the Syndicate opened its grain houses free to everyone.', N('grain_exchange', 'The grain went out, right enough, at a third of the price, and written down against every name. Cheap, yes. Free, no.'));
    T('tk_y_s3', 'syndicate', 'story', 'Half the cells in Debtors\' Tower hold folk whose debts were bought up from somebody else, so the Syndicate could call them all in at once.', Y('debtors_tower'));
    T('tk_y_s4', 'syndicate', 'story', 'The Syndicate sank a Crown grain barge at Canalgate to push up the price of flour.', N('canalgate', 'The lock-keepers at Canalgate saw it go down: a rotten hull and an overloaded hold. Nobody needed to sink it.'));
    // --- the Synod: Archon Ilvane ---
    T('tk_sy_i1', 'synod', 'ideal', 'The Synod holds that every spell leaves a mark on the world, and somebody has to write down where it fell.');
    T('tk_sy_i2', 'synod', 'ideal', 'The Synod\'s faithful say a ward is a kindness you never see. Nothing happens, and that is the whole point.');
    T('tk_sy_l1', 'synod', 'figure', 'Archon Ilvane walks the wardstones of Vol\'Dun at dusk and touches each one, as if she were counting them.');
    T('tk_sy_l2', 'synod', 'figure', 'Ilvane answers letters in her own hand. They are short and polite, and they never say yes or no until the third one.');
    T('tk_sy_l3', 'synod', 'figure', 'When a wild spell went off at Pilgrim\'s Stair, Ilvane rode out herself and sat with the burned until the healers came.', Y('pilgrims_stair'));
    T('tk_sy_l4', 'synod', 'figure', 'Ilvane has not slept in eleven years. A ward keeps her awake, and she reads through every night.', N('scriptorium_row', 'The scribes on Scriptorium Row laugh at that. She sleeps like anyone else, they say, and she snores.'));
    T('tk_sy_s1', 'synod', 'story', 'The Synod hospice at Sunwheel Chapel took in the fever-sick when every other door was shut.', Y('sunwheel_chapel'));
    T('tk_sy_s2', 'synod', 'story', 'A Synod warden turned back a wild fire-spell on the Harvest Road with nothing but chalk and a prayer.', N('harvest_road', 'The farmers on the Harvest Road say the fire burned out on the wet stubble. The warden came the next morning and wrote it down.'));
    T('tk_sy_s3', 'synod', 'story', 'The Synod burned a village\'s books at Pale Vigil, the almanacs and the recipe-books too, in case one of them was a grimoire.', Y('pale_vigil'));
    T('tk_sy_s4', 'synod', 'story', 'The Synod keeps a list of every child born with the gift, and takes them away at seven.', N('orchard_row', 'The clerks at Orchard Row do keep a list of gifted children, and they visit. They do not take them, at seven or any other age.'));
    // --- the Broken Banner: Captain Old Standard ---
    T('tk_b_i1', 'broken_banner', 'ideal', 'The Banner says a soldier\'s oath is to the people behind the wall, and a lord who forgets that is no lord of theirs.');
    T('tk_b_i2', 'broken_banner', 'ideal', 'Banner riders hold that nobody is left behind: not the wounded, not the dead, not a village in the snow.');
    T('tk_b_l1', 'broken_banner', 'figure', 'Captain Old Standard still wears the blue of the old king\'s army, patched so often there is more patch than coat.');
    T('tk_b_l2', 'broken_banner', 'figure', 'Old Standard knows every rider by name, and every rider\'s horse, and which of the two he trusts more.');
    T('tk_b_l3', 'broken_banner', 'figure', 'When raiders hit Lowmeadows, Old Standard rode in at the front, past sixty, with the torn banner on his lance.', Y('lowmeadows'));
    T('tk_b_l4', 'broken_banner', 'figure', 'Old Standard was a royal prince once, and gave up the crown to stay with his men.', N('outlaws_rest', 'His riders at Outlaw\'s Rest nearly choke laughing. He was a farrier\'s son, they say, and he still shoes his own horse.'));
    T('tk_b_s1', 'broken_banner', 'story', 'The Banner dug Gullsong out after the storm-tide, and rode off before anybody could thank them.', Y('gullsong'));
    T('tk_b_s2', 'broken_banner', 'story', 'The Banner never takes a coin from a village. Everything they have was given freely.', N('heron_hide', 'At Heron Hide they put it plainly: the Banner asks, and asks politely, and nobody has ever said no twice.'));
    T('tk_b_s3', 'broken_banner', 'story', 'A Banner band took a Crown tax cart on the Widow\'s Barrow road and kept the silver, every coin of it.', Y('widows_barrow'));
    T('tk_b_s4', 'broken_banner', 'story', 'The Banner burned a farm at Hobb\'s Reach with the family still inside.', N('hobbs_reach', 'The farm at Hobb\'s Reach did burn, from a lamp in the hayloft. The family got out, and Banner riders helped them rebuild.'));
    // --- the Hearthwatch: Mother Agathe ---
    T('tk_h_i1', 'hearthwatch', 'ideal', 'The Hearthwatch believe nobody should freeze outside a door that could be opened. That is the whole of it, they say.');
    T('tk_h_i2', 'hearthwatch', 'ideal', 'Ask a Hearth-Friend whose side they are on, and they will ask whether you have eaten.');
    T('tk_h_l1', 'hearthwatch', 'figure', 'Mother Agathe is older than anyone at the priory can count, and her needle has never slowed.');
    T('tk_h_l2', 'hearthwatch', 'figure', 'Agathe never asks a guest\'s name. She gives them one for the night, and it is always a kind one.');
    T('tk_h_l3', 'hearthwatch', 'figure', 'Agathe once met an Inquisition patrol at the priory door alone, and talked them out of coming in before the soup went cold.', Y('hearthstone_priory'));
    T('tk_h_l4', 'hearthwatch', 'figure', 'Mother Agathe can heal any wound with a touch of her hand.', N('millstream', 'At Millstream they say she heals with clean water, boiled linen and a stern word. It works more often than a touch would.'));
    T('tk_h_s1', 'hearthwatch', 'story', 'The Drowned Chapel kept its lamps lit all through the flood, and every boat that steered by them came home.', Y('drowned_chapel'));
    T('tk_h_s2', 'hearthwatch', 'story', 'Nobody has ever been taken from under a Hearthwatch roof. Not once, not by anyone.', N('brimstone_chapel', 'At Brimstone Chapel they remember the night the Inquisition took a hedge-mage out of the loft. Agathe has not forgiven it.'));
    T('tk_h_s3', 'hearthwatch', 'story', 'The Hearthwatch hid a deserter who had robbed a Crown toll barn, and sent the sergeant who came for him away with soup.', Y('millstream'));
    T('tk_h_s4', 'hearthwatch', 'story', 'The Hearthwatch take in orphans and sell the strong ones to the Syndicate as runners.', N('hearthstone_priory', 'The priory\'s foundlings drive its carts and keep its gardens. None has ever been sold, and Brother Teodor would break the arm of anyone who tried.'));

    // stories and leader stories are rumours: unverified until a visit or the keeper settles them
    { const rs0 = C.rumourState; C.rumourState = function (st, id) { const e = C.LORE[id]; if (!e || !e.talk) return rs0.apply(this, arguments); if (e.truth === undefined) return null;
        const d = st.world.dossier || {}, r = (d.resolved || {})[id]; return r === 'false' ? 'false' : r === 'true' ? 'confirmed' : 'unverified'; }; }

    // ---- where a faction is, from where you stand ----
    function hops(from) { const d = { [from]: 0 }, q = [from]; while (q.length) { const x = q.shift(); Object.keys((C.NODES[x] || {}).links || {}).forEach(y => { if (d[y] === undefined && C.NODES[y]) { d[y] = d[x] + 1; q.push(y); } }); } return d; }
    const known = (st, k) => !C.NODES[k].hidden || !!st.world.flags['reveal_' + k];
    C.talkDir = function (from, to) { const a = C.NODES[from].pos, b = C.NODES[to].pos; if (!a || !b) return null; const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < 0.02) return null;
      const ang = Math.atan2(dx, -dy), i = Math.round(ang / (Math.PI / 4)); return C.TALK.dirs[(i + 8) % 8]; };
    const far = n => n <= 1 ? 'just down the road' : n <= 3 ? 'not far' : n <= 6 ? 'a good walk' : 'a long way';
    const held = (st, f) => Object.keys(C.NODES).filter(k => C.ownerOf(st, k) === f && known(st, k));
    const seatOf = (st, f) => held(st, f).find(k => C.NODES[k].capital === f) || null;
    C.talkFactions = function (st) {
      const fallen = f => C.fallen ? C.fallen(st, f) : false, out = C.TALK.factions.filter(f => D.factions[f] && !fallen(f));
      if (C.union && C.union(st) && D.factions.realm) out.push('realm'); return out;
    };
    C.talkWhere = function (st, at, f) {
      const mine = held(st, f); if (!mine.length) return null;
      const d = hops(at), seat = seatOf(st, f), Fn = the(f), F = cap(Fn), s = f + '|' + at;
      const near = mine.filter(k => d[k] !== undefined && k !== at).sort((a, b) => d[a] - d[b] || (a < b ? -1 : 1))[0];
      const there = k => { const dir = C.talkDir(at, k); return far(d[k]) + (dir ? ', ' + dir + ' of here' : ''); };
      const out = [];
      if (seat === at) out.push(pick(['This is ' + Fn + '\'s own seat, friend. Mind what you say about them in here.', 'You are drinking in the heart of ' + land(f) + '. Half this room takes their pay.'], s));
      else if (C.ownerOf(st, at) === f) out.push('You are in ' + land(f) + ' already.' + (seat && d[seat] !== undefined ? ' Their seat is ' + nm(seat) + ', ' + there(seat) + '.' : ''));
      else if (seat && d[seat] !== undefined) out.push(pick([F + ' sit at ' + nm(seat) + '. That is ' + there(seat) + '.', 'If you want ' + Fn + ', go to ' + nm(seat) + ', ' + there(seat) + '.'], s));
      else if (!seat) out.push(F + ' have no seat to speak of these days.');
      if (near && near !== seat && C.ownerOf(st, at) !== f) out.push('The nearest of theirs is ' + nm(near) + ', ' + there(near) + '.');
      // a border: one of theirs next to a place another faction holds, the nearest to here
      const edges = []; mine.forEach(k => Object.keys(C.NODES[k].links || {}).forEach(y => { const g = C.NODES[y] && known(st, y) && C.factionOwner ? C.factionOwner(st, y) : null; if (g && g !== f && D.factions[g]) edges.push([k, y, g]); }));
      edges.sort((a, b) => ((d[a[0]] === undefined ? 99 : d[a[0]]) - (d[b[0]] === undefined ? 99 : d[b[0]])) || (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
      // where most of their places are
      const ar = {}; mine.forEach(k => { const a = C.areaOf ? C.areaOf(k) : null; if (a && C.AREAS && C.AREAS[a]) ar[a] = (ar[a] || 0) + 1; }); const top = Object.keys(ar).sort((a, b) => ar[b] - ar[a] || (a < b ? -1 : 1));
      const extra = [];
      if (edges.length) { const [a, b, g] = edges[0]; extra.push('Their ground stops at ' + nm(a) + '. Past that, at ' + nm(b) + ', it is ' + land(g) + '.'); }
      if (top.length) extra.push(F + ' hold most of their places in ' + C.AREAS[top[0]].name + (top[1] ? ', and some in ' + C.AREAS[top[1]].name : '') + '.');
      if (extra.length) out.push(pick(extra, s + '|x'));
      return out.join(' ');
    };

    // ---- a visit's talk ----
    const ww = st => st.world.tvTalk || (st.world.tvTalk = { where: {} });
    const LKIND = { leader: 'figure', ideal: 'ideal', story: 'story' };
    C.talkAt = function (st, at) {
      if ((hsh(at + '|talk|' + st.world.day + '|' + (st.world.tvCount || 0)) % 100) >= C.TALK.chance) return null;
      const got = (st.world.dossier || {}).got || {}, own = C.ownerOf(st, at), opts = [];
      C.talkFactions(st).forEach(f => { const fw = (f === own ? 3 : 1) + (S.isMet && S.isMet(st, f) ? 1 : 0);
        Object.entries(C.TALK.weights).forEach(([k, w]) => {
          if (k === 'where') { const t = C.talkWhere(st, at, f), l = ((st.world.tvTalk || {}).where || {})[f] || []; if (t && !l.some(e => e.text === t)) opts.push({ f, k, w: w * fw, t }); return; }
          const fresh = Object.values(C.LORE).filter(e => e.talk && e.faction === f && e.kind === LKIND[k] && !got[e.id]); if (fresh.length) opts.push({ f, k, w: w * fw, fresh }); }); });
      if (!opts.length) return null;
      const tot = opts.reduce((s, o) => s + o.w, 0); let x = hsh(at + '|tkpick|' + st.world.day) % tot, o = opts[0]; for (const p of opts) { x -= p.w; if (x < 0) { o = p; break; } }
      const who = pick((C.TV_PEOPLE[C.areaOf ? C.areaOf(at) : ''] || []).concat(C.TV_PEOPLE.any), at + '|tkwho|' + st.world.day);
      const out = { who, faction: o.f, kind: o.k };
      if (o.k === 'where') { out.text = o.t; const list = ww(st).where[o.f] = ww(st).where[o.f] || [];
        list.push({ day: st.world.day, at, text: out.text }); while (list.length > C.TALK.keep) list.shift(); out.saved = true; }
      else { const e = o.fresh.sort((a, b) => (a.id < b.id ? -1 : 1))[hsh(at + '|tkl|' + st.world.day) % o.fresh.length]; out.text = e.text; out.id = e.id;
        out.saved = C.learn(st, e.id, 'Heard at ' + nm(at)).ok; out.rumour = e.truth !== undefined; }
      out.narr = out.rumour ? pick(['Whether it is true is another matter. Somebody there would know.', 'Half the room nods. The other half looks at its cups.', 'It sounds like a story that has been told more than once.'], at + '|tkn|' + st.world.day)
        : pick(['Nobody argues.', 'A few heads nod.', 'The talk moves on.'], at + '|tkn|' + st.world.day);
      return out;
    };

    // ---- wrappers ----
    { const tv0 = C.tavernVisit; C.tavernVisit = function (st, id) { const r = tv0.apply(this, arguments); if (!r || !r.ok) return r; const t = C.talkAt(st, id); if (t) r.talk = t; return r; }; }
    { const d0 = C.dossier; C.dossier = function (st, f) { const base = d0.apply(this, arguments), w = ((st.world.tvTalk || {}).where || {})[f] || [];
        return base.concat(w.map((e, i) => ({ id: 'where_' + i, kind: 'where', depth: 0, text: e.text, src: 'Heard at ' + nm(e.at), day: e.day, stage: 0, state: null, falseText: null }))); }; }
    if (C.dossierCount) { const dc0 = C.dossierCount; C.dossierCount = function (st, f) { return dc0.apply(this, arguments) + (((st.world.tvTalk || {}).where || {})[f] || []).length; }; }
    { const rp0 = S.repair; S.repair = function () {
        const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world || st.world.tvTalk === undefined) return r; const w = st.world;
        if (!w.tvTalk || typeof w.tvTalk !== 'object') w.tvTalk = {}; if (!w.tvTalk.where || typeof w.tvTalk.where !== 'object') w.tvTalk.where = {};
        Object.keys(w.tvTalk.where).forEach(f => { const l = w.tvTalk.where[f]; if (!D.factions[f] || !Array.isArray(l)) { delete w.tvTalk.where[f]; return; }
          w.tvTalk.where[f] = l.filter(e => e && typeof e.text === 'string' && C.NODES[e.at]).slice(-C.TALK.keep); });
        return r; }; }

    C.validateTalk = function () {
      const p = [], by = {};
      Object.values(C.LORE).filter(e => e.talk).forEach(e => {
        if (!C.TALK.factions.includes(e.faction)) p.push('talk ' + e.id + ': not a human faction'); if (!['ideal', 'figure', 'story'].includes(e.kind)) p.push('talk ' + e.id + ': bad kind');
        if (e.truth !== undefined && (!e.follow || !C.NODES[e.follow.visit] || C.NODES[e.follow.visit].hidden)) p.push('talk ' + e.id + ': needs a visit that settles it');
        if (e.truth === false && !e.falseText) p.push('talk ' + e.id + ': a false story needs what is really so');
        if (e.kind === 'story' && e.truth === undefined) p.push('talk ' + e.id + ': a story must be true or false');
        if (C.RETIRED && e.follow && C.RETIRED.includes && C.RETIRED.includes(e.follow.visit)) p.push('talk ' + e.id + ': retired place');
        (by[e.faction] = by[e.faction] || {})[e.kind] = ((by[e.faction] || {})[e.kind] || 0) + 1; });
      C.TALK.factions.forEach(f => { const b = by[f] || {}; if (!D.factions[f]) p.push('talk: unknown faction ' + f);
        ['ideal', 'figure', 'story'].forEach(k => { if (!b[k]) p.push('talk ' + f + ': no ' + k); });
        const st = Object.values(C.LORE).filter(e => e.talk && e.faction === f && e.kind === 'story'); if (!st.some(e => e.truth) || !st.some(e => e.truth === false)) p.push('talk ' + f + ': stories need both true and false'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
