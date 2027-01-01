// The silver moth (data/silver_moth.js; design/heralds_and_vigil.md, "Round 11"): the road gives way at level 40 wherever the party is, win or lose they have
// the moth, the next cup or bed or the third night brings the dream, the three come one at a time (the friendliest first), the four answers, the hunts, and
// that no stranger comes once it has begun. Run: cd tests && node tsilver_moth.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const all=C.MOVES.slice(),mine=all.filter(m=>m.stranger&&!/^vr_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...mine);   // the strangers and the moth by themselves
const mk=(lv,at)=>{const st=C.newGame({race:'human',name:'T'});st.world.flags.guide_off=1;st.roster[0].level=lv;st.roster[0].xp=LO.xpForLevel(lv);st.world.location=at||'rivermeet';st.world.day=10;return st};
const arrive=(st,at,days)=>{st.world.location=at;st.world.day+=days===undefined?2:days;return C.checkMoves(st,at)};
const pick=(st,o)=>C.chooseMove(st,o),id=b=>b&&b.id,res=won=>({won,kills:[],unitStats:{}});
ok('the data checks are clean',!C.validateMoth().length&&!C.validateStrangers().length&&!C.validateCast().length,C.validateMoth().concat(C.validateStrangers(),C.validateCast()));
ok('not before level 40',id(arrive(mk(39),'golden_reach'))!=='rm_fall');
for(const at of ['golden_reach','rivermeet','cradlepine','ironforge'])ok('at 40 the road gives way: '+at,id(arrive(mk(40),at))==='rm_fall');
ok('there is no way to say no to it',C.MOVES.find(m=>m.id==='rm_fall').options.length===1);
const fall=won=>{const st=mk(40);arrive(st,'golden_reach');const r=pick(st,'up');if(!r.ok||!st.world.wander||st.world.wander.enc.map!=='rm_hall')ok('the hall fight waits',false,r);ok('the fight can be built, six foes at this size',C.encounterBuilds('wander',null).builds.length>=3);C.applyEncounterResult(st,'wander',null,res(won));return st};
for(const won of [true,false]){const st=fall(won),b=C.moveBeat(st);ok((won?'won':'lost')+': they come out with the moth',id(b)==='rm_moth'&&st.world.moth.state==='held'&&!st.world.wander&&/climbing out/.test(b.lines[0])===!won,b)}
const held=()=>{const st=fall(true);pick(st,'keep');return st};
{ const st=held();ok('no dream the same day, and the road does not open twice',!arrive(st,'rivermeet',0)&&!arrive(st,'golden_reach',1));ok('a cup or a bed brings it at once',C.mothSleep(st)&&id(C.moveBeat(st))==='rm_dream');ok('once',!C.mothSleep(st));pick(st,'open');ok('and they wake',id(C.moveBeat(st))==='rm_wake'&&st.world.moth.state==='woke');pick(st,'fine');ok('after that a cup is a cup',!C.mothSleep(st)); }
{ const st=held();ok('without either, the third night does',id(arrive(st,'golden_reach',3))==='rm_dream'); }
const awake=reg=>{const st=held();Object.assign(st.factions.standing,reg||{});C.mothSleep(st);pick(st,'shut');pick(st,'fine');return st};
const visits=st=>{const o=[];for(let i=0;i<12&&o.length<3;i++){const b=arrive(st,i%2?'rivermeet':'wheatvale',1);if(!b)continue;o.push(b.id);pick(st,b.options[0].id)}return o};
ok('three visits, the friendliest first',visits(awake({heralds:30,vigil:20,keepers:-10})).join()==='rm_heralds,rm_vigil,rm_keepers');
ok('and the other way round',visits(awake({heralds:-30,vigil:0,keepers:25})).join()==='rm_keepers,rm_vigil,rm_heralds');
{ const st=awake();ok('not out in the wild',!arrive(st,'golden_reach',5)); }
{ const st=awake();ok('elven land too',/^rm_(keepers|vigil|heralds)$/.test(id(arrive(st,'cradlepine',3)))); }
const asked=()=>{const st=awake();visits(st);const b=arrive(st,'rivermeet',2);ok('then the question, with four answers',id(b)==='rm_answer'&&b.options.length===4,b);return st};
for(const f of ['keepers','vigil','heralds']){const st=asked();st.world.wander=null;pick(st,f);ok(f+': a secret rank, apart from the land rank',C.secret(st).side===f&&C.secret(st).rank===1&&!S.sworn(st)&&id(C.moveBeat(st))==='rm_give');
  const g=st.inventory.gold;pick(st,'give');ok(f+': handed over, paid, and nobody hunts',st.inventory.gold>g&&!arrive(st,'rivermeet',30)&&/in secret/.test(C.mothCard(st).title)); }
{ const st=asked();pick(st,'vigil');pick(st,'keep');const by=[];for(let i=0;i<4;i++){const b=arrive(st,'rivermeet',8);if(id(b)!=='rm_hunt'){ok('kept: the others hunt',false,b);break}pick(st,'stand');by.push(st.world.moth.by);C.applyEncounterResult(st,'wander',null,res(true))}ok('kept: the other two take turns, never your own',by.join()==='keepers,heralds,keepers,heralds',by); }
{ const st=asked();pick(st,'none');ok('nobody: no peace',!C.secret(st)&&!arrive(st,'rivermeet',5)&&id(arrive(st,'wheatvale',3))==='rm_hunt');pick(st,'stand');ok('their fight can be built',C.encounterBuilds('wander',null).builds.length>=3);C.applyEncounterResult(st,'wander',null,res(false));
  ok('lost: it comes back by morning',id(C.moveBeat(st))==='rm_back');pick(st,'on');ok('and the offers are still open',id(arrive(st,'rivermeet',2))==='rm_answer');pick(st,'none');ok('again and again',id(arrive(st,'rivermeet',8))==='rm_hunt');pick(st,'stand');C.applyEncounterResult(st,'wander',null,res(false));ok('a second loss too',id(C.moveBeat(st))==='rm_back');pick(st,'on');ok('the question comes again',id(arrive(st,'wheatvale',2))==='rm_answer');pick(st,'keepers');ok('and can be answered',C.secret(st).side==='keepers'); }
{ const st=awake();st.world.strangers={did:{}};const o=visits(st);ok('no stranger comes once it has begun',o.every(x=>/^rm_/.test(x)),o); }
{ const st=asked();const r=S.repair(JSON.parse(JSON.stringify(st)));ok('a save keeps it',!!r.state&&r.state.world.moth.state==='woke'&&Object.keys(r.state.world.moth.seen).length===3); }
ok('the Journal says nothing before the moth, and no names before they give them',!C.mothCard(mk(40))&&!/Keepers|Vigil|Heralds/.test(C.mothCard(held()).text+C.mothCard(awake()).text));
console.log(fails?fails+' FAILED':'ALL PASS');
