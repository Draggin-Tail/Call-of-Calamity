// Favor jobs (design/faction_favor_fights.md, phase 4): every written job validates, launches in the real engine, and can be won its own way.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfavor_jobs.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;window.J=GAME_FAVOR_JOBS;Math.random=()=>0.5;
  window.launch=(job,party)=>{const s=J.build(job,5);Battle.start({playerBuilds:(party||['warrior','cleric','rogue','archer','squire','scout']).map(c=>Object.assign(toBuild(c),{level:5})),enemyBuilds:s.enemyBuilds.map(e=>Object.assign(toBuild(e.primary),{level:e.level,name:e.name})),map:s.map,objective:s.objective,extras:s.extras,positions:s.positions,swapSides:s.swapSides,firstStrike:s.firstStrike,hideOverlay:true});
    units.forEach(u=>{if(!u.guest&&!u.obj){u.hp=u.max=100}});return s};
  window.partyU=()=>units.filter(u=>u.baseTeam==='P'&&!u.guest&&!u.obj);window.foesU=()=>units.filter(u=>u.baseTeam==='E'&&!u.obj);
  window.newRound=()=>{if(OBJ&&(OBJ.type==='hold'||OBJ.type==='hold2'))holdTick();spawnTick()};
});
const run=(fn,a)=>p.evaluate(fn,a);

let r=await run(()=>({n:J.list('crown').length,val:J.validate(GAME_DATA),ids:new Set(J.list('crown').map(j=>j.id)).size,kinds:new Set(J.list('crown').map(j=>j.kind)).size}));
ok('Crown has at least twelve jobs, each its own id and kind, with no data complaints',r.n>=12&&r.ids===r.n&&r.kinds===r.n&&!r.val.length,r);
r=await run(()=>{const seen=new Set();let last=null,again=0;for(let i=0;i<200;i++){const j=J.pick('crown',Math.random.bind(Math),last);if(j.id===last)again++;seen.add(j.id);last=j.id;Math.random=(()=>{let s=i*7919+13;return()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}})()}Math.random=()=>0.5;return{again,seen:seen.size,n:J.list('crown').length}});
ok('picks never repeat the last job and reach every job over time',r.again===0&&r.seen===r.n,r);

const ids=await run(()=>J.list('crown').map(j=>j.id));
for(const id of ids){
  r=await run(id=>{const job=J.get('crown',id),s=launch(job);const o=OBJ,es=foesU(),want=job.foes.reduce((n,e)=>n+(e.n||1),0);
    const X=job.extras||{};
    return{foes:es.length,want,guests:units.filter(u=>u.guest).length,wg:(X.guests||[]).length,objs:units.filter(u=>u.obj).length,wo:(X.objects||[]).length,packs:PACKS.length,wp:(X.packs||[]).length,
      type:o?o.type:'rout',wt:job.objective?job.objective.type:'rout',txt:o?objText():'',onRock:units.some(u=>!u.dead&&ROCKS.includes(u.x+','+u.y)),
      pos:job.positions?partyU().every(u=>job.positions.P.some(t=>t[0]===u.x&&t[1]===u.y)):true,
      fs:job.firstStrike?(job.firstStrike==='P'?partyU().every(u=>u.meter>=CR.turn.meterThreshold):foesU().every(u=>u.meter>=CR.turn.meterThreshold)):true}},id);
  ok(id+': launches with its foes, guests, objects, items, objective and starts',r.foes===r.want&&r.guests===r.wg&&r.objs===r.wo&&r.packs===r.wp&&r.type===r.wt&&!r.onRock&&r.pos&&r.fs&&(r.type==='rout'||r.txt.length>5),r);
}

// Each job won its own way
const win=async(id,fn)=>{const r=await run(fn,id);ok(id+': can be won its own way',r.won===true&&!r.early,r)};
await win('toll_wagon',id=>{const job=J.get('crown',id);launch(job);const g=units.find(u=>u.guest);checkEnd();const early=over;g.x=10;g.y=5;checkEnd();return{early,won:over&&Battle.last.won}});
await win('hold_gate',id=>{launch(J.get('crown',id));const z=OBJ.tiles;foesU().forEach(f=>{f.x=0;f.y=0});partyU().forEach((u,i)=>{u.x=z[i%z.length][0];u.y=z[i%z.length][1]});let early=false;
  for(let i=2;i<=5;i++){PT=i*NP+1;newRound();if(i<5){checkEnd();early=early||over}}checkEnd();return{early,won:over&&Battle.last.won}});
