// Living boards (game/ambience.js): the hour of a battle, what drifts in the air, and that neither touches the rules or redraws the board.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tambience.js   (SHOTS=dir to save pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async o=>{const p=await b.newPage(Object.assign({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true},o));p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);return p};
  const p=await open();
  const start=(q,map,time)=>q.evaluate(([map,time])=>{const sh=document.getElementById('shell');if(sh)sh.style.display='none';Battle.start({map,time});return {st:AMBIENCE.state(),mood:MOOD}},[map,time]);
  const pick=await p.evaluate(()=>{const M=GAME_DATA.maps,f=(t,re)=>Object.keys(M).find(k=>M[k].theme===t&&re.test(k)&&!M[k].mood&&!M[k].shell&&!M[k].sky&&!M[k].arena);return {snow:f('snow',/^pl_/),forest:f('forest',/^pl_/),fen:f('fen',/^pl_/),plains:f('plains',/^pl_/),volcanic:f('volcanic',/./),crypt:f('crypt',/^dgm_/),own:Object.keys(M).find(k=>M[k].mood&&/^first_/.test(k)),sky:Object.keys(M).find(k=>M[k].sky&&M[k].theme==='plains')}});
  const cases=[['snow','Morning','snow'],['forest','Afternoon','leaf'],['fen','Night','firefly'],['plains','Midday','pollen'],['plains','Dusk','firefly'],['volcanic','Evening','ember'],['crypt',null,'mote']];
  for(const [t,time,air] of cases){
    const r=await start(p,pick[t],time);ok(r.st.air.includes(air)&&(r.st.time||null)===time,t+' at '+time+': '+air+' ('+JSON.stringify(r.st)+')');
    await p.waitForTimeout(1500);ok(await p.evaluate(()=>AMBIENCE.state().shown&&AMBIENCE.state().bits>0),t+': it is drawn');
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/amb_'+t+'_'+(time||'under')+'.png'});
  }
  ok(await p.evaluate(()=>getComputedStyle(document.getElementById('ambience')).pointerEvents)==='none','taps go through it');
  const own=await start(p,pick.own,'Night');ok(own.st.time===null&&own.mood===await p.evaluate(k=>GAME_DATA.maps[k].mood,pick.own),'ground with its own light keeps it');
  ok((await p.evaluate(k=>{AMBIENCE.scene(k,'Dusk');Battle.start({map:k});return AMBIENCE.state().time},pick.sky))==='Dusk','a fight after a scene keeps the scene\'s hour');
  ok((await p.evaluate(k=>{Battle.start({map:k,coach:{get(){return null},mark(){},skip(){}}});return AMBIENCE.state().time},pick.plains))==='Midday','the guided first fight is in clear light');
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
