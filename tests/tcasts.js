// Class overhaul phase 1 (design/build_spec_2026-12-22.md): Fear, casts aimed at a unit or a hex, the longer cast times, summons that
// play themselves, and the AI's use of all of it. Run with serve.js. SHOT=file.png saves the follow / spot question.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
const base=(process.env.GAME_URL||'http://localhost:8766/index.html');
await p.goto(base);await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{Math.random=()=>0.99;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const AB=GAME_DATA.abilities,LO=GAME_LOADOUT,CR=GAME_DATA.combatRules;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
start();over=false;const FX0=window.FX;window.FX=undefined;const nap=n=>new Promise(s=>setTimeout(s,n)),R=a=>LO.resolve(u,AB[a]);
let u,ally,foe,far;
const setup=()=>{over=false;busy=false;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses])l.length=0;units.length=0;LOFM={heights:HT};
  const make=(team,x,y,n)=>{const m=mk(toBuild('squire'),team,x,y);m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=200;m.meter=0;units.push(m);return m};
  u=make('P',1,3,'Caster');ally=make('P',2,5,'Friend');foe=make('E',4,3,'Foe');far=make('E',7,7,'Far');active=u;spent=0;bonus=20;TURN=5;CUR=null;PREV=null;preview=null;mode=null;u.nTurn=1};