await win('road_ambush',id=>{launch(J.get('crown',id));const first=partyU().every(u=>u.meter>=CR.turn.meterThreshold)&&foesU().every(u=>u.meter===0);foesU().forEach(f=>{f.hp=0;f.dead=true});checkEnd();return{early:!first,won:over&&Battle.last.won}});
await win('trapped_on_road',id=>{launch(J.get('crown',id));const first=foesU().every(u=>u.meter>=CR.turn.meterThreshold);const ps=partyU(),T=OBJ.tiles;for(let i=0;i<3;i++){ps[i].x=T[i][0];ps[i].y=T[i][1]}checkEnd();const early=over||!first;ps[3].x=T[3][0];ps[3].y=T[3][1];checkEnd();return{early,won:over&&Battle.last.won}});
await win('free_patrol',id=>{launch(J.get('crown',id));const c=units.find(u=>u.obj==='cage');checkEnd();let early=over;c.work.done=1;checkEnd();early=early||over;foesU().forEach(f=>{f.hp=0;f.dead=true});checkEnd();return{early,won:over&&Battle.last.won}});
await win('surveyor',id=>{launch(J.get('crown',id));foesU().forEach(f=>{f.x=0;f.y=0});checkEnd();const early=over;PT=7*NP+1;checkEnd();return{early,won:over&&Battle.last.won,round:ROUND()}});
await win('relieve_garrison',id=>{launch(J.get('crown',id));checkEnd();const early=over;const sp=[];for(let rd=2;rd<=6;rd++){PT=(rd-1)*NP+1;newRound();sp.push(units.filter(u=>u.spawned).length)}const onTop=units.filter(u=>u.spawned).every(u=>u.y===0);
  PT=8*NP+1;checkEnd();return{early:early||!onTop||!(sp[3]>sp[0]),won:over&&Battle.last.won,sp}});
await win('two_bridgeheads',id=>{launch(J.get('crown',id));foesU().forEach(f=>{f.x=0;f.y=0});const ps=partyU(),z=OBJ.zs;ps[0].x=z[0].tiles[0][0];ps[0].y=z[0].tiles[0][1];ps[1].x=z[1].tiles[0][0];ps[1].y=z[1].tiles[0][1];
  for(let i=2;i<=4;i++){PT=i*NP+1;newRound();if(i<4)checkEnd()}const early=false;checkEnd();return{early,won:over&&Battle.last.won}});
await win('false_toll_bars',id=>{launch(J.get('crown',id));const t=units.filter(u=>u.obj&&u.tag==='target');t.slice(0,2).forEach(u=>{u.hp=0});checkEnd();const early=over;t[2].hp=0;checkEnd();return{early,n:t.length,won:over&&Battle.last.won}});
await win('levy_chest',id=>{launch(J.get('crown',id));checkEnd();const early=over;const u=partyU()[0];u.carrying={name:'Levy chest'};u.x=OBJ.tiles[0][0];u.y=OBJ.tiles[0][1];checkEnd();return{early,won:over&&Battle.last.won,packs:PACKS.length}});
await win('deserter_alive',id=>{launch(J.get('crown',id));const L=units.find(u=>u.prey);const others=foesU().filter(u=>u!==L);L.hp=Math.round(L.max*0.2);checkEnd();const early=over;others.forEach(f=>{f.hp=0;f.dead=true});checkEnd();return{early,named:/Vane/.test(objText())||/Vane/.test(L.n),won:over&&Battle.last.won}});
await win('ledger_behind_lines',id=>{const job=J.get('crown',id);launch(job);const ps=partyU();const topSide=ps.every(u=>u.y<=1);foesU().forEach(f=>{f.hp=0;f.dead=true});checkEnd();const early=over||!topSide; // wiping the camp out does not win
  const u=ps[0];u.carrying={name:'ledger'};u.x=OBJ.tiles[0][0];u.y=OBJ.tiles[0][1];checkEnd();const sp0=units.filter(x=>x.spawned).length;return{early,won:over&&Battle.last.won,sp0}});
await win('beacon',id=>{launch(J.get('crown',id));checkEnd();const early=over;const b=units.find(u=>u.obj==='beacon');b.work.done=3;checkEnd();return{early,won:over&&Battle.last.won}});

// Losses
r=await run(()=>{launch(J.get('crown','toll_wagon'));const g=units.find(u=>u.guest);g.hp=0;corpses.length=0;checkEnd();return{over,won:over&&Battle.last.won}});
ok('toll_wagon: losing the clerk loses the job',r.over&&!r.won,r);
r=await run(()=>{launch(J.get('crown','beacon'));units.find(u=>u.obj==='beacon').hp=0;checkEnd();return{over,won:over&&Battle.last.won}});
ok('beacon: losing the beacon loses the job',r.over&&!r.won,r);
r=await run(()=>{launch(J.get('crown','deserter_alive'));const L=units.find(u=>u.prey);L.hp=0;L.dead=true;checkEnd();return{over,won:over&&Battle.last.won}});
ok('deserter_alive: the captain dying loses the job',r.over&&!r.won,r);
r=await run(()=>{launch(J.get('crown','ledger_behind_lines'));partyU().forEach(u=>{u.hp=0;u.dead=true});checkEnd();return{over,won:over&&Battle.last.won}});
ok('behind the lines: the party falling loses the job',r.over&&!r.won,r);
ok('no page errors',errs.length===0,errs);
await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
