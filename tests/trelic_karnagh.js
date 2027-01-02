// The last night at Hollowcrest (data/relic_karnagh.js, boss.js "The iron fear"): who stands with Haldis, giving ground, the chain, the great arm and whoever stands under it.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trelic_karnagh.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);const run=fn=>p.evaluate(fn);
await run(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.mates=()=>{const d=GAME_DATA.bosses.karnagh;return d.testParty.map(([primary,name,sex,race,passives,secondary],i)=>({id:'r'+i,primary,secondary,name,sex,race:'human',level:40,passives:[],gear:GAME_DATA.gearTiers.tierGear(GAME_LOADOUT.defaultGear(primary),9)}))};
  window.go=w=>{const s=BOSS.fight('karnagh',mates(),w?{without:w}:{});s.hideOverlay=true;Battle.start(s);units.forEach(q=>q.crit=null);return{u:BOSS.state().u,party:mineU()}};
  window.T0={n:'t',k:'dmg',parts:[],tags:[],ignore:true};window.fell=(u,w)=>{hurt(w,u,999999,T0);checkEnd()};window.act=u=>{active=u;spent=0;u.cast=null;u.rushWait=0;u.hasMovedThisTurn=false};
  window.foes=()=>alive().filter(q=>q.baseTeam==='E'&&!q.obj).length;
  window.next=async()=>{for(let i=0;i<200&&!SCENE;i++){if(!busy&&!isAI(active))endTurn();else nextTurn();await sleep(10)}const id=SCENE&&SCENE.sc.id;Battle.skipScene();return id}});
let r=await run(async()=>{const f=async w=>{const g=go(w),one=foes();fell(g.u,g.party[0]);const a=await next();return{one,a,two:foes(),n:g.u.n}};return{kept:await f(),told:await f(['r1','r2','v2'])}});
ok('Haldis and two old hands; taken, two of the fort stand with her',r.kept.one===3&&r.kept.a==='relic_ash_iron'&&r.kept.two===5&&/possessed/.test(r.kept.n),r);ok('told, they do not; and the one who sat down stays down',r.told.one===2&&r.told.two===2,r);
r=await run(async()=>{const u=BOSS.state().u,w=mineU()[0];fell(u,w);const a=await next();return{a,n:u.n,cells:bodyCells(u).length,foes:foes(),h:BOSS.state().spared&&BOSS.state().spared.n,lies:BOSS.state().spared&&BOSS.state().spared.prone}});
ok('Karnagh alone, on three hexes, and Haldis lies by the door',r.a==='relic_ash_cross'&&/^Karnagh/.test(r.n)&&r.cells===3&&r.foes===1&&/Haldis/.test(r.h)&&r.lies,r);
r=await run(async()=>{const u=BOSS.state().u,[w]=mineU(),o={};u.x=5;u.y=5;const go2=(x,y,a,b)=>{w.x=x;w.y=y;BOSS.rotTurn(w);w.x=a;w.y=b;BOSS.ground(w);return !!w.gaveGround};
  o.away=go2(5,8,5,10);const A=AB.boss_iron_blow;w.hp=w.max;const d=BOSS.hit(u,w,20);o.more=d;o.near=go2(5,10,5,8);o.stay=go2(5,8,5,8);o.less=BOSS.hit(u,w,20);BOSS.rotTurn(w);w.x=5;w.y=8;o.shoved=(BOSS.rotTurn(w),BOSS.ground(w),w.x=5,w.y=11,!!w.gaveGround);return o});
ok('ending a turn farther off costs; coming closer, staying and being shoved do not',r.away&&r.more===26&&!r.near&&!r.stay&&r.less===20&&!r.shoved,r);
r=await run(async()=>{const u=BOSS.state().u,P=mineU(),o={};u.x=5;u.y=5;const at2=[[5,11],[3,8],[8,8],[2,9],[9,9],[3,10]];P.forEach((q,i)=>{q.x=at2[i][0];q.y=at2[i][1];q.hp=q.max;q.gaveGround=false});
  act(u);u.rushWait=1;await BOSS.turn(u);o.kind=u.cast&&u.cast.boss.kind;const c=u.cast;resolveCast(u);u.cast=null;const t=BOSS.state().chained;o.who=t&&t.n;o.d=t&&dist(u,t);
  act(u);await BOSS.turn(u);o.big=u.cast&&u.cast.boss.kind;const T=u.cast.boss.tiles;o.under=T.some(k=>covers(t,...k));const firm=t,loose=P.find(q=>q!==t);const spot=T.find(([x,y])=>!at(x,y));o.spot=!!spot;loose.x=spot[0];loose.y=spot[1];  // one stood there when it was raised; the other walked in under it
  for(const q of [firm,loose]){q.hp=q.max=1000;q.armor=q.res=0;q.st.shield=0}const ma=u.pa;resolveCast(u);u.cast=null;o.firm=1000-firm.hp;o.loose=1000-loose.hp;o.falter=!!u.faltered;o.open=BOSS.hit(firm,u,100);BOSS.rotTurn(u);o.over=BOSS.hit(firm,u,100);
  firm.x=at2[0][0];firm.y=at2[0][1];P.forEach((q,i)=>{if(q!==firm){q.x=at2[i][0];q.y=at2[i][1]}});act(u);u.rushWait=1;await BOSS.turn(u);if(u.cast){resolveCast(u);u.cast=null}o.again=BOSS.state().chained!==firm;return o});
ok('the chain takes the farthest and drags them in',r.kind==='chain'&&r.d===1,r);ok('the great arm goes up over them',r.big==='arm'&&r.under,r);
ok('whoever stands firm takes half, never nothing; whoever walks in takes it all; and it falters for a turn',r.firm>0&&Math.abs(r.firm/r.loose-.5)<.06&&r.falter&&r.open===140&&r.over===100,r);ok('never the same one twice running',r.again,r);
r=await run(async()=>{const u=BOSS.state().u,w=mineU()[0];const s=BOSS.state().spared;fell(s,w);const lost=over;fell(u,w);return{lost,won:over&&Battle.last&&Battle.last.won}});ok('Haldis can die without losing the fight',!r.lost&&r.won,r);
ok('no page errors',!errs.length,errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
