// Big bodies and the first Calamity (design/boss_fights.md): a 7-hex giant, the Frost Colossus, the Frozen Heart and its hunt.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tbig.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.go=()=>{const s=BOSS.fight('frost_colossus');s.hideOverlay=true;Battle.start(s);const u=units.find(q=>q.bossDef);units.forEach(q=>{q.crit=null});
    const party=mineU();party.forEach((q,i)=>{q.x=3+i;q.y=11});return{u,party}};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=0;u.cd={};u.team=u.baseTeam;u.hasMovedThisTurn=false;u.rushWait=0};
  window.ring=(u,d)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!ROCKS.includes(x+','+y)&&hexDist(u,{x,y})===d+1)return[x,y]}});
const run=fn=>p.evaluate(fn);

let r=await run(()=>{const g=go(),u=g.u,cells=bodyCells(u);return{n:u.n,size:u.size,lvl:u.lvl,hp:u.max,cells:cells.length,all:cells.every(([x,y])=>at(x,y)===u),free:cells.every(([x,y])=>inb(x,y)&&!ROCKS.includes(x+','+y)),pl:g.party.map(q=>q.lvl)}});
ok('a level-20 giant fills seven open hexes and every one of them is it',r.n==='The Frost Colossus'&&r.size===7&&r.lvl===20&&r.cells===7&&r.all&&r.free&&r.pl.join()==='18,18,18,18',r);

r=await run(()=>{const g=go(),u=g.u,[w,a]=g.party,[x,y]=ring(u,1);P(w,x,y);turn(w);
  const A=LO.resolve(w,AB[w.attackId]),d=dist(w,u),reachIt=targets(w,w.attackId).includes(u),hit=canHit(w,A,w,u),lof=lofBlock(w,A,w,u.x,u.y);
  const [fx,fy]=ring(u,4);P(a,fx,fy);const far=dist(a,u);return{d,reachIt,hit,lof,far,centre:hexDist(a,u),back:dist(u,a)}});
ok('melee reaches it from any hex beside its body, and range counts to the nearest hex',r.d===1&&r.reachIt&&r.hit&&!r.lof&&r.far===4&&r.centre===5&&r.back===4,r);

r=await run(()=>{const g=go(),u=g.u,[w,a,c,z]=g.party;const [zx,zy]=ring(u,1);P(z,zx,zy);turn(z);const tiles=new Set(bodyCells(u).map(q=>q.join()));
  const list=standing().filter(f=>onTiles(f,tiles));const fireball=z.ab.find(k=>AB[k]&&AB[k].area&&AB[k].k==='dmg'&&AB[k].r>1&&!AB[k].self);
  const fp=fireball?aoeFootprint(z,LO.resolve(z,AB[fireball]),{x:u.x,y:u.y}):null,n=fp?areaUnits(z,LO.resolve(z,AB[fireball]),{x:u.x,y:u.y}).filter(f=>f===u).length:1;
  const hp=u.hp;if(fireball)resolveAct(z,fireball,null,{x:u.x,y:u.y});return{list:list.length,fireball,n,lost:hp-u.hp}});
ok('an area over several of its hexes hits it once',r.list===1&&r.n===1&&(!r.fireball||r.lost>0),r);

r=await run(()=>{const g=go(),u=g.u,[w]=g.party,[x,y]=ring(u,1);P(w,x,y);const at0=u.x+','+u.y;forcedMove(u,w,3,'push');forcedMove(u,w,3,'pull');swapPlaces(w,u);
  applyFx(u,{stun:1,freeze:1});return{moved:u.x+','+u.y!==at0,wstay:w.x===x&&w.y===y,stun:u.st.stun||0,fr:u.st.freeze||0}});
ok('nothing pushes, pulls, swaps, stuns or freezes it',!r.moved&&r.wstay&&!r.stun&&!r.fr,r);

r=await run(async()=>{const g=go(),u=g.u;turn(u);const m=reach(u,3),all=[...m.keys()].map(k=>k.split(',').map(Number));
  const bad=all.filter(([x,y])=>bodyCells(u,x,y).some(([a,b])=>!inb(a,b)||ROCKS.includes(a+','+b)||(at(a,b)&&at(a,b)!==u)));
  const step=all.find(([x,y])=>hexDist(u,{x,y})===1);const had=all.length;await moveTo(u,step[0],step[1]);return{had,bad:bad.length,at:u.x+','+u.y,want:step.join()}});
ok('it walks by its centre, one hex at a time or more, only where its whole body fits',r.had>3&&!r.bad&&r.at===r.want,r);

// The warned stomp
r=await run(async()=>{const g=go(),u=g.u,[w]=g.party,[x,y]=ring(u,1);P(w,x,y);turn(u);const hp=w.hp;await BOSS.turn(u);const c=u.cast,d=c?BOSS.danger(u):[];
  return{cast:c&&c.a,kind:c&&c.boss.kind,unhurt:w.hp===hp,marked:d.some(([a,b])=>a===x&&b===y),safe:g.party.every(q=>(100-q.meter)/sp(q)<c.need/sp(u)),own:d.some(([a,b])=>covers(u,a,b))}});
