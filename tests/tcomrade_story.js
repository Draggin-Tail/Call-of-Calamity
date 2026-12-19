// Comrade stories, phase 2 (design/comrade_classes.md): Hester Marsh's "The Small Book" and Brannoc Thorne's "Where Did They Go". Each step's
// journal job and timing, the scenes and fights (won and lost), the choices and their effects, the story skills, a comrade away or parted,
// Marsh at the war table, and the story fight rules (must deploy, keep standing). Run: cd tests && node tcomrade_story.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const mk=lv=>{const st=C.newGame({race:'human',name:'T'});st.inventory.gold=2000;st.roster[0].xp=LO.xpForLevel(lv);st.roster[0].level=lv;st.world.day=5;return st};
const rankTo=(st,f,n)=>{S.joinRank(st,f,{force:true,leave:true});while(S.getRank(st,f).rank<n&&S.promote(st,f,{force:true}).ok);};
const at=(st,p,id)=>{st.world.location=p;C.checkMoves(st,p);if(st.world.moves)st.world.moves.pending=null;return C.startMove(st,id)};
const win=(st,id)=>{const e=C.ENCOUNTERS.wander;ok(id+': the fight is set up, '+e.name,!!(st.world.wander&&e&&e.comradeFight));C.applyEncounterResult(st,'wander',null,{won:true,survivors:[],fallen:[],kills:[]});C.endWander&&C.endWander(st);st.world.wander=null;return st.world.moves.pending};
const lose=st=>{C.applyEncounterResult(st,'wander',null,{won:false,survivors:[],fallen:[],kills:[]});C.endWander&&C.endWander(st);st.world.wander=null};
const later=(st,d)=>{st.world.day+=d;C.comradeStoryTick(st)};
const jobs=st=>C.jobList(st).filter(j=>/^cs_/.test(j.id)).map(j=>j.id+':'+j.state).join();
const known=(st,id,cls)=>S.knownSkills(st.roster.find(u=>u.comrade===id),cls);

ok('the story data checks are clean',C.validateComradeStories().length===0,C.validateComradeStories());
ok('the campaign data checks stay clean',C.validate().length===0,C.validate().slice(0,3));
ok('the cast checks stay clean',C.validateCast().length===0,C.validateCast().slice(0,3));
ok('the story jobs never show on a board',C.jobOffers(mk(5),'debtors_tower').every(j=>!/^cs_/.test(j.id))&&C.jobOffers(mk(5),'ledgerhall').every(j=>!/^cs_/.test(j.id)));

