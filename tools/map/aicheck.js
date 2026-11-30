// AI spot-check on given maps: 6 enemies (melee, archers, a wizard, a jump-2 rogue) against 6 idle player units that only end their turns.
// Reports per map (and with swapSides): rounds played, the ranged enemies' (archers', wizard's) average height over the nearest foe and highest tile, how far each enemy got, the heights they stood on, wall tops used, attacks made, page errors.
// node aicheck.js <id> [<id> ...]   (the game served on port 8766)
const {chromium}=require('playwright');
(async()=>{const ids=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:'+(process.env.PORT||8766)+'/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const s=[...document.querySelectorAll('button')].find(x=>/Skirmish/.test(x.innerText));if(s)s.click();const A=GAME_DATA.combatRules.ai;A.thinkDelayMs=0;A.moveStepMs=0});
for(const id of ids)for(const swap of [false,true]){
 const r=await p.evaluate(async([id,swap])=>{
  const E=[{primary:'warrior'},{primary:'archer'},{primary:'wizard'},{primary:'rogue'},{primary:'squire'},{primary:'archer'}];
  const P=[{primary:'squire'},{primary:'squire'},{primary:'squire'},{primary:'squire'},{primary:'squire'},{primary:'squire'}];
  window.Battle.start({map:id,swapSides:swap,playerBuilds:P,enemyBuilds:E});
  const m=GAME_DATA.maps[id],pr=m.props||{};const sleep=t=>new Promise(r=>setTimeout(r,t));
  const en=()=>units.filter(u=>u.baseTeam==='E');const start=en().map(u=>({x:u.x,y:u.y}));const hs=new Set(),wallTops=new Set();let rUp=0,rN=0,rTop=0;const RI=[1,2,5]; // the two archers and the wizard
  const t0=Date.now();
  while(!over&&Date.now()-t0<60000&&PT<42){await sleep(20);if(busy)continue;if(active&&active.baseTeam==='P'){try{endTurn()}catch(e){return {err:String(e)}}}
   for(const u of en()){if(u.hp>0){hs.add(ht(u.x,u.y));if(pr[u.x+','+u.y]==='h')wallTops.add(u.n)}}
   const ps=units.filter(v=>v.baseTeam==='P'&&v.hp>0);if(ps.length)for(const i of RI){const u=en()[i];if(!u||u.hp<=0)continue;const n=ps.reduce((a,v)=>dist(v,u)<dist(a,u)?v:a);rUp+=ht(u.x,u.y)-ht(n.x,n.y);rN++;rTop=Math.max(rTop,ht(u.x,u.y))}}
  const end=en();const moved=end.map((u,i)=>dist(u,start[i]));
  const pDown=units.filter(u=>u.baseTeam==='P'&&u.hp<=0).length;
  return {rounds:PT,moved:moved.join(','),heights:[...hs].sort((a,b)=>a-b).join(','),wallTops:[...wallTops].join('|'),hurtP:units.filter(u=>u.baseTeam==='P'&&u.hp<u.max).length,pDown,over,rangedUp:rN?+(rUp/rN).toFixed(2):0,rangedTop:rTop};
 },[id,swap]);
 console.log((id+(swap?' (swapped)':'')).padEnd(40),JSON.stringify(r));}
console.log('page errors:',errs.length?errs.slice(0,4):'none');await b.close()})().catch(e=>{console.log('ERR',e.message.split('\n')[0]);process.exit(1)});
