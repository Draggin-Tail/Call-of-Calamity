// Hunts (design/boss_fights.md, phase 2): the rumour, the marked lair, a boss at the party's level and size, the prize, and staying dead.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node thunt.js | grep -v ^PASS      (SHOTS=dir for screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForFunction(()=>window.GAME_CAMPAIGN&&GAME_CAMPAIGN.HUNTS,null,{timeout:20000});await p.waitForTimeout(800);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1500);
const run=(fn,a)=>p.evaluate(fn,a);
let r=await run(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,st=GAME_SHELL.state();st.inventory.gold=999;st.world.flags.guide_off=1;
  const inn=Object.keys(C.NODES).find(k=>C.hasTavern(k));C.discover(st,inn);st.world.location=inn;window.__inn=inn;
  const low=C.huntRumour(st,()=>0);const lv=n=>st.roster.forEach(u=>u.level=n);lv(11);window.__lv=lv;
  // the odds: how often a round brings one up (on a copy, so nothing is marked), and which come first
  const odds=C.HUNT_ODDS,copy=()=>JSON.parse(JSON.stringify(st));let heard=0;const firsts=new Set();
  for(let i=1;i<=3000;i++){const s2=copy();s2.inventory.gold=999;s2.world.tvCount=i;const q=C.tavernVisit(s2,inn);const h=(q.ok&&q.scene&&q.scene.found&&Object.keys(s2.world.hunts||{}));if(h&&h.length){heard++;firsts.add(h[0])}}
  C.HUNT_ODDS=1;const wait=st.world.hunts||(st.world.hunts={});wait.crowned_mire={heard:true}; // the Bull's turn first, for the steps below
  const v=C.tavernVisit(st,inn);delete st.world.hunts.crowned_mire;st.world.day++;const v2=C.tavernVisit(st,inn);window.__second=v2.scene&&v2.scene.lines[0].text;
  return{low,odds,heard,firsts:[...firsts].sort(),leader:S.leaderLevel(st),text:v.ok&&v.scene.lines[0].text,found:v.scene&&v.scene.found,again:v2.ok&&v2.scene.lines.some(l=>/Long Stair since/.test(l.text)),at:C.huntAt(st,'long_stair'),seen:C.isDiscovered(st,'long_stair'),probs:C.validate()}});
ok('no rumour below level 11',r.low===null,r);
ok('each round has about a one in ten chance of a hunt, in no set order',r.odds===0.1&&r.heard>240&&r.heard<360&&r.firsts.join()==='crowned_mire,stair_bull',r);
ok('from level 11 the next tavern visit tells it once and marks the Long Stair',/Long Stair/.test(r.text)&&!r.again&&r.at&&!r.at.killed&&r.seen,r);
ok('the campaign data is still sound',!r.probs.length,r.probs.slice(0,3));
await run(()=>{const st=GAME_SHELL.state();st.world.location='long_stair';st.world.wander=null;GAME_SHELL.render()});await p.waitForTimeout(500);
await run(()=>document.querySelector('button.n[aria-label="The Long Stair"]').click());await p.waitForTimeout(500);
r=await run(()=>({badge:!!document.querySelector('.bdg.b-hunt'),sheet:(document.querySelector('#sh-sheet')||{}).innerText||''}));
ok('the lair is marked on the map and has its card with the prize',r.badge&&/Prize: Stairbreaker/.test(r.sheet)&&/Hunt the Stair Bull/.test(r.sheet),r);
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/hunt_card.png'});
await run(()=>[...document.querySelectorAll('#sh-sheet button')].find(x=>/Hunt the Stair Bull/.test(x.innerText)).click());await p.waitForTimeout(500);
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/hunt_brief.png'});
await run(()=>{window.ai=async()=>{};[...document.querySelectorAll('#sh-sheet button')].find(x=>/Start battle/.test(x.innerText)).click()});await p.waitForTimeout(2500);
r=await run(()=>{const u=units.find(q=>q.bossDef),foes=units.filter(q=>q.team!==u.team&&!q.obj);return{name:u.n,level:BATTLE.enemyBuilds[0].level,want:Math.round(u.bossDef.hp*BOSS.scale(u.bossDef,11,foes.length).hp*GAME_LOADOUT.derive('minotaur',GAME_LOADOUT.defaultGear('minotaur'),[],null,11).hpMax),hp:u.max,n:foes.length,pillars:u.bossDef.pillars.filter(([x,y])=>ROCKS.includes(x+','+y)&&PROPS[x+','+y]==='stair_column').length,objs:units.filter(q=>q.obj).length,map:BOSS.state()&&BOSS.state().def.map,
  k:[BOSS.scale(u.bossDef,8,4).hp,BOSS.scale(u.bossDef,11,4).hp,BOSS.scale(u.bossDef,11,6).hp,BOSS.scale(u.bossDef,31,6).hp]}});
