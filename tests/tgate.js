// The siege gate and winch (design/siege_maps.md) on the Crown Gate. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tgate.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.ai0=window.ai;window.ai=async()=>{};window.CR=GAME_DATA.combatRules;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
  window.go=o=>{const mk=x=>toBuild(x);Battle.start(Object.assign({playerBuilds:['warrior','archer'].map(mk),enemyBuilds:['warrior','archer'].map(mk),map:'sg_crown_keep_1',hideOverlay:true},o||{}))};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.hasMovedThisTurn=false;u.team=u.baseTeam};
  window.has=(u,x,y)=>reach(u,30).has(x+','+y);
  // places on the leaning board, by column and row: the lane runs down columns 6 and 7, its doors on row 4
  window.Q=(q,y)=>GAME_CITY.lean('sg_crown_keep_1',[q,y]);window.put=(u,q,y)=>{[u.x,u.y]=Q(q,y)};window.hasQ=(u,q,y)=>has(u,...Q(q,y));window.str=l=>l.map(t=>t+'').join(' ');
});
const run=fn=>p.evaluate(fn);

let r=await run(()=>{go();const L=units.filter(u=>u.gate),mine=units.filter(isPartyU),f=units.filter(u=>u.team==='E'&&!u.obj),w=mine[0];put(w,6,5);w.jump=1;put(f[0],6,3);f[0].jump=1;
  return{n:L.length,team:L.map(l=>l.team).join(),at:L.map(l=>l.x+','+l.y).join(' ')===str([Q(6,4),Q(7,4)]),hp:L[0].max,shut:gateShut(),mine:hasQ(w,6,4)||hasQ(w,6,3),theirs:hasQ(f[0],6,4)||hasQ(f[0],6,5),
    ab:mine.every(u=>u.ab.includes('open_gate')),foeab:f.some(u=>u.ab.includes('open_gate'))}});
ok('attacking: two shut gate leaves of the defender, barring both sides; the party can work a winch',r.n===2&&r.team==='E,E'&&r.at&&r.shut&&!r.mine&&!r.theirs&&r.ab&&!r.foeab,r);
r=await run(async()=>{go();const [a,b2]=units.filter(u=>u.gate),w=units.filter(isPartyU)[0];put(w,6,5);turn(w);const h0=a.hp;await act(w,w.attackId,a);const one=h0-a.hp;checkEnd();const same=a.hp===b2.hp;
  turn(w);await act(w,w.attackId,b2);checkEnd();return{one,same,two:h0-a.hp,shut:gateShut()}});
ok('a blow on either leaf comes off the one pool',r.one>0&&r.same&&r.two>r.one&&r.shut,r);
r=await run(()=>{go();const [a]=units.filter(u=>u.gate),w=units.filter(isPartyU)[0];a.hp=0;checkEnd();put(w,6,5);w.jump=1;return{shut:gateShut(),left:alive().filter(u=>u.gate).length,through:hasQ(w,6,3),over}});
ok('breaking the gate opens the way and does not end the fight',!r.shut&&r.left===0&&r.through&&!r.over,r);
r=await run(()=>{go();const w=units.filter(isPartyU)[0];turn(w);put(w,6,5);
  const off=blockReason(w,'open_gate');put(w,2,3);const top=blockReason(w,'open_gate'),step=ht(w.x,w.y),stand=hasQ(w,3,3);put(w,3,3);const lev=ht(w.x,w.y),climb=TER.stepCost?hasQ(w,2,3):true,on=blockReason(w,'open_gate'),t=summonTiles(w,'open_gate').join()===Q(2,3)+'';const s0=spent;summon(w,'open_gate',...Q(2,3));return{off,top,rise:step-lev,stand,climb,on,t,cost:spent-s0,shut:gateShut(),over}});
ok('the winch is worked for 2 AP from beside it at its own height, not from on top; it is a half step up to stand on, and the gate swings open',/winch/i.test(r.off)&&/winch/i.test(r.top)&&r.rise===.5&&r.stand&&r.climb&&r.on===''&&r.t&&r.cost===2&&!r.shut&&!r.over,r);
r=await run(()=>{go();const w=units.filter(isPartyU)[0];put(w,6,7);w.jump=2;const two=hasQ(w,2,3);w.jump=1;return{two,one:hasQ(w,2,3)}});
ok('the side path to the winch needs a Jump of 2',r.two&&!r.one,r);
r=await run(async()=>{go({swapSides:true});const L=units.filter(u=>u.gate),mine=units.filter(isPartyU),e=units.filter(u=>u.team==='E'&&!u.obj)[0];
  const info={team:L.map(l=>l.team).join(),noab:mine.every(u=>!u.ab.includes('open_gate'))};
  units.filter(u=>u.team==='E'&&!u.obj).forEach((u,i)=>{if(u!==e)put(u,3+i,12)});put(e,3,3);mine.forEach((u,i)=>put(u,10+i,3));turn(e);window.ai=window.ai0;await aiStep(e);info.shut=gateShut();return info});
ok('defending: the gate is yours, and an attacking foe beside the winch opens it',r.team==='P,P'&&r.noab&&!r.shut,r);
r=await run(async()=>{go({swapSides:true});const a=units.filter(u=>u.gate)[0],e=units.filter(u=>u.team==='E'&&!u.obj)[0];units.filter(isPartyU).forEach((u,i)=>{put(u,3+i*3,1)});
  units.filter(u=>u.team==='E'&&!u.obj).forEach((u,i)=>{if(u!==e)put(u,3+i,12)});put(e,6,5);e.jump=1;turn(e);bonus=0;const h=a.hp;for(let i=0;i<3&&await aiStep(e);i++);checkEnd();return{hit:h-a.hp}});
ok('defending: a foe at the shut gate strikes it',r.hit>0,r);
r=await run(()=>{go();const w=units[0],f=units.filter(u=>u.team==='E'&&!u.obj)[0],o={};units.filter(u=>u.gate||u===w||u===f||put(u,3,12)).length;for(const u of units)if(!u.gate&&u!==w&&u!==f){u.x=0;u.y=0}turn(w);
  const land=(q,y,q2,y2,shut)=>{put(w,q,y);put(f,q2,y2);GATE.open=!shut;return['shield_charge','reaving_charge','zealous_charge'].map(a=>+LO.nw.canLand(w,a,f)).join('')};
  o.shut=land(6,5,6,2,true);o.back=land(6,2,6,5,true);o.own=land(6,8,6,5,true);
  const line=(q,y,q2,y2)=>{put(w,q,y);const [x,yy]=Q(q2,y2),n=dist(w,{x,y:yy}),c=[];for(let i=1;i<=n;i++)c.push({x:Q(q+(q2-q)*i/n,y+(y2-y)*i/n)[0],y:y+(y2-y)*i/n});return LO.nw.rushCut(w,c,(a,b)=>!at(a,b))};GATE.open=false;put(f,3,12);const c=line(6,7,6,2);o.cut=c&&[c.n,c.by.n];return o});
ok('a shut gate stops charges from both sides, and none on one side of it',r.shut==='000'&&r.back==='000'&&r.own==='111'&&r.cut&&/gate/.test(r.cut[1]),r);
r=await run(()=>{Battle.start({playerBuilds:[toBuild('warrior')],enemyBuilds:[toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});return{g:units.some(u=>u.gate),shut:gateShut()}});
ok('a map without a gate has none',!r.g&&!r.shut,r);
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
