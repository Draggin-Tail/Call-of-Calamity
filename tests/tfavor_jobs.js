// Favor jobs (design/faction_favor_fights.md, phase 4): every written job validates, launches in the real engine, and can be won its own way.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfavor_jobs.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;window.J=GAME_FAVOR_JOBS;Math.random=()=>0.5;
  window.launch=(job,party)=>{const s=J.build(job,5);Battle.start({playerBuilds:(party||['warrior','cleric','rogue','archer','squire','scout']).slice(0,s.partyLimit||99).map(c=>Object.assign(toBuild(c),{level:5})),enemyBuilds:s.enemyBuilds.map(e=>Object.assign(toBuild(e.primary),{level:e.level,name:e.name})),map:s.map,objective:s.objective,extras:s.extras,positions:s.positions,swapSides:s.swapSides,firstStrike:s.firstStrike,hideOverlay:true});
    units.forEach(u=>{if(!u.guest&&!u.obj){u.hp=u.max=100}});return s};
  window.partyU=()=>units.filter(u=>u.baseTeam==='P'&&!u.guest&&!u.obj);window.foesU=()=>units.filter(u=>u.baseTeam==='E'&&!u.obj);
  window.newRound=()=>{if(OBJ&&(OBJ.type==='hold'||OBJ.type==='hold2'))holdTick();spawnTick()};
});
const run=(fn,a)=>p.evaluate(fn,a);

