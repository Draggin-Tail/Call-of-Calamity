// Favor-fight engine (design/faction_favor_fights.md, phase 3): spawning, take alive, start positions and first strike, edge and two-zone objectives.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfavor_engine3.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.fsetup=(mine,theirs,opts)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start(Object.assign({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true},opts||{}));
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();HZ=null;
    units.forEach(u=>{if(!u.guest&&!u.obj){u.hp=u.max=100;u.mana=u.manaMax=99}})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  // Move play on to the next round start by calling the real round hook.
  window.newRound=()=>{if(OBJ&&(OBJ.type==='hold'||OBJ.type==='hold2'))holdTick();spawnTick()};
  Math.random=()=>0.5;
});
const run=(fn,a)=>p.evaluate(fn,a);

// Spawner
let r=await run(()=>{fsetup(['warrior','cleric'],['warrior','warrior'],{objective:{type:'survive',turns:20},extras:{spawns:[{from:2,every:1,count:1,ramp:1,kinds:['warrior'],say:'The alarm sounds!'}]}});
  const n0=units.filter(u=>u.baseTeam==='E').length;
  // PT carries the round: round 2 means PT-1 = NP
  const out=[];for(const pt of [2,3,4]){PT=pt*NP+1;newRound();out.push(units.filter(u=>u.baseTeam==='E'&&u.spawned).length)}
  const sp=units.filter(u=>u.spawned);return{n0,out,edge:sp.every(u=>u.x===0||u.y===0||u.x===W-1||u.y===H-1),ids:new Set(sp.map(u=>u.x+','+u.y)).size===sp.length}});
ok('spawns arrive on schedule, growing each period, all on free edge tiles',r.out[0]>=1&&r.out[1]>r.out[0]&&r.out[2]>r.out[1]&&r.edge&&r.ids,r);
r=await run(()=>{fsetup(['warrior'],['warrior'],{objective:{type:'survive',turns:20},extras:{spawns:[{from:3,every:2,count:2,until:5,kinds:['warrior']}]}});
  const cnt=()=>units.filter(u=>u.spawned).length,seq=[];for(const rd of [2,3,4,5,6]){PT=(rd-1)*NP+1;newRound();seq.push(cnt())}return seq});
ok('spawns honor from, every and until',r.join()==='0,2,2,4,4',r);
r=await run(()=>{fsetup(['warrior'],['warrior']);PT=2*NP+1;newRound();return units.filter(u=>u.spawned).length});
ok('a fight with no spawn list never spawns',r===0,r);

// Take alive
const alive=(prey,others,hpPct)=>run(([pr,ot,hp])=>{fsetup(['warrior'],['warrior'].concat(ot?['warrior']:[]),{objective:{type:'alive',pct:0.3}});
  const es=units.filter(u=>u.baseTeam==='E');const L=units.find(u=>u.prey);L.hp=Math.round(L.max*hp);if(ot)es.filter(u=>u!==L).forEach(u=>{u.hp=0;u.dead=true});
  if(pr){L.hp=0}checkEnd();return{prey:!!L,over,won:over&&Battle.last.won,txt:objText()}},[prey,others,hpPct]);
let a=await alive(false,false,0.5);ok('take alive: not won while the prey is above the line',a.prey&&!a.over,a);
a=await alive(false,false,0.2);ok('take alive: won when the prey stands below the line and none are left beside',a.won,a);
a=await alive(true,false,0.2);ok('take alive: lost when the prey dies',a.over&&!a.won,a);
r=await run(()=>{fsetup(['warrior'],['warrior','warrior'],{objective:{type:'alive'}});const L=units.find(u=>u.prey);L.hp=1;checkEnd();return{over}});
ok('take alive: not won while other foes still stand',!r.over,r);

