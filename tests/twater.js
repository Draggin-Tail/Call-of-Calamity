// Water rules (design/water.md): wading, waist and under-water limits, fire, ice, lightning, no falls.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node twater.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e.stack).slice(0,300)));
await p.goto('http://localhost:8766/index.html');await p.waitForFunction(()=>window.GAME_CAMPAIGN&&window.BOSS,null,{timeout:20000});await p.waitForTimeout(800);
const run=(fn,a)=>p.evaluate(fn,a);
await run(()=>{window.realAI=ai;window.ai=async()=>{};window.FX=null;Math.random=()=>0.5;const t=c=>toBuild(c);
  Battle.start({map:'water_falls',playerBuilds:['warrior','archer','wizard','cleric'].map(t),enemyBuilds:['warrior','rogue'].map(t),hideOverlay:true});
  window.P=units.filter(u=>u.team==='P');window.E=units.filter(u=>u.team!=='P');
  window.put=(u,x,y)=>{u.x=x;u.y=y;u.iced=null};window.calm=()=>{[...P,...E].forEach(u=>{u.hp=u.max;u.st.burn=null;u.iced=null});ICE=new Map();put(P[0],0,6);put(P[1],9,6);put(P[2],0,7);put(P[3],9,7);put(E[0],0,3);put(E[1],9,3)};
  window.abil=(pred)=>Object.keys(GAME_DATA.abilities).find(k=>pred(GAME_DATA.abilities[k]));
  window.bolt=el=>abil(a=>a.k==='dmg'&&!a.area&&a.r>=3&&!a.ct&&!(a.triggers||[]).length&&(a.parts||[]).some(q=>q.element===el));
  window.cast=(u,a,v)=>{active=u;spent=0;bonus=0;u.mana=u.manaMax=999;resolveAct(u,a,v,{x:v.x,y:v.y})}});
await p.waitForTimeout(300);
let r=await run(()=>{calm();const w=P[0];put(w,4,9);const flat=[...reach(w,2).keys()];put(w,0,6);return{d:[[4,10],[2,5],[3,5],[4,5]].map(([x,y])=>wet(x,y)),cost:[wadeCost(4,10),wadeCost(2,5),wadeCost(3,5),wadeCost(4,5)],flat:flat.length}});
ok('three depths: knee deep costs 1 more to enter, chest and under 2 more',r.d.join()==='1,1,2,3'&&r.cost.join()==='1,1,2,2',r);
r=await run(()=>{calm();const w=P[0],f=E[0];put(w,3,5);put(f,4,5);const under=isBlocked(f,'ability'),move=isBlocked(f,'move');
  put(w,4,10);applyFx(w,{burn:[2,10]});const burns=!!w.st.burn;put(w,0,6);applyFx(w,{burn:[2,10]});put(w,4,10);douse(w);return{under,move,burns,out:!w.st.burn}});
ok('under water: no actions, still moves; water puts Burn out and keeps it out',r.under&&!r.move&&!r.burns&&r.out,r);
r=await run(()=>{const blow=(x,y)=>{calm();const w=P[0],f=E[0];put(w,x,y);put(f,x,y-1);w.hp=w.max=999;f.hp=f.max=999;active=w;hurt(w,f,100,LO.resolve(w,AB[w.attackId]),w.attackId);return 999-f.hp};
  const dry=blow(0,6),waist=blow(3,5);calm();const a=P[1],f=E[0];put(a,4,8);put(f,4,6);const shot=targets(a,a.attackId).includes(f);put(f,3,9);return{dry,chest:waist,shot}});
ok('chest deep, melee hits as hard as ever; a bow cannot reach someone under water',r.chest===r.dry&&r.chest>0&&!r.shot,r);
r=await run(()=>{calm();const wz=P[2],deep=E[0],shin=E[1],cold=bolt('cold'),fire=bolt('fire');put(wz,3,10);put(deep,4,5);put(shin,4,9);[deep,shin].forEach(u=>u.hp=u.max=999);
  cast(wz,cold,deep);cast(wz,cold,shin);const a={cold,fire,frozen:ICE.size,held:isBlocked(shin,'move'),acts:!isBlocked(shin,'ability'),trapped:isBlocked(deep,'ability')&&!!isBlocked(deep,'move')};
  const h=deep.hp;iceTurn(deep);a.drown=h-deep.hp;cast(wz,fire,shin);a.thawOne=!trapped(shin)&&trapped(deep);iceTurn(wz);a.after1=ICE.size;iceTurn(wz);a.after2=ICE.size;a.free=!isBlocked(deep,'move');return a});