const FACS=['crown','synod','syndicate','broken_banner','realm'];
let r;
for(const F of FACS){
r=await run(F=>({n:J.list(F).length,val:J.validate(GAME_DATA).filter(m=>m.startsWith(F+'/')),ids:new Set(J.list(F).map(j=>j.id)).size,kinds:new Set(J.list(F).map(j=>j.kind)).size,shrine:J.list(F).some(j=>j.kind==='shrine')}),F);
ok(F+': at least twelve jobs, each its own id and kind, one of them a shrine, no data complaints',r.n>=12&&r.ids===r.n&&r.kinds===r.n&&r.shrine&&!r.val.length,r);
r=await run(F=>{let last=null,again=0;const seen=new Set();let s=7;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};for(let i=0;i<300;i++){const j=J.pick(F,rnd,last);if(j.id===last)again++;seen.add(j.id);last=j.id}return{again,seen:seen.size,n:J.list(F).length}},F);
ok(F+': picks never repeat the last job and reach every job',r.again===0&&r.seen===r.n,r);
const ids=await run(F=>J.list(F).map(j=>j.id),F);
for(const id of ids){
  r=await run(([F,id])=>{const job=J.get(F,id),s=launch(job);const o=OBJ,X=job.extras||{};
    return{foes:foesU().length,want:job.foes.reduce((n,e)=>n+(e.n||1),0),guests:units.filter(u=>u.guest).length,wg:(X.guests||[]).length,objs:units.filter(u=>u.obj).length,wo:(X.objects||[]).length,packs:PACKS.length,wp:(X.packs||[]).length,
      type:o?o.type:'rout',wt:job.objective?job.objective.type:'rout',txt:o?objText():'',onRock:units.some(u=>u.hp>0&&ROCKS.includes(u.x+','+u.y)),
      pos:job.positions?partyU().every(u=>job.positions.P.some(t=>t[0]===u.x&&t[1]===u.y)):true,
      fs:job.firstStrike?(job.firstStrike==='P'?partyU().every(u=>u.meter>=CR.turn.meterThreshold):foesU().every(u=>u.meter>=CR.turn.meterThreshold)):true}},[F,id]);
  ok(F+'/'+id+': launches with its foes, guests, objects, items, objective and starts',r.foes===r.want&&r.guests===r.wg&&r.objs===r.wo&&r.packs===r.wp&&r.type===r.wt&&!r.onRock&&r.pos&&r.fs&&(r.type==='rout'||r.txt.length>5),r);
  // won its own way, by objective type; and not won early
  r=await run(([F,id])=>{const job=J.get(F,id);launch(job);const t=job.objective?job.objective.type:'rout',kill=l=>l.forEach(f=>{f.hp=0;f.dead=true});let early=false,why='';const ps=partyU(),X=job.extras||{};
    const step=()=>{checkEnd();if(over)early=true};
    if(t==='escort'){step();const g=units.find(u=>u.guest);g.x=OBJ.tiles[0][0];g.y=OBJ.tiles[0][1];checkEnd()}
    else if(t==='hold'){foesU().forEach(f=>{f.x=0;f.y=0});const z=OBJ.tiles;ps.forEach((u,i)=>{u.x=z[i%z.length][0];u.y=z[i%z.length][1]});for(let i=2;i<=OBJ.turns+1;i++){PT=i*NP+1;newRound();if(i<OBJ.turns+1)step()}checkEnd()}
    else if(t==='rout'){kill(foesU());checkEnd()}
    else if(t==='edge'){const T=OBJ.tiles,n=OBJ.count;for(let i=0;i<n-1;i++){ps[i].x=T[i][0];ps[i].y=T[i][1]}step();ps[n-1].x=T[n-1][0];ps[n-1].y=T[n-1][1];checkEnd()}
    else if(t==='work'){const o=units.find(u=>u.obj&&u.work);step();o.work.done=o.work.times;if(OBJ.clear){step();kill(foesU())}checkEnd()}
    else if(t==='survive'){foesU().forEach(f=>{f.x=0;f.y=0});units.filter(u=>u.obj).forEach(u=>{u.hp=Math.max(u.hp,1)});step();PT=(OBJ.turns+1)*NP+1;checkEnd()}
    else if(t==='hold2'){foesU().forEach(f=>{f.x=0;f.y=0});const z=OBJ.zs;ps[0].x=z[0].tiles[0][0];ps[0].y=z[0].tiles[0][1];ps[1].x=z[1].tiles[0][0];ps[1].y=z[1].tiles[0][1];for(let i=2;i<=OBJ.turns+1;i++){PT=i*NP+1;newRound();if(i<OBJ.turns+1)step()}checkEnd()}
    else if(t==='destroy'){const tg=units.filter(u=>u.obj&&u.tag==='target');tg.slice(0,-1).forEach(u=>{u.hp=0});step();tg[tg.length-1].hp=0;checkEnd()}
    else if(t==='deliver'){step();if(job.swapSides){kill(foesU());step()}const n=OBJ.count;for(let i=0;i<n;i++){if(i===n-1&&n>1)step();const u=ps[i];u.carrying={name:'item'};u.x=OBJ.tiles[i%OBJ.tiles.length][0];u.y=OBJ.tiles[i%OBJ.tiles.length][1];if(i<n-1)checkEnd()}checkEnd()}
    else if(t==='alive'){const L=units.find(u=>u.prey);const o=foesU().filter(u=>u!==L);L.hp=Math.round(L.max*0.2);step();kill(o);checkEnd()}
    else if(t==='evacuate'){const gs=units.filter(u=>u.guest);const T=OBJ.tiles;for(let i=0;i<OBJ.need-1;i++){gs[i].x=T[i%T.length][0];gs[i].y=T[i%T.length][1]}step();const k=OBJ.need-1;gs[k].x=T[k%T.length][0];gs[k].y=T[k%T.length][1];checkEnd()}
    else why='no script for '+t;
    return{early,won:over&&Battle.last.won,t,why}},[F,id]);
  ok(F+'/'+id+': can be won its own way, and not before',r.won===true&&!r.early&&!r.why,r);
}}

// The realm takes the colour of its owner and sends you abroad
r=await run(()=>{const out={},fl=Object.keys(J.flavours);fl.forEach(f=>{const pool=J.list('realm').filter(j=>!j.flavours||j.flavours.includes(f));let last=null,again=0,seen=new Set(),s=5;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};for(let i=0;i<400;i++){const j=J.pick('realm',rnd,last,f);if(j.id===last)again++;seen.add(j.id);last=j.id}
  out[f]={pool:pool.length,seen:seen.size,again,own:J.pick('realm',()=>0,null,f)&&pool.filter(j=>j.flavours).map(j=>j.id).join()}});
  const t=J.build(J.get('realm','champion_duel'),5,'synod');const u=J.build(J.get('realm','champion_duel'),5,'syndicate');
  return{out,names:/Ascendancy/.test(t.text)&&/the Archon/.test(t.text)&&/Ledger Concord/.test(u.text)&&!/\{/.test(t.text+t.win+t.lose),limit:t.partyLimit,foe:t.enemyBuilds.length,lv:t.enemyBuilds[0].level,
  abroad:J.list('realm').filter(j=>j.areas.some(a=>!J.HUMAN_AREAS.includes(a))).map(j=>j.areas[0]).sort().join(),humanOnly:J.list('realm').filter(j=>j.areas.every(a=>J.HUMAN_AREAS.includes(a))).length}});