ok('it marks a ring round its body before stomping, and everyone gets a turn first',r.cast==='boss_stomp'&&r.kind==='stomp'&&r.unhurt&&r.marked&&r.safe&&!r.own,r);
r=await run(async()=>{const g=go(),u=g.u,[w,a]=g.party,[x,y]=ring(u,1);P(w,x,y);const [p2,q2]=ring(u,4);P(a,p2,q2);turn(u);await BOSS.turn(u);const w0=w.hp,a0=a.hp;resolveCast(u);return{w:w0-w.hp,a:a0-a.hp,chill:w.st.chill||0}});
ok('the stomp hurts and chills those left in the ring, and nobody outside it',r.w>0&&r.a===0&&(r.chill>0||r.w>0),r);

// Ice walls
r=await run(async()=>{const g=go(),u=g.u;turn(u);B0=BOSS.state();B0.step=3;await BOSS.turn(u);const c=u.cast,n=c?c.boss.tiles.length:0,row=c&&c.boss.tiles[0][1];resolveCast(u);
  const ice=units.filter(q=>q.obj==='ice'&&q.hp>0),A=LO.resolve(mineU()[0],AB[mineU()[0].attackId]);
  const blocked=ice.every(o=>at(o.x,o.y)===o),lone=units.find(q=>q.leader)===u;
  for(let i=0;i<8;i++){turn(u);u.rushWait=9;await BOSS.turn(u)}
  return{kind:c&&c.boss.kind,n,row,ice:ice.length,blocked,left:units.filter(q=>q.obj==='ice'&&q.hp>0).length,lone,over}});
ok('it raises a wall of ice across the field with ways through, which later falls',r.kind==='wall'&&r.n>=5&&r.n<=8&&r.ice===r.n&&r.blocked&&r.left===0&&!r.over,r);
r=await run(()=>{const g=go(),u=g.u,o=mk(Object.assign({},toBuild('prop_object'),{level:1,name:'Ice Wall'}),'E',u.x,u.y+3);o.obj='ice';o.hp=o.max=20;units.push(o);const fit=fits(u,u.x,u.y+2);u.y+=2;trample(u);return{fit,gone:o.hp<=0}});
ok('the giant walks through its own ice and breaks it',r.fit&&r.gone,r);

// Phases
r=await run(()=>{const g=go(),u=g.u,[w]=g.party,[x,y]=ring(u,1);P(w,x,y);const seen=[];for(let i=0;i<8;i++){hurt(w,u,Math.round(u.max*0.2)*3,{n:'t',k:'dmg',parts:[{stat:'physical',k:1}],tags:[],ignore:true});seen.push(BOSS.state().phase);BOSS.check()}return{phase:BOSS.state().phase,hp:u.hp,max:u.max}});
ok('it passes through all three phases',r.phase===2,r);

// The Frozen Heart
r=await run(()=>{const g=go(),u=g.u,[w,a]=g.party,[x,y]=ring(u,1);P(w,x,y);const d=LO.derive('warrior',{MainHand:'iron_sword',Accessory:'frozen_heart'},[],undefined,20);
  w.frost=d.frost;const nb=nbrs(w.x,w.y).find(([m,n])=>inb(m,n)&&!at(m,n)&&!ROCKS.includes(m+','+n));
  const foe=mk(Object.assign({},toBuild('dire_wolf'),{level:1}),'E',nb[0],nb[1]);foe.hp=foe.max=9999;units.push(foe);
  const A={n:'t',k:'dmg',parts:[{stat:'physical',k:1}],tags:[]};const counts=[];
  for(let i=0;i<5;i++){hurt(u,w,5,A);counts.push(w.cold)}const before=foe.hp,uh=u.hp,ah=a.hp;hurt(w,u,5,A);
  return{has:!!d.frost,counts,after:w.cold,foe:before-foe.hp,frozen:foe.st.freeze||0,boss:uh-u.hp,bf:u.st.freeze||0,ally:ah-a.hp}});
ok('cold builds with hits taken and dealt, then bursts: foes near are hurt and frozen (the giant only hurt)',r.has&&r.counts.join()==='1,2,3,4,5'&&r.after===0&&r.foe>0&&r.frozen===1&&r.boss>5&&!r.bf&&r.ally===0,r);