// ---- Marsh ----
{ const st=mk(8);rankTo(st,'syndicate',4);at(st,'river_cities','comrade_marsh');const r=C.chooseMove(st,'take');
  ok('Marsh joins, and her story starts with her',st.roster.some(u=>u.comrade==='marsh')&&C.jobActive(st,'cs_marsh_1')&&/Small Book/.test(r.text),jobs(st));
  ok('the journal shows the step and where to go',C.jobList(st).some(j=>j.id==='cs_marsh_1'&&j.at==='debtors_tower'&&!j.ready));
  let b=at(st,'debtors_tower','cs_marsh_1');ok('marsh 1: the scene plays at Debtors\' Tower',b&&b.id==='cs_marsh_1'&&b.options.map(o=>o.id).join()==='fight,later');
  C.chooseMove(st,'fight');const enc=C.ENCOUNTERS.wander;
  ok('marsh 1: she must deploy, and must stay standing',enc.objective.must==='marsh'&&enc.objective.keep==='marsh'&&/Keep Marsh standing/.test(C.objectiveText(enc.objective)));
  lose(st);ok('marsh 1: a loss lets you try again',!!at(st,'debtors_tower','cs_marsh_1'));
  C.chooseMove(st,'fight');const p=win(st,'marsh 1');ok('marsh 1: a win opens the follow-up at once',p==='cs_marsh_1b');
  const r1=C.chooseMove(st,'go');ok('marsh 1: the step ends with her line, no story skill yet',r1.ok&&/small book/.test(r1.text)&&C.jobDone(st,'cs_marsh_1')&&known(st,'marsh','reckoner').length===2,r1.text);
  later(st,3);ok('marsh 2 waits a week',!C.jobActive(st,'cs_marsh_2'));
  st.world.location='canalgate';later(st,4);ok('marsh 2 starts a week on',C.jobActive(st,'cs_marsh_2'));
  b=at(st,'ledgerhall','cs_marsh_2');const price=C.COMRADE_STORY.price(st),buy=b.options.find(o=>o.id==='buy');
  ok('marsh 2: forge, or buy them out at a price shown in the label',b.options.map(o=>o.id).join()==='forge,buy,later'&&buy.label.includes(price+' gold')&&!/\{price\}/.test(buy.label),b.options.map(o=>o.label));
  const g0=st.inventory.gold,r2=C.chooseMove(st,'buy');
  ok('marsh 2: buying them out costs that price and opens Forgive the Debt',r2.ok&&st.inventory.gold===g0-price&&known(st,'marsh','reckoner').includes('rk_forgive')&&/Forgive the Debt/.test(r2.text),[r2.text,known(st,'marsh','reckoner')]);
  later(st,7);b=at(st,'ledgerhall','cs_marsh_3');ok('marsh 3: Brask calls in her debt',b&&b.who==='brask'&&!/forged/.test(JSON.stringify(b.lines)));
  C.chooseMove(st,'fight');ok('marsh 3: hold the counting-room',C.ENCOUNTERS.wander.objective.type==='survive'&&C.ENCOUNTERS.wander.objective.must==='marsh');
  win(st,'marsh 3');b=C.moveBeat(st);ok('marsh 3: then the choice (no Second Book held)',b&&b.id==='cs_marsh_3b'&&b.options.map(o=>o.id).join()==='ruin,burn');
  const r3=C.chooseMove(st,'ruin');ok('marsh 3: ruin Brask opens Foreclose',r3.ok&&!!st.world.flags.marsh_ruined_brask&&known(st,'marsh','reckoner').includes('rk_foreclose')&&C.jobDone(st,'cs_marsh_3'),known(st,'marsh','reckoner'));
  st.world.location='river_cities';const rm=(C.lifeHall(st,'river_cities')||[]).find(x=>x.id==='table');
  ok('Marsh takes Brask\'s chair (empty while she rides with you)',rm&&rm.who==='Agent Hester Marsh'&&rm.away&&/rides with you/.test(C.lifeTalk(st,'river_cities','table').text));
  C.comradePart(st,st.roster.find(u=>u.comrade==='marsh').id);st.world.day++;const t=C.lifeTalk(st,'river_cities','table');
  ok('...and in it, with his hard edge, when she is not',t&&t.name==='Agent Hester Marsh'&&t.mood!=='away'&&/Marsh says/.test(t.text)&&C.lifeTopics(st,'river_cities','table').length===0,t);
  ok('the story is done: no more steps',(later(st,30),!Object.keys(C.JOBS).filter(k=>/^cs_marsh/.test(k)).some(k=>C.jobActive(st,k)))); }
{ const st=mk(8);rankTo(st,'syndicate',4);at(st,'river_cities','comrade_marsh');C.chooseMove(st,'take');at(st,'debtors_tower','cs_marsh_1');C.chooseMove(st,'fight');win(st,'marsh 1 (again)');C.chooseMove(st,'go');
  later(st,7);at(st,'ledgerhall','cs_marsh_2');const rk=S.getStanding(st,'syndicate');C.chooseMove(st,'forge');ok('forging frees them too, and opens the skill',!!st.world.flags.marsh_forged&&known(st,'marsh','reckoner').includes('rk_forgive'));
  st.world.flags.marsh_forged=3-((st.world.rng||0)%3);   // make Brask find it
  later(st,7);const b=at(st,'ledgerhall','cs_marsh_3');ok('a found forgery: Brask has laid it before the Partners',/forged cancellations/.test(JSON.stringify(b.lines)));
  const s0=S.getStanding(st,'syndicate');C.chooseMove(st,'fight');ok('...and it costs Syndicate standing',S.getStanding(st,'syndicate')<s0);
  win(st,'marsh 3');st.world.dossier=st.world.dossier||{got:{},secrets:{},resolved:{},proof:{},inf:{},news:[]};st.world.dossier.proof.hidden_hand={held:true,since:1,defended:0};
  const b2=C.moveBeat(st);ok('holding the Second Book offers a third way',b2.options.map(o=>o.id).join()==='ruin,burn,book');
  C.chooseMove(st,'burn');ok('burning the book ends it; Brask keeps his chair',!!st.world.flags.marsh_burned_book&&(C.lifeHall(st,'river_cities')||[]).every(r=>r.id!=='table'||r.who!=='Agent Hester Marsh')&&known(st,'marsh','reckoner').includes('rk_foreclose')); }
{ const st=mk(8);rankTo(st,'syndicate',4);at(st,'river_cities','comrade_marsh');C.chooseMove(st,'take');const u=st.roster.find(x=>x.comrade==='marsh');
  st.dispatch=st.dispatch||{out:[]};st.dispatch.out.push({unit:u.id,kind:Object.keys(S.RULES.dispatch.kinds)[0],end:99});
  ok('away on an errand: her scene waits',!at(st,'debtors_tower','cs_marsh_1')); st.dispatch.out=[];
  C.comradePart(st,u.id);ok('parted: her scene waits',!at(st,'debtors_tower','cs_marsh_1'));
  st.world.location='river_cities';C.comradeTakeBack(st,'marsh');ok('back with you: it plays',!!at(st,'debtors_tower','cs_marsh_1')); }
{ const st=mk(8);st.roster.push(S.makeComrade(st,'marsh',{level:8}));st.world.comrades={marsh:{state:'joined',faction:'syndicate',followed:true,unit:null,day:1}};C.comradeStoryTick(st);
  ok('a Marsh who followed you out of the Syndicate starts no story',!C.jobActive(st,'cs_marsh_1')); }

