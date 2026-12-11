// The siege gate and winch (design/siege_maps.md) on the Crown Gate. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tgate.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.ai0=window.ai;window.ai=async()=>{};window.CR=GAME_DATA.combatRules;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
  window.go=o=>{const mk=x=>toBuild(x);Battle.start(Object.assign({playerBuilds:['warrior','archer'].map(mk),enemyBuilds:['warrior','archer'].map(mk),map:'sg_crown_keep_1',hideOverlay:true},o||{}))};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.hasMovedThisTurn=false;u.team=u.baseTeam};
  window.has=(u,x,y)=>reach(u,30).has(x+','+y);
});
const run=fn=>p.evaluate(fn);

let r=await run(()=>{go();const L=units.filter(u=>u.gate),mine=units.filter(isPartyU),f=units.filter(u=>u.team==='E'&&!u.obj),w=mine[0];w.x=7;w.y=4;w.jump=1;f[0].x=7;f[0].y=2;f[0].jump=1;
  return{n:L.length,team:L.map(l=>l.team).join(),at:L.map(l=>l.x+','+l.y).join(' '),hp:L[0].max,shut:gateShut(),mine:has(w,7,3)||has(w,7,2),theirs:has(f[0],7,3)||has(f[0],7,4),
    ab:mine.every(u=>u.ab.includes('open_gate')),foeab:f.some(u=>u.ab.includes('open_gate'))}});
ok('attacking: two shut gate leaves of the defender, barring both sides; the party can work a winch',r.n===2&&r.team==='E,E'&&r.at==='7,3 8,3'&&r.shut&&!r.mine&&!r.theirs&&r.ab&&!r.foeab,r);
r=await run(async()=>{go();const [a,b2]=units.filter(u=>u.gate),w=units.filter(isPartyU)[0];w.x=7;w.y=4;turn(w);const h0=a.hp;await act(w,w.attackId,a);const one=h0-a.hp;checkEnd();const same=a.hp===b2.hp;
  turn(w);await act(w,w.attackId,b2);checkEnd();return{one,same,two:h0-a.hp,shut:gateShut()}});
ok('a blow on either leaf comes off the one pool',r.one>0&&r.same&&r.two>r.one&&r.shut,r);
r=await run(()=>{go();const [a]=units.filter(u=>u.gate),w=units.filter(isPartyU)[0];a.hp=0;checkEnd();w.x=7;w.y=4;w.jump=1;return{shut:gateShut(),left:alive().filter(u=>u.gate).length,through:has(w,7,2),over}});
ok('breaking the gate opens the way and does not end the fight',!r.shut&&r.left===0&&r.through&&!r.over,r);
r=await run(()=>{go();const w=units.filter(isPartyU)[0];turn(w);w.x=1;w.y=3;units.forEach(u=>{if(u!==w&&u.x===2&&u.y===3)u.x=11});
  const off=blockReason(w,'open_gate');w.x=2;w.y=3;const on=blockReason(w,'open_gate'),t=summonTiles(w,'open_gate').join();const s0=spent;summon(w,'open_gate',2,3);return{off,on,t,cost:spent-s0,shut:gateShut(),over}});
ok('the winch is walked onto and worked for 2 AP, and the gate swings open',/winch/i.test(r.off)&&r.on===''&&r.t==='2,3'&&r.cost===2&&!r.shut&&!r.over,r);
r=await run(()=>{go();const w=units.filter(isPartyU)[0];w.x=8;w.y=8;w.jump=2;const two=has(w,2,3);w.jump=1;return{two,one:has(w,2,3)}});
ok('the side path to the winch needs a Jump of 2',r.two&&!r.one,r);
r=await run(async()=>{go({swapSides:true});const L=units.filter(u=>u.gate),mine=units.filter(isPartyU),e=units.filter(u=>u.team==='E'&&!u.obj)[0];
  const info={team:L.map(l=>l.team).join(),noab:mine.every(u=>!u.ab.includes('open_gate'))};
  units.filter(u=>u.team==='E'&&!u.obj).forEach((u,i)=>{if(u!==e){u.x=i;u.y=12}});e.x=2;e.y=3;mine.forEach((u,i)=>{u.x=12+i;u.y=3});turn(e);window.ai=window.ai0;await aiStep(e);info.shut=gateShut();return info});
ok('defending: the gate is yours, and an attacking foe on the winch opens it',r.team==='P,P'&&r.noab&&!r.shut,r);
r=await run(async()=>{go({swapSides:true});const a=units.filter(u=>u.gate)[0],e=units.filter(u=>u.team==='E'&&!u.obj)[0];units.filter(isPartyU).forEach((u,i)=>{u.x=i*3;u.y=0});
  units.filter(u=>u.team==='E'&&!u.obj).forEach((u,i)=>{if(u!==e){u.x=i;u.y=12}});e.x=7;e.y=4;e.jump=1;turn(e);bonus=0;const h=a.hp;for(let i=0;i<3&&await aiStep(e);i++);checkEnd();return{hit:h-a.hp}});
ok('defending: a foe at the shut gate strikes it',r.hit>0,r);
r=await run(()=>{Battle.start({playerBuilds:[toBuild('warrior')],enemyBuilds:[toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});return{g:units.some(u=>u.gate),shut:gateShut()}});
ok('a map without a gate has none',!r.g&&!r.shut,r);
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
