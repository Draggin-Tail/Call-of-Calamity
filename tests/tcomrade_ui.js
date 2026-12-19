// Comrade classes in battle (design/comrade_classes.md): the Outrider (Kit Ashby): Long Odds, each skill, Saddle-Born, his own art in any class,
// and an AI fight. Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tcomrade_ui.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2000);
// a fresh fight on flat open ground with the AI off (as tkits.js)
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.kit=()=>Object.assign(toBuild('outrider'),{name:'Kit Ashby',comrade:'kit',skills:GAME_DATA.classes.outrider.ab.slice()});
  window.setup=(mine,theirs)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  window.hit=async(u,a,t)=>{const h0=t.hp;await cast(u,a,t);return h0-t.hp};
  Math.random=()=>0.5;
});
const run=fn=>p.evaluate(fn);

// Long Odds: +10% dealt and 5% less taken per foe within 3 beyond his allies there, up to 4; Last Rider counts no allies
let r=await run(async()=>{setup([kit()],['warrior','warrior','warrior','warrior','warrior']);const [k,a,...more]=units;
  P(k,5,5);P(a,5,9);more.forEach((f,i)=>P(f,9,i));const n0=LO.longOddsN(k,alive()),d0=await hit(k,'or_fast_draw',a);a.hp=a.max;
  more.forEach((f,i)=>P(f,4+i%2,4+(i>>1)*2));const n4=LO.longOddsN(k,alive()),d4=await hit(k,'or_fast_draw',a);
  return{n0,n4,d0,d4,taken:LO.longOddsTaken(k,alive())}});
ok('Long Odds counts the foes close round him',r.n0===0&&r.n4===4,r);
ok('Long Odds: +40% damage and 20% less taken at four foes',Math.abs(r.d4/r.d0-1.4)<0.06&&Math.abs(r.taken-0.8)<1e-9,r);
r=await run(async()=>{setup([kit(),'warrior'],['warrior','warrior']);const [k,m,f1,f2]=units;P(k,5,5);P(m,5,6);P(f1,6,5);P(f2,4,5);
  const with1=LO.longOddsN(k,alive());await cast(k,'or_last_rider');const rider=LO.longOddsN(k,alive());return{with1,rider,st:k.st.last_rider}});
ok('an ally beside him cuts the odds; Last Rider ignores allies',r.with1===1&&r.rider===2&&r.st>0,r);
r=await run(async()=>{setup(['archer'],['warrior','warrior','warrior']);const [a,...f]=units;P(a,5,5);f.forEach((x,i)=>P(x,4+i,4));return LO.longOddsN(a,alive())});
ok('only the Outrider has Long Odds',r===0,r);

// Fast Draw, Parting Shot (shot then a free leap of 2), Pin Down
r=await run(async()=>{setup([kit()],['warrior']);const [k,f]=units;P(k,2,2);P(f,2,6);const d=await hit(k,'or_fast_draw',f);
  await cast(k,'or_parting_shot',f);const leap=k.freeStep&&k.freeStep.leap;k.freeStep=false;await cast(k,'or_pin_down',f);return{d,leap,pin:f.st.pin}});
ok('Fast Draw hits at range',r.d>0,r);
ok('Parting Shot gives a free leap of 2',r.leap===2,r);
ok('Pin Down pins',r.pin>0,r);

// Ride Back: only to the side of an ally under half health, and he Taunts
r=await run(async()=>{setup([kit(),'warrior'],['warrior']);const [k,m,f]=units;P(k,1,1);P(m,5,3);P(f,9,9);
  const spots=()=>[...slipMap(k,'or_ride_back').keys()].map(s=>s.split(',').map(Number));
  const healthy=spots().length;m.hp=Math.floor(m.max/2)-1;const sp=spots(),beside=sp.length>0&&sp.every(([x,y])=>dist(m,{x,y})===1);
  turn(k);await act(k,'or_ride_back');return{healthy,beside,taunt:k.st.taunt}});
ok('Ride Back reaches only an ally under half health',r.healthy===0&&r.beside,r);
ok('Ride Back taunts',r.taunt>0,r);

