// Boss fights, phase 1 (design/boss_fights.md): warned attacks, phases and the Stair Bull.
// Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tboss.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.go=()=>{const s=BOSS.fight('stair_bull');s.hideOverlay=true;delete s.coach;Battle.start(s);const u=units.find(q=>q.bossDef);
    units.forEach(q=>q.crit=null);return{u,party:mineU(),pillar:(x,y)=>ROCKS.includes(x+','+y)&&PROPS[x+','+y]==='stair_column'}};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=0;u.cd={};u.team=u.baseTeam;u.hasMovedThisTurn=false;u.rushWait=0};
  // the party far from the lane under test
  window.park=party=>party.forEach((q,i)=>P(q,3+i,11))});
const run=fn=>p.evaluate(fn);

let r=await run(()=>{const g=go(),u=g.u;return{n:u.n,hp:u.hp,lvl:u.lvl,pl:g.party.map(q=>q.lvl),pillars:GAME_DATA.bosses.stair_bull.pillars.filter(([x,y])=>g.pillar(x,y)).length,objs:units.filter(q=>q.obj).length,obj:objText(),ab:u.ab,floor:u.bossFloor,max:u.max}});
ok('the fight starts with the Bull, four level-8 allies and seven pillars',r.n==='The Stair Bull'&&r.lvl===8&&r.pillars===7&&r.objs===0&&r.pl.join()==='8,8,8,8'&&/Stair Bull/.test(r.obj),r);
ok('the Bull has a floor at two thirds health and only its first skills',r.floor===Math.ceil(r.max*0.67)&&r.ab.join()==='m_great_cleave,boss_toss',r);

// Pace and the new skills
r=await run(async()=>{const g=go(),u=g.u,[w,a]=g.party,avg=g.party.reduce((n,f)=>n+f.spd,0)/g.party.length;park(g.party);P(u,4,2);P(w,4,3);turn(u);
  BOSS.state().last='rush';await BOSS.turn(u);const c=u.cast,under=c&&c.boss.tiles.some(([x,y])=>x===w.x&&y===w.y),hp=w.hp;if(c)resolveCast(u);
  return{pace:u.spd/avg,kind:c&&c.boss.kind,under,lost:hp-w.hp,shoved:!(w.x===4&&w.y===3),toss:!!AB.boss_toss}});
ok('the Bull takes about two turns for each of a fighter\'s, and stamps those crowding it',r.pace>1.7&&r.pace<2&&r.kind==='stamp'&&r.under&&r.lost>0&&r.shoved&&r.toss,r);

// Reactions and the ceiling
r=await run(async()=>{const g=go(),u=g.u,[w,a]=g.party;park(g.party);P(u,4,2);P(w,4,3);turn(u);BOSS.state().reacted=false;active=w;
  const hp=w.hp;BOSS.react(w,[u]);const lost=hp-w.hp,d=dist(w,u),hp2=w.hp;P(w,4,3);BOSS.react(w,[u]);const again=hp2-w.hp;
  BOSS.state().reacted=false;P(a,4,8);const h3=a.hp;BOSS.react(a,[u]);
  const max=a.hp=a.max;hurt(u,a,99999,{},null);return{lost,d,again,far:h3===max||h3-a.max,cap:(max-a.hp)/max}});
ok('a melee blow is kicked back once between turns, a distant one is not',r.lost>0&&r.d>1&&r.again===0,r);
ok('no single blow of the Bull takes more than two fifths of a fighter',r.cap>0.3&&r.cap<=0.41,r);

// The painted attack
r=await run(async()=>{const g=go(),u=g.u,[w,a]=g.party;park(g.party);P(u,4,2);P(w,4,5);turn(u);const hp=w.hp;await BOSS.turn(u);
  const c=u.cast,tiles=c?BOSS.lane(u,u.x,u.y,c.boss.d,6):[],safe=g.party.every(q=>(100-q.meter)/sp(q)<c.need/sp(u));
  return{cast:c&&c.a,untouched:w.hp===hp,marked:tiles.some(([x,y])=>x===w.x&&y===w.y),spent,moved:u.hasMovedThisTurn,safe,chip:queue().some(q=>q.cast==='boss_rush')}});
ok('the Bull paints a lane through a foe, hurts nobody yet, and shows on the turn bar',r.cast==='boss_rush'&&r.untouched&&r.marked&&r.spent>=2&&r.moved&&r.chip,r);
ok('every ally gets a turn before it lands',r.safe,r);
r=await run(async()=>{const g=go(),u=g.u,[w]=g.party;park(g.party);P(u,4,2);P(w,4,5);turn(u);await BOSS.turn(u);const hp=w.hp,lane=BOSS.lane(u,u.x,u.y,u.cast.boss.d,6);resolveCast(u);
  return{lost:hp-w.hp,off:!lane.some(([x,y])=>x===w.x&&y===w.y),moved:u.x+','+u.y,stun:u.st.stun||0}});
ok('standing in the lane: the ally is hit and thrown clear, and the Bull moves down the lane',r.lost>0&&r.off&&r.moved!=='4,2',r);
r=await run(async()=>{const g=go(),u=g.u,[w]=g.party;park(g.party);P(u,4,2);P(w,4,5);turn(u);await BOSS.turn(u);const hp=w.hp;P(w,0,9);resolveCast(u);return{lost:hp-w.hp}});
ok('stepping out of the lane avoids it',r.lost===0,r);

