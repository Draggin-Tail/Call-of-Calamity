// Fight text and fights agree (2026-12-19): a scene's fight is the foes it describes, place scenes that offer a fight start one,
// and no choice offers a fight it cannot start. Run: node tfight_text.js | grep -v ^PASS
const R=require('./real_ld.js')(); const C=R.GAME_CAMPAIGN,S=R.GAME_SAVE; let fails=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n); if(!c)fails++;};
const mk=()=>{const st=C.newGame({race:'human',name:'T'}); st.world.flags.guide_off=1; st.inventory.gold=999; return st;};
const names=e=>e.enemies.map(x=>x.name).join(',');
// road deserters: refuse → the deserters, not a random set
{ const st=mk(); st.world.wander={kind:'event',choice:'road_deserters',region:'crownlands',from:'bandit_ford',to:'bandit_ford',day:1}; st.party=st.party.slice(0,3);
  const r=C.applyChoice(st,'road_deserters','fight'); const e=st.world.wander.enc; ok('deserters fight is the deserters: '+e.name+' / '+names(e), r.fight&&/Deserter/.test(e.name)&&/Deserter/.test(names(e))); ok('deserters text has no count', !/Five/.test(C.CHOICES.road_deserters.text)); }
{ const st=mk(); st.world.wander={kind:'event',choice:'road_toll',region:'crownlands',from:'bandit_ford',to:'bandit_ford',day:1};
  const r=C.applyChoice(st,'road_toll','fight'); const e=st.world.wander.enc; ok('toll fight is the collector\'s escort: '+names(e), r.fight&&/Toll-Collector/.test(names(e))&&e.enemyFaction==='crown'); ok('toll fight text', /whistle/.test(st.world.wander.text)); }
// place fights start, and the choice stays open until won
for (const [id,opt,re] of [['wolfmothers_den','enter',/Wolf/],['drowned_chapel','crypt',/Ooze|Drowned/],['vent_hollow','probe',/Drake|Scorpion/]]) {
  const st=mk(); st.world.location=id; const r=C.applyChoice(st,id,opt); const w=st.world.wander;
  ok(id+': a fight starts here ('+(w&&w.enc&&names(w.enc))+')', r.ok&&r.fight&&w&&w.kind==='fight'&&w.from===id&&re.test(names(w.enc)));
  ok(id+': choice still open before the win', !st.world.flags['choice_'+id]);
  const out=C.applyEncounterResult(st,'wander',null,{won:true,kills:[],survivors:[],fallen:[]});
  ok(id+': won, the choice is made', st.world.flags['choice_'+id]===opt);
}
// every option that offers a fight can start one: road events roll or name their foes; a place's choice must name them
for (const [id,c] of Object.entries(C.CHOICES)) for (const o of c.options||[]) if (o.fight===true && !c.road) ok('choice '+id+'/'+o.id+' offers a fight it cannot start', false);
{ const st=mk(); st.world.location='wolfmothers_den'; C.applyChoice(st,'wolfmothers_den','enter'); ok('a place fight is not called an ambush', !/^Ambush/.test(st.world.wander.enc.name)); }
ok("Outlaw's Rest has no camp scene", !C.NODES.outlaws_rest.choice);
ok('validate empty', C.validate().length===0);
console.log(fails?fails+' FAILED':'ALL PASS');
