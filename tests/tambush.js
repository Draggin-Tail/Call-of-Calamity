// Unskippable road ambushes (design/unskippable_fights.md, phase 1): no Flee, the foes strike first, a purse lost on defeat.
// Run: node tambush.js | grep -v ^PASS
const R=require('./real_ld.js')(); const C=R.GAME_CAMPAIGN,S=R.GAME_SAVE; let fails=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n); if(!c)fails++;};
const mk=()=>{const st=C.newGame({race:'human',name:'T'}); st.world.flags.guide_off=1; st.world.rbNext=1e9; st.inventory.gold=1000; return st;};
const roll=st=>{for(let i=0;i<500;i++){st.world.day=10+i; st.world.wander=null; st.world.calm=9; st.world.location='lowmeadows'; const w=C.rollWander(st,'lowmeadows','gallows_hill',1); if(w&&w.kind==='fight')return w;} return null;};
{ const st=mk(), w=roll(st); ok('a road ambush is rolled', !!w);
  ok('it is an ambush with the foe striking first', w.enc.ambush===true&&w.enc.firstStrike==='E'&&C.encounterBuilds('wander').firstStrike==='E');
  ok('no Flee', C.canFlee(st)===false&&C.flee(st).ok===false&&st.world.wander===w);
  const g0=st.inventory.gold, lv=st.roster[0].level, want=Math.round((C.WANDER.robBase+C.WANDER.robPerLevel*1)*C.costMult(st));
  const out=C.applyEncounterResult(st,'wander',null,{won:false,kills:[],survivors:[],fallen:[]});
  ok('a defeat takes the purse ('+out.robbed+')', out.robbed===want&&st.inventory.gold===g0-want);
  st.world.wander=w; C.ENCOUNTERS.wander=w.enc; st.inventory.gold=7; const out2=C.applyEncounterResult(st,'wander',null,{won:false,kills:[],survivors:[],fallen:[]});
  ok('never more than you carry', out2.robbed===7&&st.inventory.gold===0); }
{ const st=mk(), w=roll(st), g0=st.inventory.gold; const out=C.applyEncounterResult(st,'wander',null,{won:true,kills:[],survivors:[],fallen:[]}); ok('a win takes no purse', !out.robbed&&st.inventory.gold>=g0); }
// a fight you chose on a road event: no Flee, no first strike
{ const st=mk(); st.world.wander={kind:'event',choice:'road_deserters',region:'crownlands',from:'bandit_ford',to:'bandit_ford',day:1};
  C.applyChoice(st,'road_deserters','fight'); const e=st.world.wander.enc; ok('a chosen road fight: no Flee, you move first', !C.canFlee(st)&&!e.ambush&&!e.firstStrike);
  const g0=st.inventory.gold; const out=C.applyEncounterResult(st,'wander',null,{won:false,kills:[],survivors:[],fallen:[]}); ok('and no purse beyond the old rules', !out.robbed&&st.inventory.gold===g0); }
// a story fight in the road slot keeps Flee until phase 2
// phase 2: story fights have no Flee and can't be walked away from, the old exceptions included
for (const tag of [{fq:'crown_q1'},{badPaper:true},{holdRetake:true},{intrigue:'brielle_patrol'},{act3:'banner_raid'},{peace:'toll'}]) {
  const st=mk(); st.world.location='rivermeet'; st.world.wander={kind:'fight',from:'rivermeet',to:'rivermeet',enc:Object.assign({name:'Story',enemies:[]},tag)};
  const k=Object.keys(tag)[0]; ok('story fight '+k+': no Flee, no walking away', !C.canFlee(st)&&C.flee(st).ok===false&&C.mustFight(st)&&C.travel(st,Object.keys(C.NODES.rivermeet.links)[0]).ok===false); }
// the one way out: nobody at home to fight
{ const st=mk(); st.world.wander={kind:'fight',from:'a',to:'b',enc:{name:'x',ambush:true,enemies:[]}}; st.dispatch=st.dispatch||{out:[]}; st.roster.forEach(u=>st.dispatch.out.push({unit:u.id,id:u.id,back:999}));
  const away=st.roster.every(u=>S.isAway(st,u.id)); ok('with the whole roster away, Flee comes back ('+away+')', !away||C.canFlee(st)); }
// the guided first fight: no Flee, and you move first
{ const st=C.newGame({race:'human',name:'T'}); st.world.flags.opening=1; st.world.calm=9; const w=C.rollWander(st,'bandit_ford',C.GUIDE_ZONE,1)||{};
  ok('the guided first fight has no Flee and no first strike for the foe', w.kind==='fight'&&!C.canFlee(st)&&!w.enc.firstStrike); }
// phase 3: the warning names the marked ground on a route, and only that
{ const st=mk(); const z=Object.keys(C.NODES).filter(id=>C.NODES[id].type==='zone'&&C.NODES[id].danger>0); const plain=Object.keys(C.NODES).find(id=>C.NODES[id].type!=='zone'&&C.isDiscovered(st,id));
  z.slice(0,2).forEach(id=>{st.world.nodes[id]=Object.assign(st.world.nodes[id]||{},{discovered:true});});
  const w=C.ambushWarning(st,[plain,z[0],z[1],z[0]]); ok('the warning names both zones once: '+w, w==='The way runs through '+C.NODES[z[0]].name+' and '+C.NODES[z[1]].name+'. Ambushes are likely there.');
  ok('a plain road gets no warning', C.ambushWarning(st,[plain])===null);
  const hid=z.find(id=>!C.isDiscovered(st,id)); ok('an undiscovered zone is not named', !hid||C.ambushWarning(st,[hid])===null); }
console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