// Pillars
r=await run(()=>{const g=go(),u=g.u;park(g.party);let hit=null;
  for(let y=4;y<6&&!hit;y++)for(let x=2;x<7&&!hit;x++)for(let d=0;d<6&&!hit;d++){const l=BOSS.lane(u,x,y,d,6),e=l[l.length-1];if(l.length>1&&e&&e[0]===4&&e[1]===6)hit={x,y,d,lane:l}}
  if(!hit)return{d:'none'};P(u,hit.x,hit.y);const d=hit.d,lane=hit.lane,from=hit.x+','+hit.y;u.cast={a:'boss_rush',t:null,tile:null,meter:0,need:80,boss:{d}};resolveCast(u);
  return{d,last:lane[lane.length-1].join(),stands:g.pillar(4,6),stun:u.st.stun,at:u.x+','+u.y,from}});
ok('a lane ends at a pillar; charging into it stuns the Bull, and the pillar stands',r.last==='4,6'&&r.stands&&r.stun===1&&r.at!=='4,6'&&r.at!==r.from,r);

// What holds it
r=await run(async()=>{const g=go(),u=g.u,[w]=g.party;park(g.party);P(u,4,2);P(w,4,5);turn(u);await BOSS.turn(u);cancelCast(u);
  applyFx(u,{stun:2,freeze:1,mez:1,fear:1,charm:1,confused:1,dontAct:1,slow:2,fatigue:1});const spd=sp(u);for(let i=0;i<4;i++)applyFx(u,{chill:1});
  u.st.stun=1;u.st.freeze=1; // as when a status is moved onto it
  const held=['stun','freeze','mez','fear','charm','confused','dontAct','slow','chill','fatigue'].filter(k=>u.st[k]>0);
  active=w;const m0=u.meter;u.meter=m0-30;u.meter-=30;window.TA_meter=u.meter-m0;const phased=(u.breathe(),u.meter);
  return{kept:!!u.cast,held,spd,now:sp(u),meter:TA_meter,phased,skips:skipsTurn(u)}});
ok('no stun, freeze or other lost turn lands, its charge holds, and nothing knocks its turn back',r.kept&&!r.held.length&&!r.skips&&r.spd===r.now&&r.meter===0&&r.phased===0,r);
r=await run(()=>{const g=go(),u=g.u;applyFx(u,{root:1});const a=u.st.root>0;u.st.root=0;applyFx(u,{root:1});return{a,again:u.st.root||0}});
ok('a root lands, but not twice running',r.a&&r.again===0,r);

// Phases
r=await run(()=>{const g=go(),u=g.u,[w]=g.party;park(g.party);const A=LO.resolve(w,AB.m_maul),out=[];
  for(const at of [0.67,0.34]){const mark=Math.ceil(u.max*at);hurt(w,u,99999,A,null);const stopped=u.hp===mark;checkEnd();
    out.push({stopped,phase:BOSS.state().phase,hounds:units.filter(q=>q.n==='Stair Hound').length,ab:u.ab.join(),over})}
  const last={floor:u.bossFloor};hurt(w,u,99999,A,null);checkEnd();last.dead=u.hp===0;last.won=over&&Battle.last.won;return{out,last}});
ok('a huge blow stops at two thirds; the second phase brings two hounds and the bellow',r.out[0].stopped&&r.out[0].phase===1&&r.out[0].hounds===2&&r.out[0].ab==='m_great_cleave,boss_toss,m_bellow'&&!r.out[0].over,r);
ok('and stops again at one third, where two more come',r.out[1].stopped&&r.out[1].phase===2&&r.out[1].hounds===4&&!r.out[1].over,r);
ok('after that it can be killed, and killing it wins with the hounds still up',r.last.floor===0&&r.last.dead&&r.last.won,r);
r=await run(()=>{const g=go(),u=g.u;directLoss(u,99999,g.party[0]);return{hp:u.hp,mark:Math.ceil(u.max*0.67)}});
ok('damage that is not a hit (falls, ticks) stops at the mark too',r.hp===r.mark,r);

// No test buttons on the title screen; the deploy screen, then live play
await p.reload();await p.waitForTimeout(2500);
ok('the title screen has no test buttons',await p.getByRole('button',{name:/fight test|water test/i}).count()===0);
await run(()=>{document.getElementById('shell').style.display='none';document.body.classList.add('campaign');Battle.start(Object.assign(BOSS.fight('stair_bull'),{placement:true,hideOverlay:true}))});await p.waitForTimeout(1500);
r=await run(()=>({place:!!PL,boss:units.some(u=>u.bossDef)}));
ok('its fight opens on the deploy screen',r.place&&r.boss,r);
await p.getByRole('button',{name:'Begin battle'}).click();
let painted=false;for(let i=0;i<120&&!painted;i++){await p.waitForTimeout(250);
  painted=await run(()=>{if(units.some(u=>u.cast&&u.cast.boss))return true;if(!busy&&active&&!isAI(active)&&!over)endTurn();return false})}
await p.waitForTimeout(1200);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/boss_rush.png'});
ok('in live play the Bull paints a charge',painted);
r=await run(()=>({pop:!!document.getElementById('coach'),log:document.body.innerText,desc:GAME_DATA.abilities.boss_rush.desc}));
ok('nothing tells the player how to beat it: no pop-up, no word of the pillars or of moving',!r.pop&&!/Clear the marked|run into it|move your people/i.test(r.log)&&!/pillar/i.test(r.desc),r.desc);
ok('no page errors',!errs.length,errs.slice(0,5));
console.log(fails?fails+' failures':'ALL PASS');await b.close()})();