const scare=(t,s)=>{CUR={u:s,a:'dread_aura'};applyFx(t,{fear:1});CUR=null},hint=()=>document.getElementById('hint').textContent,menu=()=>{const e=document.getElementById('ask');return getComputedStyle(e).display==='none'?'':e.textContent};
// ---- cast times
const ct=(l,v)=>l.filter(a=>AB[a].ct!==v);
ok('20 became 40',!ct(['judgment','holy_nova','entangle','overgrowth','stasis','dirge','harm_touch','void_lance','headshot','consecrate','hawkeye_shot','hail_of_thorns','call_warder','exorcism','mesmerize'],40).length);
ok('40 became 60, Heal kept 40',!ct(['volley','arrow_storm','snipe','bolt','skel','raise_archer','call_wraith','bombardment','return_to_seed','gravity_well'],60).length&&AB.heal.ct===40);
ok('60 became 80, Arcane Blast kept 80',!ct(['meteor','tempest_surge','blast'],80).length);
ok('Sanctuary, Call of Flame and Static Field are cast at 40; Smite Evil stays instant',!ct(['sanctuary','call_of_flame','static_field'],40).length&&AB.smite_evil.ct===0);
ok('nothing is left at 20',!Object.keys(AB).some(a=>AB[a].ct===20));
{const d=LO.derive('enchanter',{},['fleet_mind']);setup();ok('Fleet Mind takes 20 off a cast',d.stat.castHaste===20&&LO.castNeed({castHaste:20},AB.snipe)===40&&LO.castNeed({castHaste:20},AB.heal)===20,[d.stat.castHaste])}
// ---- Fear
setup();scare(u,foe);
ok('Fear remembers its source',LO.fears(u,foe)&&!LO.fears(u,far));
ok('Fear blocks nothing else',!isBlocked(u,'ability')&&!isBlocked(u,'move')&&!isBlocked(u,'guard')&&!isBlocked(u,'dash'));
{const d0=dist(u,foe),k=[...reach(u).entries()];ok('no walk comes nearer to the source, on any step',k.length>0&&k.every(([,path])=>path.every(([x,y])=>dist({x,y},foe)>=d0)),k.length)}
u.x=3;u.y=3;ok('the source cannot be targeted, another foe can',(()=>{far.x=2;far.y=3;const t=targets(u,u.attackId,true);return!t.includes(foe)&&t.includes(far)})());
ok('an area on the ground still catches the source',aoeFootprint(u,R('meteor'),{x:4,y:3}).hit.has('4,3'));
{const h=foe.hp;resolveAct(u,'meteor',null,{x:4,y:3});ok('and hurts it',foe.hp<h)}
setup();u.x=3;scare(u,foe);foe.hp=0;ok('Fear of a fallen foe holds nothing',!LO.fears(u,foe)&&LO.fearOf(u).length===0);
setup();foe.x=2;foe.y=3;scare(foe,u);foe.st.holdline=3;foe.wpn=LO.weaponOf('iron_sword')||foe.wpn;ok('a frightened unit does not strike back at the source',!LO.canRiposte(foe,u)&&LO.canRiposte(foe,ally)&&!LO.zoneStrikers(u,{x:1,y:3},alive(),dist,walls,1).includes(foe));
setup();u.x=3;u.y=3;scare(u,foe);TA.teleport(u,'towardTarget',far,9);ok('a blink may not end nearer to the source',dist(u,foe)>=1&&(u.x!==4),[u.x,u.y]);
setup();scare(u,foe);ally.st.fear=0;LO.fearMove(u,ally,'fear');ally.st.fear=1;ok('a Fear handed on keeps its source',LO.fears(ally,foe));
setup();scare(u,foe);const was=[u.x,u.y];nextTurnTest:{active=u;ok('no fleeing at the start of the turn',typeof fleeMove==='undefined')}
{setup();u.x=3;scare(u,foe);mode=u.attackId;await tap(4,3);ok('tapping the source says why not',!preview&&/fears Foe/.test(hint()),hint())}
// ---- aiming casts
setup();mode='entangle';await tap(4,3);
ok('a cast on a unit asks: follow or this spot',castAsk(R('entangle'))===foe&&/Follow Foe/.test(menu())&&/This spot/.test(menu())&&/Cancel$/.test(menu())&&!/Confirm/.test(menu())&&!document.getElementById('info').offsetHeight,menu());
await tap(4,3);ok('tapping again does not answer for you',!!preview&&!u.cast);
await confirmAct('follow');ok('the menu closes with the answer',!menu());ok('follow keeps the unit',u.cast&&u.cast.t===foe&&u.cast.tile.x===4,u.cast&&u.cast.tile);
foe.x=9;foe.y=1;render();ok('the cast goes with it, past its range',u.cast.tile.x===9&&u.cast.tile.y===1);
resolveCast(u);ok('and lands',foe.st.root>0&&!u.cast);
setup();mode='entangle';await tap(4,3);await confirmAct('spot');foe.x=5;foe.y=1;far.x=4;far.y=3;ok('a spot stays put',u.cast&&!u.cast.t);resolveCast(u);ok('and takes whoever stands there now',far.st.root>0&&!(foe.st.root>0));
setup();mode='entangle';await tap(3,2);ok('empty ground can be aimed at, with a plain Confirm',preview&&preview.spot&&/^Confirm/.test(menu())&&!castAsk(R('entangle'))&&!/Follow/.test(menu()),[preview,menu()]);
await confirmAct();ally.x=3;ally.y=2;resolveCast(u);ok('your own who walk in take it too',ally.st.root>0);
setup();mode='entangle';await tap(3,2);await confirmAct();const t0=foe.st.root;resolveCast(u);ok('an empty hex wastes the cast',!u.cast&&!(foe.st.root>0));
setup();mode='snipe';u.wpn=LO.weaponOf('longbow');far.x=3;far.y=3;far.st.vanish=2;await tap(3,3);ok('an unseen foe is not given away by the question',preview&&preview.spot&&!castAsk(R('snipe')),preview&&Object.keys(preview));
setup();mode='meteor';await tap(4,3);ok('an area asks too',castAsk(R('meteor'))===foe);await confirmAct('follow');foe.x=6;foe.y=5;resolveCast(u);ok('an area can follow',foe.hp<1000&&!u.cast);
setup();mode='meteor';await tap(4,3);await confirmAct('spot');foe.x=7;foe.y=5;resolveCast(u);ok('or be walked out of',foe.hp===1000);
setup();mode='heal';ally.x=2;ally.y=3;await tap(2,3);ok('a slow heal can be aimed at a friend not hurt yet',castAsk(R('heal'))===ally);await confirmAct('follow');ally.hp=500;resolveCast(u);ok('and mends them when it lands',ally.hp>500);
setup();act(u,'entangle',foe);foe.x=5;foe.y=4;CUR={u:foe,a:'vanish'};applyFx(foe,{vanish:2});CUR=null;ok('a target that vanishes leaves the cast where it was last seen',u.cast&&!u.cast.t&&u.cast.tile.x===5&&u.cast.tile.y===4);foe.x=6;resolveCast(u);ok('and slips it by moving on',!(foe.st.root>0));
setup();act(u,'entangle',foe);foe.x=5;foe.y=4;hurt(ally,foe,5000,{k:'dmg'},null);ok('so does one that falls',u.cast&&!u.cast.t&&u.cast.tile.x===5,u.cast&&u.cast.tile);
setup();u.x=3;scare(u,foe);mode='meteor';await tap(4,3);ok('the source can be caught by a spot, not followed',preview&&!castAsk(R('meteor'))&&/^Confirm/.test(menu())&&!/Follow/.test(menu()));
setup();mode='fire';await tap(4,3);ok('an instant skill asks nothing',preview&&!castAsk(R('fire'))&&/^Confirm/.test(menu())&&!/Follow/.test(menu()));
setup();act(u,'entangle',foe);ok('a held unit says what it casts and on whom',/following Foe/.test(unitTip(u)),unitTip(u).slice(-80));u.cast=null;
// ---- summons
setup();resolveSummon(u,'skel',2,3);const sk=units[units.length-1];ok('a raised skeleton plays itself',isAI(sk)&&!isAI(u));resolveSummon(u,'call_wraith',1,4);ok('so does the wraith',isAI(units[units.length-1]));
ok('the pack orders are still there',GAME_DATA.classes.beastlord.ab.includes('hunt_order'));
setup();resolveSummon(u,'skel',3,3);{const s=units[units.length-1];active=s;spent=0;const h=foe.hp;for(let i=0;i<4;i++)await aiStep(s);ok('and fights for its caller\'s side',foe.hp<h&&u.hp===1000&&ally.hp===1000,[h,foe.hp])}
// ---- the AI
const cpu=async(who,ab,n=3)=>{active=who;who.ab=ab;spent=0;bonus=20;who.hasMovedThisTurn=false;who.usedAb=new Set();who.nTurn=1;for(let i=0;i<n&&!who.cast;i++)await aiStep(who)};
const E=()=>{for(const m of units)if(m!==active)m.meter=0};
setup();foe.x=3;foe.y=3;far.x=1;far.y=7;u.x=1;u.y=1;scare(foe,ally);ally.x=5;ally.y=3;await cpu(foe,[foe.attackId]);ok('AI: goes for someone it does not fear',dist(foe,ally)>=2&&dist(foe,u)<3,[foe.x,foe.y]);
setup();ally.x=9;ally.y=9;far.x=9;far.y=1;scare(u,foe);await cpu(u,['meteor']);ok('AI: catches the one it fears with an area on the ground',u.cast&&!u.cast.t&&dist(u.cast.tile,foe)<=1,u.cast&&u.cast.tile);
setup();ally.x=9;ally.y=9;far.x=9;far.y=1;foe.meter=95;await cpu(u,['meteor']);ok('AI: follows a lone foe about to act',u.cast&&u.cast.t===foe,u.cast&&[u.cast.tile,!!u.cast.t]);
setup();ally.x=9;ally.y=9;foe.st.stun=2;far.x=5;far.y=2;far.st.stun=2;foe.meter=far.meter=95;await cpu(u,['meteor']);{const f=u.cast&&aoeFootprint(u,R('meteor'),u.cast.tile).hit;ok('AI: leaves it on the ground over foes who are held',u.cast&&!u.cast.t&&f.has('4,3')&&f.has('5,2'),u.cast&&u.cast.tile)}
setup();ally.x=9;ally.y=9;foe.x=3;foe.y=3;far.x=5;far.y=3;foe.st.stun=far.st.stun=2;await cpu(u,['meteor']);{const f=u.cast&&aoeFootprint(u,R('meteor'),u.cast.tile).hit;ok('AI: aims at the empty hex between two foes',u.cast&&f.has('3,3')&&f.has('5,3'),u.cast&&u.cast.tile)}
setup();far.x=9;far.y=9;act(u,'meteor',null,{x:4,y:3},'spot');foe.max=foe.hp=60;{const fp=aoeFootprint(u,R('meteor'),{x:4,y:3}).tiles;await cpu(foe,[foe.attackId],1);ok('AI: steps out from under a cast',!fp.has(foe.x+','+foe.y),[foe.x,foe.y])}
return o});
r.forEach(x=>console.log(x));
await p.evaluate(()=>{});
// ---- the menu beside the tile, in a real battle: on screen, clear of the unit, the panels and the camera buttons, wherever the tile is
{const out=[];
for(const [w,h] of [[390,844],[844,390]]){await p.setViewportSize({width:w,height:h});await p.reload();await p.waitForTimeout(2500);
  await p.evaluate(()=>{document.getElementById('shell').style.display='none';begin()});await p.waitForTimeout(2500);
  const res=await p.evaluate(async()=>{for(let i=0;i<80&&(busy||isAI(active));i++)await new Promise(r=>setTimeout(r,250));const m=active,f=units.find(x=>x.team==='E'&&x.hp>0),bad=[];let n=0;m.ab=m.ab.concat('entangle');m.mana=m.manaMax=99;AB.entangle.r=9;
    const spots=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&inRange(m,LO.resolve(m,AB.entangle),x,y))spots.push([x,y]);
    const hits=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
    for(const [x,y] of spots){f.x=x;f.y=y;mode='entangle';preview=null;render();await tap(x,y);const e=document.getElementById('ask');if(getComputedStyle(e).display==='none'){bad.push([x,y,'none']);continue}n++;
      const r=e.getBoundingClientRect();if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)bad.push([x,y,'off']);
      for(const q of ['#hint','#cards','#acts','.zm']){const o=document.querySelector(q);if(o&&o.offsetHeight&&hits(r,o.getBoundingClientRect()))bad.push([x,y,q])}
      const el=document.elementFromPoint((r.left+r.right)/2,r.top+15);if(!e.contains(el))bad.push([x,y,'covered',el&&(el.id||el.className)])}
    const [x,y]=spots[Math.floor(spots.length*.6)];f.x=x;f.y=y;mode='entangle';preview=null;render();await tap(x,y);return{n,bad,x,y}});
  out.push((res.n>5&&!res.bad.length?'PASS ':'FAIL ')+'the menu sits on the open board, '+w+'x'+h+' ('+res.n+' tiles)'+(res.bad.length?' '+JSON.stringify(res.bad.slice(0,8))+' of '+res.bad.length:''));
  if(process.env.SHOT){await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOT.replace('.png','_'+w+'.png')})}
  const cast=await (async()=>{await p.click('#ask button:nth-child(1)');await p.waitForTimeout(300);return p.evaluate(()=>!!(active.cast&&active.cast.t))})();out.push((cast?'PASS ':'FAIL ')+'pressing Follow casts it, '+w+'x'+h)}
out.forEach(x=>{console.log(x);r.push(x)})}
// ---- the simulator loads with the same rules
await p.goto(base.replace('index.html','sim.html'));await p.waitForTimeout(2000);
console.log((errs.length?'FAIL':'PASS')+' no page errors'+(errs.length?' '+errs.slice(0,4).join(' | '):''));
await b.close();const bad=r.filter(x=>x.startsWith('FAIL')).length+(errs.length?1:0);console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0)})();
