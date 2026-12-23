// Battle rules: drains feed only on HP taken (no overkill), Fear leaves a unit its turn,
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
[u,t]=setup('necro');u.hp=10;t.hp=3;u.trig={}/* no Soul Harvest */;resolveAct(u,drain,t,undefined);ok('a drain on a foe with 3 HP heals 3, not the whole hit ('+(u.hp-10)+')',t.hp===0&&u.hp===13,[t.hp,u.hp]);
// triggered heals
[u]=setup();u.hp=50;TA.heal(u,u,10);ok('a triggered heal gives its full amount',u.hp===60,u.hp);
u.hp=50;u.st.grievous=2;TA.heal(u,u,10);ok('Grievous halves a triggered heal',u.hp===55,u.hp);
// fear (new rule of 2026-12-22, more in tcasts.js): no fleeing; the unit keeps its turn, but may not come nearer to the source or target it
[u,t]=setup();CUR={u:t,a:t.attackId};applyFx(u,{fear:2});CUR=null;{const x=u.x,y=u.y,n=units[2];units.forEach(q=>q.meter=0);u.meter=100000;active=n;nextTurn();
  ok('a frightened unit has its turn where it stands',active===u&&!busy&&u.x===x&&u.y===y&&!blockReason(u,u.attackId),[active.n,busy]);
  ok('and cannot target the one it fears',LO.fears(u,t)&&!targets(u,u.attackId,true).includes(t))}
over=true;return o});
console.log(r.join('\n'));console.log(errs.length?'FAIL page errors '+errs.slice(0,3):'PASS no page errors');await b.close();process.exit(r.some(l=>l.startsWith('FAIL'))||errs.length?1:0)})();
