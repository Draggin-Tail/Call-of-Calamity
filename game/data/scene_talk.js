/* The leader's words in story scenes (design/scene_polish.md, phase 3). Every line the player's leader says is the player's choice:
   2 or 3 options in different tones (kind, blunt, cold; "[Say nothing.]" counts), and whoever is answered reacts to the pick.
   Flavour only: a talk choice never changes standing, lean or flags, and never stands in for a beat's own story choice (its `ask`).
   No backstory: the leader talks about what is in front of them. "{name}" is the leader's name.

   C.SCENE_TALK[sceneId] is a list of { at, talk } where `talk` is made by T(...options) and `at` says where it goes:
     'line:N'    after the beat's line N        'ask'   just before the beat's story choice
     'say:ID:K'  after the K-th line spoken by ID (0-based; for scenes written as steps)      'start' / 'end'
   An option is { label, line?, silent?, then: [steps] } (see the talk choice in index.html's sceneRun).
   Loaded after data/scenes.js; C.sceneScript calls C.withTalk. */
(function () {
  'use strict';
  const C = window.GAME_CAMPAIGN || (window.__CAMPAIGN_PARTS && window.__CAMPAIGN_PARTS.C); if (!C) return;
  const T = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
  const say = (who, text) => ({ say: who, text }), nar = text => ({ narrate: text }), face = (who, to) => ({ face: who, to }), mark = (who, m) => ({ emote: who, mark: m || '…' });
  const hush = (label, then) => ({ label: label || '[Say nothing.]', silent: true, then });

  C.SCENE_TALK = {
    // ===== Inductions (data/faction_quests.js). The oath stays the beat's own choice. =====
    fq_induct_crown: [
      { at: 'line:0', talk: T(
        { label: 'There was a farmer at that rope. He\'s the one who should be thanked.', then: [face('harte', 'p0'), say('harte', 'He went home with his cart and his coin. That is the thanks. Eyes front.')] },
        { label: 'They\'d have done it again. Somebody had to stop them.', then: [face('harte', 'p0'), say('harte', 'Somebody did. That is the whole job, in one line.')] },
        hush(null, [face('harte', 'p0'), say('harte', 'Doesn\'t boast, either. Eleven of you could learn from that.')])) },
      { at: 'line:6', talk: T(
        { label: 'The Marshal must have a great deal on his mind.', then: [say('harte', 'He does. Most of it is not us.')] },
        { label: 'He left before the oath. Doesn\'t he care who swears?', then: [say('harte', 'He cares who is useful. Swear well, serve well, and he will notice. He notices everything, in the end.')] },
        { label: 'Let him watch. I\'m not here for him.', then: [mark('harte', '!'), say('harte', 'Careful. At Crown Keep, everyone is here for him, sooner or later.')] }) }
    ],
    fq_induct_syndicate: [
      { at: 'line:1', talk: T(
        { label: 'Then every paid debt is a small peace. I like that.', then: [nar('She writes something in the margin.'), say('marsh', 'Most runners like the commission. You may last.')] },
        { label: 'And when someone can\'t pay?', then: [say('marsh', 'Then we talk about terms. Talking is cheaper than war, and we are very good at it.')] },
        { label: 'Debts are leashes with numbers on them.', then: [nar('She writes it down.'), say('marsh', 'Noted. A leash is also how you walk a dog home.')] }) },
      { at: 'line:3', talk: T(
        { label: 'She looked busy. I hope I\'m worth one of her mornings.', then: [say('marsh', 'Be worth two. That is how people are promoted here.')] },
        { label: 'She signed that without reading it.', then: [say('marsh', 'She signs what I have already read. That is my job. Soon some of it will be yours.')] },
        hush(null, [say('marsh', 'Good. The gallery has excellent hearing.')])) }
    ],
    fq_induct_synod: [
      { at: 'line:0', talk: T(
        { label: 'It\'s warm. Like a hearth.', then: [say('vell', 'Some say that. They usually sleep well here.')] },
        { label: 'And if it gets hot, what happens to me?', then: [say('vell', 'Then we have a long talk, and you learn more than you wanted to. It almost never gets hot.')] },
        { label: 'I don\'t like being measured.', then: [say('vell', 'Nobody does. It measures anyway. Hand on the stone.')] }) },
      { at: 'line:6', talk: T(
        { label: 'Then I\'ll bring a cloak.', then: [say('vell', 'Bring two. One for whoever forgot.')] },
        { label: 'What did she really mean by it?', then: [say('vell', 'If I knew that, I would be an Archon. I am a Warden. I bring a cloak.')] },
        { label: 'People who talk in riddles usually have something to hide.', then: [mark('vell'), say('vell', 'Everyone in this building has something to hide. Most of it is chalk. Some of it is not.')] }) }
    ],
    fq_induct_broken_banner: [
      { at: 'line:1', talk: T(
        { label: 'I\'m sorry. That should never have happened to any of you.', then: [face('old_standard', 'p0'), say('old_standard', 'Sorry doesn\'t bury anyone. But I\'ll take it.')] },
        { label: 'Who sent the Crown home and left you there?', then: [face('old_standard', 'p0'), say('old_standard', 'Men who were never in that field. That\'s all the answer there\'s ever been.')] },
        { label: 'A story doesn\'t keep anyone warm.', then: [nar('A few riders turn to look at you.'), face('old_standard', 'p0'), say('old_standard', 'This one does. You\'ll see, the first cold night.')] }) },
      { at: 'line:3', talk: T(
        { label: 'She counted me. I hope I added up.', then: [say('rook', 'You did. One more mouth, one more sword. We\'ll see which matters more.')] },
        { label: 'Why count me? I haven\'t said yes yet.', then: [say('rook', 'You came to the fire. Nobody comes to the fire to say no.')] },
        hush(null, [say('rook', 'Quiet one. Good. The loud ones eat more.')])) }
    ],
    fq_induct_hearthwatch: [
      { at: 'line:1', talk: T(
        { label: 'That\'s a good rule. The world could use more doors like this one.', then: [say('teodor', 'It could. It mostly has walls.')] },
        { label: 'No questions? Even for someone with blood on their hands?', then: [say('teodor', 'Even then. They are the ones who need the fire most.')] },
        { label: 'Open doors get robbed.', then: [say('teodor', 'They do. We count the candles afterwards, not the thieves.')] }) },
      { at: 'line:3', talk: T(
        { label: 'Fair question. I\'d want to know too.', then: [say('agathe', 'Then you\'ve more sense than most who come through here.')] },
        { label: 'Is that one of your rules, or one of hers?', then: [face('teodor', 'p0'), say('teodor', 'Hers. She was keeping the door when I was still a boy who knocked on it.')] },
        { label: 'What I do inside is my own business.', then: [say('agathe', 'Not under my roof it isn\'t.')] }) }
    ]
  };

  // ---- merging: the talk goes into a scene's steps before the beat is turned into speech ----
  const leaderName = st => { const u = (st.party && st.party.length ? st.roster.find(x => x.id === st.party[0]) : st.roster[0]) || {}; return u.name || 'No name'; };
  const fill = (v, name) => typeof v === 'string' ? v.split('{name}').join(name) : Array.isArray(v) ? v.map(x => fill(x, name)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, name)])) : v;
  function anchor(steps, at) { // index to insert at, or -1
    if (at === 'start') { const i = steps.findIndex(s => s.setup); return i + 1; }
    if (at === 'end') return steps.length;
    if (at === 'ask') return steps.findIndex(s => s.ask !== undefined);
    let m = /^line:(\d+)$/.exec(at); if (m) { const i = steps.findIndex(s => s.line === +m[1]); return i < 0 ? -1 : i + 1; }
    m = /^say:(\w+):(\d+)$/.exec(at); if (m) { let k = -1; for (let i = 0; i < steps.length; i++) if (steps[i].say === m[1] && ++k === +m[2]) return i + 1; return -1; }
    return -1;
  }
  C.withTalk = function (st, id, steps) {
    const list = C.SCENE_TALK[id]; if (!list || !Array.isArray(steps)) return steps;
    const name = leaderName(st), out = steps.slice();
    // anchors are found in the original steps, then inserted from the last to the first so earlier indexes stay right
    list.map(e => ({ i: anchor(steps, e.at), e })).filter(x => x.i >= 0).sort((a, b) => b.i - a.i).forEach(({ i, e }) => out.splice(i, 0, fill(e.talk, name)));
    return out;
  };
  // every talk's scene exists, every anchor is found, every option has words and a reply
  C.validateSceneTalk = function () {
    const out = [];
    Object.entries(C.SCENE_TALK).forEach(([id, list]) => {
      const sc = C.SCENES && C.SCENES[id]; if (!sc) { out.push(id + ': no such scene'); return; }
      const steps = typeof sc.steps === 'function' ? null : sc.steps;
      list.forEach((e, n) => {
        if (steps && anchor(steps, e.at) < 0) out.push(id + ' #' + n + ': anchor ' + e.at + ' not found');
        const o = e.talk && e.talk.choose; if (!o || o.length < 2 || o.length > 3) out.push(id + ' #' + n + ': needs 2 or 3 options');
        (o || []).forEach(x => { if (!x.label) out.push(id + ' #' + n + ': an option with no words'); if (!x.then || !x.then.length) out.push(id + ' #' + n + ': "' + x.label + '" gets no reply'); });
      });
    });
    return out;
  };
})();
