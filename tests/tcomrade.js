// Comrades and their classes (design/comrade_classes.md): the registry, S.makeComrade, story-locked skills, the class kept to its comrade
// (repair, class change, pickers, enemy kits), the build carrying the comrade id, and the Outrider's data. Run: cd tests && node tcomrade.js
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const mk=()=>{const st=C.newGame({race:'human',name:'T'});st.inventory.gold=1000;return st};

// the data
const O=D.classes.outrider,R=D.comrades.kit;
ok('Kit Ashby is registered with the Outrider',R&&R.cls==='outrider'&&O.comrade==='kit'&&R.faction==='broken_banner');
ok('the Outrider is Tier 3 with 8 skills, all defined',O.tier===3&&O.ab.length===8&&O.ab.every(a=>D.abilities[a]));
ok('the last two skills are story steps 2 and 3, the rest are not',O.ab.map(a=>D.abilities[a].story||0).join()==='0,0,0,0,0,0,2,3');
ok('Long Odds is innate; Saddle-Born is learnable',(O.innate||[]).includes('long_odds')&&D.passiveLists.outrider.includes('saddle_born')&&D.passives.saddle_born.jp>0);
ok('no skill name is shared with another skill or passive',O.ab.every(a=>{const n=D.abilities[a].n;return Object.keys(D.abilities).filter(x=>D.abilities[x].n===n).length===1&&!Object.values(D.passives).some(p=>p.name===n)}));
for(const [id,R0] of Object.entries(D.comrades)){const K=D.classes[R0.cls],u0=S.makeComrade(C.newGame({race:'human',name:'T'}),id,{level:3});
  ok(id+': a Tier 3 comrade class of 8 skills, the last two story steps 2 and 3',K&&K.comrade===id&&K.tier===3&&K.ab.length===8&&K.ab.every(a=>D.abilities[a])&&K.ab.map(a=>D.abilities[a].story||0).join()==='0,0,0,0,0,0,2,3');
  ok(id+': joins as '+R0.name+' knowing two skills, with innate and learnable passives',u0.name===R0.name&&u0.comrade===id&&S.knownSkills(u0,R0.cls).length===2&&(K.innate||[]).every(x=>D.passives[x])&&(D.passiveLists[R0.cls]||[]).every(x=>D.passives[x]&&D.passives[x].jp>0));
  ok(id+': no skill name is shared with another skill or passive',K.ab.every(a=>{const n=D.abilities[a].n;return Object.keys(D.abilities).filter(x=>D.abilities[x].n===n).length===1&&!Object.values(D.passives).some(p=>p.name===n)}),K.ab.map(a=>D.abilities[a].n));
  ok(id+': the portrait key exists',/portraits/.test('portraits')&&require('fs').existsSync(__dirname+'/../game/portraits/npc/'+id+'.png'));}
ok('the data checks stay clean',C.validate().length===0,C.validate().slice(0,3));

// making a comrade
let st=mk(),u=S.makeComrade(st,'kit',{level:12});st.roster.push(u);
ok('S.makeComrade builds Kit as an Outrider at the level asked',u.name==='Kit Ashby'&&u.primary==='outrider'&&u.comrade==='kit'&&u.level===12&&u.sex==='m');
ok('he joins knowing two skills: Fast Draw (free) and Parting Shot',S.knownSkills(u,'outrider').join()==='or_fast_draw,or_parting_shot');
ok('his class is unlocked on him',u.unlocked.includes('outrider'));
ok('an unknown comrade builds nothing',S.makeComrade(st,'nobody')===null);
ok('his build carries his comrade id',S.toBuild(u).comrade==='kit'&&S.toBuild(st.roster[0]).comrade===null);
ok('Long Odds is on his loadout as an Outrider',LO.derive('outrider',{},[]).longOdds===1&&!LO.derive('archer',{},[]).longOdds);

// JP and the story
let r=S.learnSkill(st,u.id,'or_last_rider');
ok('a story skill cannot be bought',!r.ok&&/Kit's story/.test(r.reason),r);
u.jp.outrider=5000;r=S.learnSkill(st,u.id,'or_ride_back');
ok('an open skill is bought with JP',r.ok&&S.knownSkills(u,'outrider').includes('or_ride_back'));
const L=S.learnable(u).skills;
ok('the skill list marks the story skills, never affordable',L.filter(x=>x.story).map(x=>x.id+x.story).join()==='or_last_rider2,or_banner_falls3'&&L.filter(x=>x.story).every(x=>!x.affordable));
ok('story step 2 opens Last Rider only',S.comradeStory(u,2).join()==='or_last_rider'&&!S.knownSkills(u,'outrider').includes('or_banner_falls'));
ok('story step 3 opens The Banner Falls',S.comradeStory(u,3).join()==='or_banner_falls'&&u.comradeStory===3);
for(const a of O.ab)if(!S.knownSkills(u,'outrider').includes(a))S.learnSkill(st,u.id,a);
ok('with every skill he masters the Outrider',S.isMastered(u,'outrider'));
const v=S.makeComrade(mk(),'kit',{story:2});
ok('a comrade can be made with story steps already reached',S.knownSkills(v,'outrider').includes('or_last_rider'));

// his class stays his
const o=st.roster[1];
ok('no one else can switch to it',!S.setClass(st,o.id,'outrider').ok);
o.unlocked.push('outrider');o.primary='outrider';o.secondary=null;
r=S.repair(st);const k2=r.state.roster.find(x=>x.comrade==='kit'),o2=r.state.roster.find(x=>x.id===o.id);
ok('repair takes the class off anyone else',o2.primary!=='outrider'&&!o2.unlocked.includes('outrider')&&r.fixes.some(f=>/comrade/.test(f)),{p:o2.primary,f:r.fixes});
ok('repair keeps Kit, his class, skills and comrade id',k2.primary==='outrider'&&k2.unlocked.includes('outrider')&&S.isMastered(k2,'outrider'));
st=r.state;const kk=st.roster.find(x=>x.comrade==='kit');
ok('he can change class and come back',S.setClass(st,kk.id,'squire').ok&&kk.unlocked.includes('outrider')&&S.setClass(st,kk.id,'outrider').ok);
ok('and keep his Outrider skills as a secondary',S.setClass(st,kk.id,'squire','outrider').ok&&S.toBuild(kk).secSkills.length===8&&S.toBuild(kk).comrade==='kit');

// never on anyone else
ok('no new hero or recruit can start as one',!S.entryClasses().includes('outrider'));
ok('repair drops a bad comrade id',(()=>{const s=mk();s.roster[0].comrade=7;return S.repair(s).state.roster[0].comrade===undefined})());
ok('enemy kits never pick it (sel)',!/outrider/.test(String(require('fs').readFileSync(__dirname+'/../game/data/enemy_kits.js','utf8')).match(/sel = c => [^;]+;/)[0])&&/comrade/.test(String(require('fs').readFileSync(__dirname+'/../game/data/enemy_kits.js','utf8')).match(/sel = c => [^;]+;/)[0]));

console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