// Scatter Shot: every foe in the cone
r=await run(async()=>{setup([kit()],['warrior','warrior','warrior']);const [k,a,b2,c]=units;P(k,2,4);P(a,3,4);P(b2,4,4);P(c,2,0);const h=[a,b2,c].map(x=>x.hp);
  await cast(k,'or_scatter_shot',null,{x:4,y:4});return [a,b2,c].map((x,i)=>h[i]-x.hp)});
ok('Scatter Shot hits the foes in its cone and not the one behind him',r[0]>0&&r[1]>0&&r[2]===0,r);

// Running Fire: +2 Move this turn, and a shot past a body in the way
r=await run(async()=>{const kx=kit();kx.gear=Object.assign({},kx.gear,{MainHand:'crossbow'});setup([kx,'warrior'],['warrior']);const [k,m,f]=units;P(k,2,2);P(m,2,4);P(f,2,6);turn(k);
  const mv0=moveRange(k),blk0=!!lofBlock(k,LO.resolve(k,AB.or_fast_draw),k,f.x,f.y);await act(k,'or_running_fire');
  return{mv0,mv1:moveRange(k),blk0,blk1:!!lofBlock(k,LO.resolve(k,AB.or_fast_draw),k,f.x,f.y)}});
ok('Running Fire: +2 Move',r.mv1===r.mv0+2,r);
ok('Running Fire: the shot flies past a body in the way',r.blk0&&!r.blk1,r);

// The Banner Falls: every foe within 5 who stands next to one of his allies, no one else
r=await run(async()=>{setup([kit(),'warrior'],['warrior','warrior','warrior']);const [k,m,a,b2,c]=units;P(k,2,2);P(m,4,4);P(a,5,4);P(b2,4,5);P(c,2,4);const h=[a,b2,c].map(x=>x.hp);
  await cast(k,'or_banner_falls',null,{x:2,y:2});return [a,b2,c].map((x,i)=>h[i]-x.hp)});
ok('The Banner Falls hits the foes beside his allies only',r[0]>0&&r[1]>0&&r[2]===0,r);

// Saddle-Born: a ledge costs no extra move
r=await run(async()=>{const k0=kit(),k1=Object.assign(kit(),{passives:['saddle_born']});setup([k0,k1],['warrior']);const [a,b2]=units;
  P(a,2,2);P(b2,2,6);for(const u of [a,b2])HT[u.y][u.x+1]=1;
  const cost=u=>{const m=reach(u,6);const p=m.get((u.x+2)+','+u.y);return p?p.length:null};
  const far=u=>[...reach(u,u.mv).keys()].length;return{plain:far(a),saddle:far(b2)}});
ok('Saddle-Born reaches further over a ledge',r.saddle>r.plain,r);

// his own art in any class
r=await run(()=>{const art=u=>PORT.artId(u);return{kit:art({comrade:'kit',name:'Kit Ashby',job:'warrior'}),renamed:art({comrade:'kit',name:'Rider',job:'archer'}),
  other:art({name:'Recruit 3',job:'outrider'}),byName:art({name:'Kit Ashby',job:'squire'})}});
ok('Kit keeps his own art in any class, even renamed',r.kit==='kit'&&r.renamed==='kit'&&r.other===null&&r.byName==='kit',r);

// a whole fight run by the AI (as tkits.js), the Outrider on both sides with every skill, to catch crashes and see his skills used
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const kit=()=>Object.assign(toBuild('outrider'),{name:'Kit Ashby',comrade:'kit',skills:GAME_DATA.classes.outrider.ab.slice()}),mk=id=>toBuild(id);
  Battle.start({playerBuilds:[kit(),mk('warrior'),mk('cleric'),mk('scout')],enemyBuilds:[kit(),mk('bulwark'),mk('wizard'),mk('archer')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab&&/^or_/.test(e.ab)).map(e=>e.ab))]}));
console.log('INFO Outrider skills the AI used: '+r.used.join(', '));
ok('an AI fight with the Outrider runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
ok('no page errors',errs.length===0,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