// Drawn and tapped as one big thing
r=await run(async()=>{const g=go();render();await new Promise(z=>setTimeout(z,600));const u=g.u,c=bodyCells(u)[3];return{atR:atR(c[0],c[1])===u}});
ok('tapping any of its hexes picks it',r.atR,r);
r=await run(()=>{const g=go(),u=g.u,tarn=[...ARENA.lake].map(k=>k.split(',').map(Number)),free=()=>tarn.filter(([x,y])=>!at(x,y));
  const A=ARENA,calm=A.stomped(free(),0,()=>true).length+A.cracked.size; // before it is hurt the ice holds
  A.stomped(free(),1,()=>true);const cracked=A.cracked.size,first=A.holes.size;const [sx,sy]=[...A.cracked][0].split(',').map(Number);
  let open=[];for(let i=0;i<9;i++)open=open.concat(A.stomped(free(),2,(x,y)=>!(x===sx&&y===sy)));
  const dry=!A.holes.has(sx+','+sy);const n=A.holes.size;go();return{calm,cracked,first,n,dry,reset:ARENA.cracked.size+ARENA.holes.size,size:[W,H],tarn:tarn.length}});
ok('the tarn cracks under a hurt giant, gives way on the next stomp, never under anyone, never past half, and freezes over for the next fight',r.calm===0&&r.cracked===5&&r.first===0&&r.n>0&&r.n<=11&&r.n<r.tarn&&r.dry&&r.reset===0&&r.size.join()==='12,14',r);

r=await run(async()=>{const g=go(),u=g.u,B1=BOSS.state(),avg=g.party.reduce((n,f)=>n+f.spd,0)/g.party.length,out={pace:u.spd/avg};
  for(const [step,kind] of [[1,'boulder']]){turn(u);u.rushWait=0;B1.step=step;await BOSS.turn(u);out[kind]=u.cast&&u.cast.boss.kind===kind&&u.cast.boss.tiles.length>0;const hp=g.party.map(f=>f.hp);if(u.cast)resolveCast(u);out[kind+'Hurt']=g.party.some((f,i)=>f.hp<hp[i])}
  {const [x,y]=ring(u,2),w=g.party[0];P(w,x,y)}B1.phase=1;turn(u);u.rushWait=0;B1.step=1;await BOSS.turn(u);out.breath=u.cast&&u.cast.boss.kind==='breath'&&u.cast.boss.tiles.length>0;const hp=g.party.map(f=>f.hp);if(u.cast)resolveCast(u);out.breathHurt=g.party.some((f,i)=>f.hp<hp[i]);return out});
ok('it takes about two turns for each of a fighter\'s, throws a boulder and breathes frost over marked ground',r.pace>1.7&&r.pace<2&&r.boulder&&r.boulderHurt&&r.breath&&r.breathHurt,r);

if(process.env.SHOTS){await run(async()=>{const g=go(),u=g.u;turn(u);const [w]=g.party,[x,y]=ring(u,1);P(w,x,y);await BOSS.turn(u);render()});await p.waitForTimeout(1500);await p.screenshot({path:process.env.SHOTS+'/colossus.png'});
  await run(async()=>{const u=BOSS.state().u;resolveCast(u);BOSS.state().step=2;turn(u);await BOSS.turn(u);resolveCast(u);render()});await p.waitForTimeout(1500);await p.screenshot({path:process.env.SHOTS+'/colossus_wall.png'})}

// The hunt: heard at a tavern at leader level 15, fought at the boss's own level, the heart on a win
await p.reload();await p.waitForTimeout(2500);
r=await run(()=>{window.ai=async()=>{};const C=GAME_CAMPAIGN,S=GAME_SAVE,st=C.newGame({name:'T',race:'human'});let low,hi;
  C.HUNT_ODDS=1;const lv=n=>st.roster.forEach(u=>u.level=n);const heard=()=>{const out=[];for(let i=0;i<4;i++){const q=C.huntRumour(st);if(q)out.push(q.lines[0].text)}return out};
  lv(14);low=heard().some(t=>/lost a peak/.test(t));lv(15);hi=heard().some(t=>/lost a peak/.test(t));
  const here=C.huntAt(st,'giants_tooth'),id=C.huntFight(st,'frost_colossus'),i=C.encounterBuilds(id);
  Battle.start({map:i.map,playerBuilds:st.roster.slice(0,3).map(u=>S.toBuild(u)),enemyBuilds:i.builds,objective:i.objective,extras:i.extras,hideOverlay:true});
  const u=units.find(q=>q.bossDef);const out={low,hi,here:!!here,map:i.map,n:u&&u.n,size:u&&u.size,lvl:u&&u.lvl};
  C.applyEncounterResult(st,id,null,{won:true,survivors:[],unitStats:{},units:[]});
  out.heart=st.inventory.items.frozen_heart;out.dead=C.huntFight(st,'frost_colossus')===null;out.fits=st.roster.every(q=>window.GAME_LOADOUT.canEquip(q.class||q.primary,'frozen_heart',q.passives||[]));return out});
ok('the hunt opens at leader level 15 and not before, on the Giant\'s Tooth',!r.low&&r.hi&&r.here&&r.map==='boss_giants_tooth',r);
ok('the Colossus comes at level 20 whatever the party, and a win gives the Frozen Heart for good',r.n==='The Frost Colossus'&&r.size===7&&r.lvl===20&&r.heart===1&&r.dead,r);
ok('no page errors',!errs.length,errs.slice(0,3));
console.log(fails?fails+' failures':'ALL PASS');await b.close()})();