// Positions and first strike
r=await run(()=>{fsetup(['warrior'],['warrior'],{positions:{P:[[0,0]],E:[[5,5]]}});const [w,f]=units.filter(u=>!u.obj);return[w.x,w.y,f.x,f.y]});
ok('start positions override the map spawns',r.join()==='0,0,5,5',r);
r=await run(()=>{fsetup(['warrior'],['warrior'],{firstStrike:'P'});const T=CR.turn.meterThreshold;const w=units.find(u=>u.baseTeam==='P'),f=units.find(u=>u.baseTeam==='E');return{w:w.meter>=T,f:f.meter}});
ok('first strike gives the party its turn before any foe',r.w&&r.f===0,r);
r=await run(()=>{fsetup(['warrior'],['warrior'],{firstStrike:'E'});const T=CR.turn.meterThreshold;const w=units.find(u=>u.baseTeam==='P'),f=units.find(u=>u.baseTeam==='E');return{f:f.meter>=T,w:w.meter}});
ok('first strike can go to the foe instead',r.f&&r.w===0,r);

// Edge
r=await run(()=>{fsetup(['warrior','cleric','warrior','cleric','warrior'],['warrior'],{objective:{type:'edge',side:'right',count:4,label:'Break out'}});
  const ps=units.filter(u=>u.baseTeam==='P'&&!u.obj),t=objText();const tl=OBJ.tiles.length,allEdge=OBJ.tiles.every(([x])=>x===W-1);
  const T=OBJ.tiles;for(let i=0;i<3;i++)P(ps[i],T[i][0],T[i][1]);checkEnd();const early=over;P(ps[3],T[3][0],T[3][1]);checkEnd();return{t,tl,allEdge,early,won:over&&Battle.last.won}});
ok('edge: the flagged side is the border and four standing on it win',r.allEdge&&r.tl>=4&&!r.early&&r.won&&/Break out/.test(r.t),r);
r=await run(()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'edge',side:'left',count:4}});const ps=units.filter(u=>u.baseTeam==='P'&&!u.obj);ps.forEach((u,i)=>P(u,OBJ.tiles[i][0],OBJ.tiles[i][1]));checkEnd();return{over,won:over&&Battle.last.won}});
ok('edge: a smaller party needs only everyone to stand on the edge',r.won,r);

// Two zones
r=await run(()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'hold2',turns:2,zones:[{tiles:[[1,1]]},{tiles:[[6,6]]}]}});
  const [w,cl]=units.filter(u=>u.baseTeam==='P'&&!u.obj),f=units.find(u=>u.baseTeam==='E');P(f,8,8);P(w,1,1);P(cl,6,6);
  const o=[];PT=2*NP+1;newRound();o.push(OBJ.zs.map(z=>z.n).join());
  P(cl,5,5);PT=3*NP+1;newRound();o.push(OBJ.zs.map(z=>z.n).join());
  P(cl,6,6);PT=4*NP+1;newRound();o.push(OBJ.zs.map(z=>z.n).join());checkEnd();const early=over;
  PT=5*NP+1;newRound();o.push(OBJ.zs.map(z=>z.n).join());checkEnd();return{o,early,won:over&&Battle.last.won,t:objText()}});
ok('two zones: a lost zone resets only its own count; both held for the turns wins',r.o.join('|')==='1,1|2,0|3,1|4,2'&&!r.early&&r.won,r);
r=await run(()=>{fsetup(['warrior'],['warrior'],{objective:{type:'hold2',turns:2,zones:[{tiles:[[1,1]]},{tiles:[[6,6]]}]}});const [w]=units.filter(u=>u.baseTeam==='P');const f=units.find(u=>u.baseTeam==='E');P(w,1,1);P(f,6,6);PT=2*NP+1;newRound();return OBJ.zs.map(z=>z.n).join()});
ok('two zones: a foe standing in a zone stops its count',r==='1,0',r);

// Results/regression
r=await run(()=>{fsetup(['warrior'],['warrior']);P(units[1],5,5);units[1].hp=0;units[1].dead=true;checkEnd();return{over,won:Battle.last.won}});
ok('a plain fight still ends as before',r.over&&r.won,r);
ok('no page errors',errs.length===0,errs);
await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
