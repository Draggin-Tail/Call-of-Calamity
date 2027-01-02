// The pass (data/relic_uhl.js, boss.js "The last dusk"): the scenes' marks, Vesk, his change, Jem, Uhl, the dark that tires, the sleepers, the lamp.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trelic_uhl.js | grep -v ^PASS   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);const run=fn=>p.evaluate(fn),shot=async n=>{if(process.env.SHOTS){await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOTS+'/uhl_'+n+'.png'})}};
await run(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.mates=()=>{const d=GAME_DATA.bosses.uhl;return d.testParty.map(([primary,name,sex,race,passives,secondary],i)=>({id:'r'+i,primary,secondary,name,sex,race:'human',level:40,passives,gear:GAME_DATA.gearTiers.tierGear(GAME_LOADOUT.defaultGear(primary),9)}))};
  window.go=()=>{for(const i of ['shell','title'])if(document.getElementById(i))document.getElementById(i).style.display='none';const s=BOSS.fight("uhl",mates(),{});s.hideOverlay=true;Battle.start(s);units.forEach(q=>q.crit=null);return{u:BOSS.state().u,party:mineU()}};
  window.T0={n:'t',k:'dmg',parts:[],tags:[],ignore:true};window.fell=(u,w)=>{hurt(w,u,999999,T0);checkEnd()};window.act=u=>{active=u;spent=0;u.cast=null;u.rushWait=9;u.hasMovedThisTurn=false};
  window.next=async()=>{for(let i=0;i<200&&!SCENE;i++){if(!busy&&!isAI(active))endTurn();else nextTurn();await sleep(10)}const id=SCENE&&SCENE.sc.id;Battle.skipScene();return id};
  window.S=id=>units.filter(q=>q.obj==='sleeper'&&(!id||q.n.includes(id)));});
let r=await run(async()=>{const g=go(),u=g.u,w=g.party[0],o={one:{n:u.n,foes:alive().filter(q=>q.baseTeam==='E').length,dark:BOSS.dusk().size}};fell(u,w);o.a=await next();o.two={n:u.n,hp:u.hp===u.max,dark:BOSS.dusk().size,jem:S('Jem').length,shut:S('Jem').every(s=>s.shut&&s.veiled&&!isPartyU(s))};return o});await shot('two');
ok('Vesk and two Ash Hoods, and no dark yet',/^Vesk/.test(r.one.n)&&r.one.foes===3&&!r.one.dark,r);
ok('beaten once he is possessed, the dark is round him, and Jem lies in the road',r.a==='relic_pass_smother'&&/possessed/.test(r.two.n)&&r.two.hp&&r.two.dark>3&&r.two.jem===1&&r.two.shut,r);
r=await run(async()=>{const g={u:BOSS.state().u,party:mineU()},u=g.u;fell(u,g.party[0]);const a=await next();return{a,n:u.n,cells:bodyCells(u).length,foes:alive().filter(q=>q.baseTeam==='E').length,down:S().map(s=>s.n+(s.prone?'':'!')),open:S().every(s=>inb(s.x,s.y)&&!ROCKS.includes(s.x+','+s.y)),dark:BOSS.dusk().size,over}});await shot('three');
ok('Uhl fills three hexes, the Ash Hoods are gone, four sleepers and Jem lie in the road',r.a==='relic_pass_cross'&&/^Uhl/.test(r.n)&&r.cells===3&&r.foes===1&&r.down.length===5&&!r.down.some(n=>/!/.test(n))&&r.open&&r.dark>12&&!r.over,r);
r=await run(async()=>{const u=BOSS.state().u,[w]=mineU(),k=[...BOSS.dusk()].map(t=>t.split(',').map(Number)).find(([x,y])=>!at(x,y)&&!noStop(x,y)&&!S().some(s=>dist(s,{x,y})<2)),o=[];w.x=k[0];w.y=k[1];for(let i=0;i<3;i++){w.st.fatigue=w.st.slow=w.st.mez=0;BOSS.ground(w);o.push([w.st.fatigue||0,w.st.slow||0,w.st.mez||0])}
  w.st.fatigue=w.st.slow=w.st.mez=0;const size=BOSS.dusk().size;for(let i=0;i<3;i++){act(u);await BOSS.turn(u)}const grown=BOSS.dusk().size;return{o,size,grown}});
ok('a turn ended in the dark tires: a point, then slow as well, then asleep on their feet',JSON.stringify(r.o)==='[[1,0,0],[1,1,0],[0,0,1]]',r.o);ok('and it grows',r.grown>r.size,r);
r=await run(async()=>{const u=BOSS.state().u,[w]=mineU(),o={},by=s=>{const t=nbrs(s.x,s.y).find(([x,y])=>inb(x,y)&&!ROCKS.includes(x+','+y)&&!at(x,y)&&!S().some(q=>q!==s&&!q.husk&&dist(q,{x,y})<2));w.x=t[0];w.y=t[1];w.tired=0;BOSS.ground(w)};const ma=u.ma,size=BOSS.dusk().size,sera=S('Seraphine')[0];
  by(sera);o.notYet=sera.prone&&!BOSS.state().woken;const L=S('Pilgrim');by(L[0]);o.up=S('Pilgrim').length===2&&!units.includes(L[0]);o.less=u.ma<ma&&BOSS.dusk().size<size;
  o.sunk=0;u.x=6;u.y=6;for(let i=0;i<40&&BOSS.state().sunk!==1;i++){L[1].x=5;L[1].y=6;act(u);await BOSS.turn(u);o.sunk=i+1}o.still=L[1].prone&&L[1].husk;if(!L[2].husk)by(L[2]);const m2=u.ma;by(sera);o.lamp=!sera.prone&&BOSS.dusk().size===0&&u.ma<m2&&BOSS.state().loose;
  w.x=6;w.y=7;w.tired=0;w.st.fatigue=0;BOSS.ground(w);o.free=!w.st.fatigue;fell(u,w);o.won=over&&Battle.last&&Battle.last.won;return o});await shot('end');
ok('Seraphine will not get up while the others lie there',r.notYet,r);ok('a sleeper shaken awake gets up and goes, and the dark is smaller and weaker',r.up&&r.less,r);
ok('one left lying in it too long does not wake',r.sunk>=1&&r.still,r);ok('Seraphine last: the lamp is lit and the dark is gone',r.lamp&&r.free,r);ok('and he can be beaten',r.won,r);
ok('no page errors',!errs.length,errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