const okF=Object.values(r.out).every(o=>o.pool>=12&&o.seen===o.pool&&o.again===0);
ok('realm: each owner has a pool of twelve or more, picked at random without repeats, with its own exclusive jobs',okF&&r.out.crown.own==='survey'&&r.out.syndicate.own==='audit'&&r.out.synod.own==='ward_stone'&&r.out.broken_banner.own==='standard'&&r.out.hearthwatch.own==='shelter',r.out);
ok('realm: the words take the owner\'s name and ruler; the duel is one against one and its foe is a level up; five lands abroad are used',r.names&&r.limit===1&&r.foe===1&&r.lv===6&&r.abroad==='dwarven_holds,elven_realms,goblin_fens,iceflow,orc_lands'&&r.humanOnly>=10,r);

// Engine pieces added with the jobs
r=await run(()=>{launch(J.get('synod','evacuate_village'));const gs=units.filter(u=>u.guest),T=OBJ.tiles;const t0=objText();
  gs[0].x=T[0][0];gs[0].y=T[0][1];checkEnd();const one={saved:SAVED,gone:gs[0].hp<=0&&gs[0].saved,stillOn:!over};
  gs[1].hp=0;gs[2].hp=0;corpses.length=0;checkEnd();const two=!over; // two lost, four still can be saved
  gs[3].hp=0;checkEnd();return{t0,one,two,over,won:over&&Battle.last.won}});
ok('evacuate: a saved guest leaves the board and counts; losing three of six ends it as a loss, two does not',r.one.saved===1&&r.one.gone&&r.one.stillOn&&r.two&&r.over&&!r.won&&/0\/4|\/4/.test(r.t0),r);
r=await run(()=>{launch(J.get('crown','beacon'));const b=units.find(u=>u.obj==='beacon'),u=partyU()[0];u.x=b.x;u.y=b.y+1;u.hp=100;const out=[];
  const ws=()=>{turn_(u);const before=b.work.done;if(typeof workNear==='function'&&!workNear(u,2).length){out.push('blocked');return}resolveWork(u,AB.work_2,b.x,b.y);out.push(b.work.done-before)};
  window.turn_=x=>{active=x;spent=0;bonus=20};ws();ws();PT=1+NP;ws(); // two tries in round 1, one in round 2
  return{out,done:b.work.done}});
ok('a paced work object takes one working a round, however many units are by it',r.done===2&&r.out.join()==='1,blocked,1',r);
r=await run(()=>{launch(J.get('crown','wayside_shrine'));const sh=units.find(u=>u.obj==='shrine'),c=[];for(const rd of [2,3,4,5,6,7]){PT=(rd-1)*NP+1;newRound();c.push(units.filter(u=>u.spawned).length)}
  const d=c.map((v,i)=>v-(c[i-1]||0));return{c,d,shrineSide:sh.baseTeam||sh.team}});
ok('the shrine job: the dead rise faster as the rounds pass',r.d[0]>=1&&r.d[5]>r.d[0]&&r.d.every((v,i)=>!i||v>=r.d[i-1]),r);
r=await run(()=>{launch(J.get('crown','wayside_shrine'));const sh=units.find(u=>u.obj==='shrine');const f=foesU()[0];f.x=sh.x+1;f.y=sh.y;sh.hp=1;return{team:sh.baseTeam,keep:sh.keep}});
ok('the shrine is on the party side, so the dead strike it, and its loss ends the job',r.team==='P'&&r.keep,r);
r=await run(()=>{launch(J.get('crown','wayside_shrine'));units.find(u=>u.obj==='shrine').hp=0;checkEnd();return{over,won:over&&Battle.last.won}});
ok('the shrine falling loses the job',r.over&&!r.won,r);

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