// ---- Thorne ----
{ const st=mk(9);rankTo(st,'synod',3);at(st,'voldun','comrade_thorne');C.chooseMove(st,'take');
  ok('Thorne joins, and his story starts',C.jobActive(st,'cs_thorne_1'));
  let b=at(st,'orchard_row','cs_thorne_1');ok('thorne 1: a hunt for Aldric (a fight, no talk)',b.options.map(o=>o.id).join()==='fight,later'&&/Hesketh/.test(JSON.stringify(b.lines)));
  C.chooseMove(st,'fight');ok('thorne 1: he must deploy; no keep rule',C.ENCOUNTERS.wander.objective.must==='thorne'&&!C.ENCOUNTERS.wander.objective.keep);
  win(st,'thorne 1');const r1=C.chooseMove(st,'go');
  ok('thorne 1: Aldric gives you the Sealed Ledger',r1.ok&&!!(st.world.dossier.proof.forbidden_hoard||{}).held&&st.world.dossier.inf.aldric.done&&C.jobDone(st,'cs_thorne_1'));
  later(st,7);b=at(st,'blackstone_archive','cs_thorne_2');C.chooseMove(st,'fight');win(st,'thorne 2');const r2=C.chooseMove(st,'go');
  ok('thorne 2: under the Archive; Null Ground; the Ledger stays with you',/Ledger in your hands/.test(r2.text)&&/Null Ground/.test(r2.text)&&known(st,'thorne','witch_hunter').includes('wh_null_ground')&&st.world.dossier.proof.forbidden_hoard.held,known(st,'thorne','witch_hunter'));
  later(st,7);b=at(st,'cinder_gate','cs_thorne_3');ok('thorne 3: Hesketh at the gate, by its name',b&&b.who==='hesketh'&&b.setup.indexOf(C.NODES.cinder_gate.name)===0);
  C.chooseMove(st,'fight');ok('thorne 3: defeat Hesketh',C.ENCOUNTERS.wander.objective.type==='leader');win(st,'thorne 3');
  const s0=S.getStanding(st,'synod'),r3=C.chooseMove(st,'leave');
  ok('thorne 3: leaving the Synod: Pyre, he stays yours whatever you serve, the Synod remembers',r3.ok&&!!st.world.flags.thorne_left&&known(st,'thorne','witch_hunter').includes('wh_pyre')&&C.comradeRecord(st,'thorne').followed&&S.getStanding(st,'synod')<s0);
  S.leaveRank(st,'synod');ok('...and he stays when you leave the Synod',st.roster.some(u=>u.comrade==='thorne')); }
{ const st=mk(9);st.world.flags.thorne_turned=2;rankTo(st,'synod',3);at(st,'voldun','comrade_thorne');C.chooseMove(st,'take');
  const b=at(st,'orchard_row','cs_thorne_1');ok('an outsider who showed him the Ledger: step 1 is a talk',b.options.map(o=>o.id).join()==='go,later'&&/Ledger already/.test(JSON.stringify(b.lines)));
  C.chooseMove(st,'go');later(st,7);at(st,'blackstone_archive','cs_thorne_2');C.chooseMove(st,'fight');win(st,'thorne 2 (talk path)');C.chooseMove(st,'go');later(st,7);at(st,'cinder_gate','cs_thorne_3');C.chooseMove(st,'fight');win(st,'thorne 3 (talk path)');
  const s0=S.getStanding(st,'synod');C.chooseMove(st,'reform');ok('reform from inside: he keeps his seal, Vell gains a captain',!!st.world.flags.thorne_reform&&S.getStanding(st,'synod')>s0&&!C.comradeRecord(st,'thorne').followed&&known(st,'thorne','witch_hunter').includes('wh_pyre')); }

console.log(fails?fails+' FAILED':'ALL PASS');
