// Battle rules: drains feed only on HP taken (no overkill), Fear's flight is a real walk (traps and zones of control catch it),
// and healing from triggered effects obeys healing reducers. Run with serve.js: NODE_PATH=$(npm root -g) node trules.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{Math.random=()=>0.99;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const AB=GAME_DATA.abilities,LO=GAME_LOADOUT;
start();over=false;window.FX=undefined;
const setup=(a='squire',b='squire',hp=100)=>{over=false;busy=false;for(const row of HT)row.fill(0);ROCKS.length=0;units.length=0;traps=[];const u=mk(a,'P',2,3),t=mk(b,'E',3,3),far=mk('squire','P',0,0);units.push(u,t,far);units.forEach(x=>x.hp=x.max=hp);active=u;return[u,t,far]};
let u,t;
// drains
const drain=Object.keys(AB).find(k=>AB[k].drain===1&&AB[k].k==='dmg'&&!AB[k].area&&!AB[k].drainPerDebuff&&!AB[k].bloodied);
ok('there is a plain full-drain skill to test with ('+drain+')',!!drain);
[u,t]=setup('necro');u.hp=10;resolveAct(u,drain,t,undefined);const dealt=100-t.hp,healed=u.hp-10;ok('a drain on a healthy foe heals what it took ('+healed+' of '+dealt+')',dealt>3&&healed===dealt,[dealt,healed]);
[u,t]=setup('necro');u.hp=10;t.hp=3;resolveAct(u,drain,t,undefined);ok('a drain on a foe with 3 HP heals 3, not the whole hit ('+(u.hp-10)+')',t.hp===0&&u.hp===13,[t.hp,u.hp]);
// triggered heals
[u]=setup();u.hp=50;TA.heal(u,u,10);ok('a triggered heal gives its full amount',u.hp===60,u.hp);
u.hp=50;u.st.grievous=2;TA.heal(u,u,10);ok('Grievous halves a triggered heal',u.hp===55,u.hp);
// fear
[u,t]=setup();u.st.fear=1;await fleeMove(u);ok('a frightened unit runs from its foe',dist(u,t)>1&&u.hp===100,[u.x,u.y,u.hp]);
const trapId='bear_trap';
[u,t]=setup();u.st.fear=1;for(const k of reach(u).keys()){const[x,y]=k.split(',').map(Number);traps.push({x,y,team:'E',owner:t,a:trapId})}const n0=traps.length;await fleeMove(u);
ok('fleeing springs a trap on the way ('+trapId+')',traps.length<n0&&u.hp<100,[n0,traps.length,u.hp]);
[u,t]=setup('squire','bulwark');t.st.holdline=2;u.st.fear=1;ok('the Bulwark holds a zone here',LO.zoneStrikers(u,{x:u.x,y:u.y},alive(),dist,walls,ROUND()).length===1);await fleeMove(u);ok('fleeing draws the zone of control strike',u.hp<100,u.hp);
// the turn goes on after the walk, also when the walk kills
const turn=async(hp)=>{const[a,e]=setup('squire','squire',1000);const next=units[2];a.st.fear=2;a.hp=hp;e.hp=1000;next.x=0;next.y=0;for(const k of reach(a).keys()){const[x,y]=k.split(',').map(Number);traps.push({x,y,team:'E',owner:e,a:trapId})}
  units.forEach(x=>x.meter=0);a.meter=100000;next.meter=50000;e.meter=0;active=next;nextTurn();const during=busy;for(let i=0;i<60&&(busy||(a.hp<=0&&active===a));i++)await new Promise(s=>setTimeout(s,100));return{a,next,during}};
let s=await turn(1000);ok('the turn waits for the walk, then the frightened unit has its turn',s.during&&!busy&&active===s.a&&s.a.hp>0&&s.a.hp<1000,[s.during,busy,active.n,s.a.hp]);
s=await turn(1);ok('a runner killed on the way passes the turn on',s.a.hp<=0&&active!==s.a&&!over,[s.a.hp,active.n,over]);
over=true;return o});
console.log(r.join('\n'));console.log(errs.length?'FAIL page errors '+errs.slice(0,3):'PASS no page errors');await b.close();process.exit(r.some(l=>l.startsWith('FAIL'))||errs.length?1:0)})();
