// Living boards (game/ambience.js): the hour of a battle, what drifts in the air, and that neither touches the rules or redraws the board.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tambience.js   (SHOTS=dir to save pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async o=>{const p=await b.newPage(Object.assign({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true},o));p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);return p};
  const p=await open();
  const start=(q,map,time,weather='clear')=>q.evaluate(([map,time,weather])=>{const sh=document.getElementById('shell');if(sh)sh.style.display='none';Battle.start({map,time,weather});return {st:AMBIENCE.state(),mood:MOOD}},[map,time,weather]);
  const pick=await p.evaluate(()=>{const M=GAME_DATA.maps,f=(t,re)=>Object.keys(M).find(k=>M[k].theme===t&&re.test(k)&&!M[k].mood&&!M[k].shell&&!M[k].sky&&!M[k].arena);return {snow:f('snow',/^pl_/),forest:f('forest',/^pl_/),fen:f('fen',/^pl_/),plains:f('plains',/^pl_/),volcanic:f('volcanic',/./),crypt:f('crypt',/^dgm_/),salt:f('salt',/^pl_/),ash:f('ash',/^pl_/),own:Object.keys(M).find(k=>M[k].mood&&/^first_/.test(k)),sky:Object.keys(M).find(k=>M[k].sky&&M[k].theme==='plains')}});
  const cases=[['snow','Morning','snow'],['forest','Afternoon','leaf'],['fen','Night','firefly'],['plains','Midday','pollen'],['plains','Dusk','firefly'],['volcanic','Evening','ember'],['crypt',null,'mote']];
  for(const [t,time,air] of cases){
    const r=await start(p,pick[t],time);ok(r.st.air.includes(air)&&(r.st.time||null)===time,t+' at '+time+': '+air+' ('+JSON.stringify(r.st)+')');
    await p.waitForTimeout(1500);ok(await p.evaluate(()=>AMBIENCE.state().shown&&AMBIENCE.state().bits>0),t+': it is drawn');
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/amb_'+t+'_'+(time||'under')+'.png'});
  }
  ok(await p.evaluate(()=>getComputedStyle(document.getElementById('ambience')).pointerEvents)==='none','taps go through it');
  for(const [t,time,w] of [['plains','Midday','rain'],['plains','Evening','storm'],['fen','Morning','fog'],['forest','Afternoon','gale'],['snow','Midday','blizzard'],['salt','Afternoon','sandstorm'],['ash','Midday','ashfall'],['plains','Night','storm'],['plains','Midday','overcast']]){
    const r=await start(p,pick[t],time,w);await p.waitForTimeout(1300);const st=await p.evaluate(()=>AMBIENCE.state());
    ok(r.st.weather===w&&!st.clouds&&(w==='overcast'||st.shown)&&(!/rain|storm$/.test(w)||w==='sandstorm'||st.rain>50),w+' over '+t+' at '+time+' ('+r.mood+')');
    const al=r.mood?+r.mood.match(/[\d.]+/g)[3]:0;ok(al<.5,w+': the board stays clear enough to read ('+al+')');
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/sky_'+w+'_'+time+'.png'});
  }
  ok(await p.evaluate(()=>{const W=AMBIENCE.WEATHER,S=AMBIENCE.SKY;return Object.values(W).every(o=>Object.keys(o).every(k=>S[k])&&Object.values(o).reduce((a,b)=>a+b,0)<=50)&&!W.snow.rain&&!W.salt.rain&&!Object.values(W).some(o=>o.dustfall)}),'every weather is known, at least half the days are clear, no rain on snow or salt');
  const own=await start(p,pick.own,'Night');ok(own.st.time===null&&own.mood===await p.evaluate(k=>GAME_DATA.maps[k].mood,pick.own),'ground with its own light keeps it');
  ok((await p.evaluate(k=>{AMBIENCE.scene(k,'Dusk');Battle.start({map:k});return AMBIENCE.state().time},pick.sky))==='Dusk','a fight after a scene keeps the scene\'s hour');
  ok((await p.evaluate(k=>{Battle.start({map:k,coach:{get(){return null},mark(){},skip(){}}});return AMBIENCE.state().time},pick.plains))==='Midday','the guided first fight is in clear light');
  // ---- weather in scenes ----
  const bad=await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=AMBIENCE.SKY;return Object.keys(C.SCENE_SKY).filter(k=>!C.SCENES[k]||C.SCENE_SKY[k]&&!S[C.SCENE_SKY[k]])});ok(!bad.length,'every scene given weather exists, and so does its weather '+bad);
  ok(await p.evaluate(()=>{const C=GAME_CAMPAIGN;return C.sceneSky('first_frostmarch_won')==='blizzard'&&C.sceneSky('quest_gq_thunder_bull_won')===undefined&&C.sceneSky('opening_human')===undefined}),'what follows a scene shares its weather, unless it has cleared; most scenes have none');
  const play=id=>p.evaluate(id=>{const C=GAME_CAMPAIGN,sc=C.sceneScript(window.__st=window.__st||C.newGame({name:'Aldric',race:'human'}),id);if(!sc)return null;if(SCENE)Battle.skipScene();Battle.scene(sc,{});return {w:sc.weather,map:sc.map,flash:sc.steps.some(s=>s.flash)}},id);
  const sh=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scn_'+n+'.png'})};
  for(const id of ['first_frostmarch','quest_gq_thunder_bull','synd_knives','hw_graves','first_ashfall_reach','osric_steel','first_mist_trail']){
    const r=await play(id);await p.waitForTimeout(3800);const s=await p.evaluate(()=>AMBIENCE.state());ok(r&&r.w&&s.weather===r.w&&s.shown,id+': '+(r&&r.w)+' plays in the scene');await sh(id);
    if(id==='quest_gq_thunder_bull')ok(r.flash,'lightning flashes on the line that speaks of it');
    await p.evaluate(()=>Battle.skipScene());ok((await p.evaluate(()=>AMBIENCE.state().weather))===null,id+': it ends with the scene');
    const f=await p.evaluate(m=>{Battle.start({map:m});return AMBIENCE.state()},r.map);ok(f.weather===r.w,id+': the fight that follows keeps it ('+f.time+')');
  }
  await play('opening_human');await p.waitForTimeout(900);ok(await p.evaluate(()=>AMBIENCE.state().weather===null&&!document.getElementById('ambience')),'a scene with no weather stays still');await p.evaluate(()=>Battle.skipScene());
  await start(p,pick.plains,'Midday','rain');await p.evaluate(()=>Battle.live({id:'t',cast:[],steps:[{narrate:'Somebody shouts.'}]},{}));await p.waitForTimeout(900);ok(await p.evaluate(()=>!!SCENE&&AMBIENCE.state().shown&&AMBIENCE.state().weather==='rain'),'talk in the middle of a fight does not stop the rain');await p.evaluate(()=>Battle.skipScene());
  const odds=await p.evaluate(k=>{const R=Math.random;let n=0;Math.random=()=>{n++;return R()};const c={};for(let i=0;i<2000;i++){setMap(k);AMBIENCE.battle();const t=AMBIENCE.state().time;c[t]=(c[t]||0)+1}Math.random=R;return {n,c}},pick.plains);
  ok(odds.n===0,'the battle\'s own random is never used');
  ok((odds.c.Morning+odds.c.Midday+odds.c.Afternoon)/2000>.62&&odds.c.Night>60&&odds.c.Dusk>60,'mostly daylight, every hour comes up ('+JSON.stringify(odds.c)+')');
  await start(p,pick.snow,'Midday');await p.waitForTimeout(1500);
  const draws=await p.evaluate(async()=>{const a=TDRAWS;await new Promise(r=>setTimeout(r,1500));return TDRAWS-a});ok(draws===0,'the board is not redrawn for it ('+draws+')');
  const off=await p.evaluate(async()=>{const l=FX.level;FX.setLevel(0);await new Promise(r=>setTimeout(r,900));const gone=!document.getElementById('ambience');FX.setLevel(l||2);await new Promise(r=>setTimeout(r,900));return [gone,!!document.getElementById('ambience')]});
  ok(off[0]&&off[1],'effects off clears the air, on brings it back');
  const q=await open({reducedMotion:'reduce'});await start(q,pick.snow,'Midday');await q.waitForTimeout(900);ok(await q.evaluate(()=>!document.getElementById('ambience')),'nothing drifts when the device asks for less motion');
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