ok('cold freezes: shallow units are held but act, the one under is trapped and drowns',r.frozen===2&&r.held&&r.acts&&r.trapped&&r.drown===150,r);
ok('fire thaws the unit it hits, and the ice lasts two of the caster\'s turns',r.thawOne&&r.after1===1&&r.after2===0&&r.free,r);
r=await run(()=>{calm();const wz=P[2],a=E[0],c=E[1],z=bolt('electric');put(wz,0,7);put(a,4,10);put(c,4,5);[a,c].forEach(u=>u.hp=u.max=999);cast(wz,z,a);return{z,direct:999-a.hp,far:999-c.hp}});
ok('lightning runs through the water to everyone in it',r.direct>0&&r.far>0,r);
r=await run(()=>{calm();const f=E[0];put(f,4,3);const into=pushPath(f,{x:4,y:2},2,'push');put(f,4,3);return{wet:into.steps.length,fall:into.fall}});
ok('no fall damage into water',r.wet>0&&r.fall===0,r);
r=await run(()=>{calm();const [x,y]=[...WATER].find(e=>e[1]===3)[0].split(',').map(Number),u=P[0];put(u,x,y);const mv=u.mv;u.mv=1;const n=reach(u).size;u.mv=mv;window.DEEP=[x,y];return{depth:wet(x,y),n}});
ok('however slow, a unit in deep water can still move a hex',r.depth===3&&r.n>0,r);
r=await run(async()=>{calm();const u=E[0];put(u,...DEEP);active=u;spent=0;bonus=0;over=false;busy=false;u.hasMovedThisTurn=false;const S=()=>shoreSteps(jumpOf(u)).get(u.x+','+u.y);const a=S();await realAI();return{a,b:S()}});
ok('a computer-run unit under water makes for the shore',r.b<r.a,r);
// every map with water: no wet hex is a trap for a unit with Jump 1, and a bank two levels up needs Jump 2
r=await run(()=>{const bad=[];let n=0;for(const [k,m] of Object.entries(GAME_DATA.maps)){if(!m.water)continue;n++;setMap(k);const S=shoreSteps(1);for(const c in m.water)if(!S.has(c))bad.push(k+' '+c)}return{n,bad:bad.slice(0,6)}});
ok('every water hex on every map has a way out with Jump 1',r.n>20&&!r.bad.length,r);
r=await run(()=>{const m=GAME_DATA.maps.leech_ford,keep=m.heights,sl=m.slopes;m.slopes=[];m.heights=keep.map((row,y)=>row.map((h,x)=>m.water[x+','+y]?h:2)); // sheer banks two up, no beaches
  setMap('leech_ford');const out=[shoreSteps(1).has('0,4'),shoreSteps(2).has('0,4')];m.heights=keep;m.slopes=sl;setMap('leech_ford');return out});
ok('jumping out of water follows the usual Jump limit',!r[0]&&r[1],r);
// jumping over water: two shin-or-deeper hexes crossed in one hop when that is cheaper than wading
r=await run(()=>{setMap('pl_village_c');units.length=0;const u=window.P[2];units.push(u);u.iced=null;u.mv=20;ICE=new Map();const out={};
  const find=(n)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(wet(x,y)||ROCKS.includes(x+','+y))continue;for(const l of TER.leaps(x,y,n,openWater))if(l.n===n+1&&!wet(l.x,l.y)&&!ROCKS.includes(l.x+','+l.y)&&Math.abs(ht(x,y)-ht(l.x,l.y))<=.5)return{x,y,l}}};
  const s=find(2);if(!s)return{found:false};u.x=s.x;u.y=s.y;const to=s.l.x+','+s.l.y;
  u.jump=1;const walk=reach(u).get(to);u.jump=4;const jump=reach(u).get(to);u.mv=3;const near=reach(u).has(to);
  u.jump=1;const far=reach(u).has(to);return{found:true,walk:walk&&walk.length,jump:jump&&jump.length,near,far}});
ok('a unit with the Jump for it hops the water to save movement; one without wades',r.found&&r.jump===1&&(!r.walk||r.walk>1)&&r.near&&!r.far,r);
// frozen rivers: ice level with the water from the start; fire thaws it and whoever stood there drops in, unhurt
r=await run(()=>{const t=c=>toBuild(c);Battle.start({map:'road_snow_b',playerBuilds:[t('wizard')],enemyBuilds:[t('warrior')],hideOverlay:true});
  const [wz,f]=units,keys=GAME_DATA.maps.road_snow_b.frozen,level=keys.every(k=>{const [x,y]=k.split(',').map(Number);return ht(x,y)===0&&ICE.has(k)&&!wet(x,y)});
  const [x,y]=keys[0].split(',').map(Number);f.x=x;f.y=y;f.iced=null;const hp=f.hp;for(let i=0;i<8;i++)iceTurn(wz);const lasts=ICE.has(keys[0]);
  const fire=Object.keys(GAME_DATA.abilities).find(k=>k==='fire');waterAct(wz,LO.resolve(wz,GAME_DATA.abilities[fire]),{x,y},[f]);
  return{n:keys.length,level,lasts,thawed:!ICE.has(keys[0]),depth:wet(x,y),unhurt:f.hp===hp,rest:ICE.size}});
ok('a frozen river starts iced and level, stays iced, and fire thaws it',r.n>5&&r.level&&r.lasts&&r.thawed&&r.depth===2&&r.unhurt&&r.rest>0,r);
r=await run(()=>{const bad=[];let n=0;for(const [k,m] of Object.entries(GAME_DATA.maps)){if(Object.values(m.props||{}).includes('w'))bad.push(k+' blocked water');for(const c of m.frozen||[]){n++;if(!((m.water||{})[c]>=1&&m.water[c]<=3))bad.push(k+' '+c+' no depth')}}return{n,bad:bad.slice(0,6)}});
ok('no blocked water is left, and every frozen hex has a depth under it',r.n>20&&!r.bad.length,r);
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS')})();