ok('the fight is the Stair Bull at the party level with its pillars',r.name==='The Stair Bull'&&r.level===11&&Math.abs(r.hp-r.want)<=r.want*0.02&&r.map==='boss_stair_landing'&&r.pillars===7&&r.objs===0,r);
ok('unchanged at the level and size it was tuned for, harder with level and size',Math.abs(r.k[0]-1)<1e-9&&r.k[1]>1&&r.k[2]>r.k[1]&&r.k[3]>r.k[2],r.k);
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/hunt_fight.png'});
// the second hunt, the same way: a later tavern visit, the Mirefen, its own fight
await run(()=>window.Battle.abort());await p.waitForTimeout(1500);
r=await run(()=>{const st=GAME_SHELL.state();st.world.location='mirefen';st.world.wander=null;GAME_SHELL.render();return{text:window.__second,at:!!GAME_CAMPAIGN.huntAt(st,'mirefen')}});
ok('a later visit tells of the Crowned Mire and marks the Mirefen',/third marker/.test(r.text)&&r.at,r);
r=await run(()=>{const C=GAME_CAMPAIGN,st=GAME_SHELL.state(),id=C.huntFight(st,'crowned_mire'),i=C.encounterBuilds(id);Battle.start({map:i.map,playerBuilds:st.roster.slice(0,3).map(u=>GAME_SAVE.toBuild(u)),enemyBuilds:i.builds,objective:i.objective,extras:i.extras,hideOverlay:true});
  const u=units.find(q=>q.bossDef);return{n:u&&u.n,map:BOSS.state().def.map,bog:mires.length,i:i.map}});
ok('its fight is the Mire in its own arena',r.n==='The Crowned Mire'&&r.i==='boss_mire_heart'&&r.bog===8,r);
r=await run(()=>{const C=GAME_CAMPAIGN,st=GAME_SHELL.state(),res=won=>({won,survivors:[],unitStats:{},units:[]});
  const lost=C.applyEncounterResult(st,'hunt_stair_bull',null,res(false));const after=C.huntAt(st,'long_stair').killed,still=C.huntFight(st,'stair_bull');
  C.applyEncounterResult(st,'hunt_stair_bull',null,res(true));
  return{lost:after,still,axe:st.inventory.items.stairbreaker,killed:C.huntAt(st,'long_stair').killed,again:C.huntFight(st,'stair_bull'),sell:GAME_SAVE.sell(st,'stairbreaker').ok,saved:GAME_SAVE.repair(st).state.world.hunts}});
ok('a loss leaves him there, fresh',r.lost===false&&r.still==='hunt_stair_bull',r);
ok('a win gives the axe (which cannot be sold) and he stays dead, through a save repair',r.axe===1&&r.killed&&r.again===null&&!r.sell&&r.saved.stair_bull.killed,r);
ok('no page errors',!errs.length,errs.slice(0,3));
console.log(fails?fails+' failures':'ALL PASS');await b.close()})();
