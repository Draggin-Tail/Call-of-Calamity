// Phase 4 skills, first group (design/bard_kit.md, warlord_kit.md, bulwark_kit.md): instruments on Magic, verses, Crescendo, the
// new statuses, Warlord doctrines, banner, Pincer, Command Strike, Overrun, Hold the Line's Zone of Control and the Phalanx Wall.
// Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tkits.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
// A fresh fight on open ground, with the AI switched off so each check moves the units itself. Returns nothing; page globals do the rest.
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{Battle.start({playerBuilds:mine.map(toBuild),enemyBuilds:theirs.map(toBuild),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  Math.random=()=>0.5;
});
const run=fn=>p.evaluate(fn);

let r=await run(async()=>{setup(['bard','warrior'],['warrior','warrior']);const [bd,al,f1,f2]=units;const A=LO.resolve(bd,AB[bd.attackId]);
  P(bd,3,3);P(f1,4,3);P(al,2,3);const v0=bd.verse||0;await cast(bd,bd.attackId,f1);const v1=bd.verse;await cast(bd,'war_drums',null,{x:3,y:3});
  return{stat:A.parts[0].stat,v0,v1,v2:bd.verse,emp:al.st.empowered,rage:al.st.rage,spd:LO.speedMod(al)}});
ok('an instrument attack runs on Magic',r.stat==='magic',r);
ok('the instrument attack and a song each bank a verse',r.v0===0&&r.v1===1&&r.v2===2,r);
ok('War Drums: Empowered and Rage, no speed',r.emp>0&&r.rage>0&&r.spd===0,r);

r=await run(async()=>{const [bd,al,f1]=units;const pa0=LO.partValues(al,{parts:[{stat:'physical',k:1}]})[0].v;const s0=LO.stacks(al,'rage');hurt(f1,al,10,{k:'dmg'},'x');
  return{pa0,pa:al.pa,s0,s1:LO.stacks(al,'rage'),pa1:LO.partValues(al,{parts:[{stat:'physical',k:1}]})[0].v}});
ok('Rage adds 10% Physical a stack and gains one when struck',Math.abs(r.pa0-r.pa*(1+.1*r.s0))<.01&&r.s1===r.s0+1&&r.pa1>r.pa0,r);

r=await run(async()=>{setup(['bard'],['warrior','warrior']);const [bd,f1,f2]=units;P(bd,3,3);P(f1,5,3);P(f2,5,4);bd.verse=6;const h0=f1.hp;await cast(bd,'crescendo',null,{x:5,y:3});const full={d:h0-f1.hp,dis:f1.st.disrupt,v:bd.verse};
  f1.st.disrupt=0;bd.verse=2;const h1=f1.hp;await cast(bd,'crescendo',null,{x:5,y:3});return{full,low:{d:h1-f1.hp,dis:f1.st.disrupt}}});
ok('Crescendo spends the verses, hits harder with more, and Disrupts at six',r.full.v===0&&r.full.dis>0&&!r.low.dis&&r.full.d>r.low.d,r);

r=await run(async()=>{const f=units[1];turn(f);f.cd={x:2};f.st.disrupt=2;endTurn(true);const a=f.cd.x;f.st.disrupt=0;turn(f);f.cd={x:2};endTurn(true);return{a,b:f.cd.x}});
ok('Disrupt stops cooldowns counting down',r.a===2&&r.b===1,r);

r=await run(()=>{setup(['warrior'],['warrior']);const u=units[0],w=u.ab.find(a=>(AB[a].tags||[]).includes('weapon'));const a0=cost(u,u.attackId),w0=cost(u,w);u.st.dizzy=1;return{d:cost(u,u.attackId)-a0,w:cost(u,w)-w0,m:moveRange(u),m2:(u.st.quick=2,moveRange(u))}});
ok('Dizzy: +1 AP on the Attack and weapon skills; Quick: +1 Move',r.d===1&&r.w===1&&r.m2===r.m+1,r);

r=await run(async()=>{setup(['bard'],['warrior','warrior','warrior']);const [bd,f1,f2,f3]=units;P(bd,2,3);P(f1,4,3);P(f2,5,3);P(f3,4,4);const seq=[0,.2,.4];let i=0;const old=Math.random;Math.random=()=>seq[i++%3];await cast(bd,'fickle_song',null,{x:4,y:3});Math.random=old;
  return[f1,f2,f3].map(f=>['slow','wither','blind','silence','root','dizzy','disrupt'].filter(k=>f.st[k]>0).join())});
ok('Fickle Refrain rolls separately for each foe',r.every(x=>x)&&new Set(r).size>1,r);

// ---- Warlord ----
r=await run(async()=>{setup(['warlord','warrior'],['warrior','warrior']);const [wl,al]=units;P(wl,0,0);P(al,6,6);const m0=moveRange(al),ar=()=>LO.mitigationPct(units[2],al,{k:'dmg',parts:[{stat:'physical',k:1}]});const a0=ar();
  await cast(wl,'bastion',wl);const bas={m:moveRange(al),a:ar(),dm:LO.dealtMult(al),self:wl.st.doc_bastion};await cast(wl,'blitz',wl);const blz={b:al.st.doc_blitz,old:al.st.doc_bastion,dm:LO.dealtMult(al)};
  await cast(wl,'bastion',wl);P(wl,5,5);P(al,5,6);banners.push({x:5,y:6,team:'P',owner:wl,turns:3});syncField();const ban={cost:al.st.doc_bastion_cost,on:al.st.doc_bastion};
  directLoss(wl,9999,null);return{m0,a0,bas,blz,ban,dead:{on:al.st.doc_bastion,c:al.st.doc_bastion_cost,bn:banners.length}}});
ok('a doctrine covers every ally with its bonus and its drawback',r.bas.self===1&&r.bas.a===r.a0+20&&r.bas.m===Math.max(1,r.m0-2)&&r.bas.dm===0.85,r);
ok('a new doctrine replaces the old one',r.blz.b===1&&!r.blz.old&&r.blz.dm===1.2,r);
ok('allies beside the banner keep the bonus and lose the drawback',r.ban.on===1&&!r.ban.cost,r);
ok('the doctrine and banner end when the Warlord falls',!r.dead.on&&!r.dead.c&&r.dead.bn===0,r);

r=await run(async()=>{setup(['warlord','warrior'],['warrior','warrior']);const [wl,al,f1,f2]=units;await cast(wl,'blitz',wl);P(wl,3,3);P(f1,4,3);P(al,6,6);f1.hp=1;turn(wl);spent=3;act(wl,wl.attackId,f1);const s=spent,c=cost(wl,wl.attackId);return{s,c}});
ok('Blitz: a kill returns 1 AP',r.s===3+r.c-1,r);

r=await run(async()=>{setup(['warlord','warrior','warrior'],['warrior']);const [wl,a1,a2,f]=units;P(wl,3,3);P(f,4,3);P(a1,2,3);P(a2,1,3);await cast(wl,'command_strike',f);const o={a1:a1.st.orders||0,a2:a2.st.orders||0};
  const h0=f.hp;P(a1,0,6);await cast(wl,'pincer',f);const d0=h0-f.hp;const F=LO.farSide(wl,f);P(a1,F.x,F.y);const h1=f.hp;f.meter=50;await cast(wl,'pincer',f);return{o,d0,d1:h1-f.hp,m:f.meter}});
ok('Command Strike orders the closest ally only',r.o.a1===1&&r.o.a2===0,r);
ok('Pincer: more damage and stagger with an ally on the far side',r.d1>r.d0&&r.m===25,r);

r=await run(async()=>{setup(['warlord'],['warrior']);const [wl,f]=units;P(wl,2,3);P(f,3,3);const h=f.hp;await cast(wl,'overrun',null,{x:3,y:3});return{x:wl.x,y:wl.y,fx:f.x,d:h-f.hp}});
ok('Overrun strikes and shoves, and the Warlord charges down the line',r.d>0&&r.fx===4&&r.x===5&&r.y===3,r);

r=await run(async()=>{setup(['warlord','warrior'],['warrior']);const [wl,al]=units;P(wl,3,3);P(al,4,3);al.hp=100;al.st.slow=2;await cast(wl,'rally_cry',null,{x:3,y:3});return{hp:al.hp,s:al.st.slow}});
ok('Rallying Cry heals and sheds an affliction',r.hp>100&&!r.s,r);

r=await run(async()=>{setup(['warlord'],['warrior']);const [wl,f]=units;await cast(wl,'skirmish',wl);P(wl,3,3);P(f,4,3);turn(wl);act(wl,wl.attackId,f);const can=wl.freeStep,t=[...stepMap(wl).keys()];mode='step';preview={x:2,y:3};const s=spent;await confirmAct();return{can,n:t.length,x:wl.x,free:spent===s,again:wl.freeStep}});
ok('Skirmish: a free 1-hex step after attacking',r.can===true&&r.n>=4&&r.x===2&&r.free&&!r.again,r);

// ---- Bulwark ----
r=await run(async()=>{setup(['bulwark'],['warrior','warrior']);const [bw,f,f2]=units;P(bw,3,3);P(f,4,3);P(f2,0,6);await cast(bw,'hold',bw);let h=f.hp;turn(f);await moveTo(f,5,3);const first=h-f.hp;P(f,4,3);h=f.hp;turn(f);await moveTo(f,5,3);const again=h-f.hp;
  bw.zoneHit=null;P(f,4,3);h=f.hp;forcedMove(f,bw,1,'push');const pushed=h-f.hp;bw.st.stun=1;P(f,4,3);h=f.hp;turn(f);await moveTo(f,5,3);const stunned=h-f.hp;
  bw.st.stun=0;bw.wpn=Object.assign({},bw.wpn,{ranged:1,r:4});P(f,4,3);h=f.hp;turn(f);await moveTo(f,5,3);return{up:bw.st.holdline,first,again,pushed,stunned,ranged:h-f.hp,why:LO.weaponBlocked(bw,AB.hold)}});
ok('Hold the Line: leaving the zone draws a blow',r.up>0&&r.first>0,r);
ok('once per foe per round',r.again===0,r);
ok('forced movement, a stunned owner and a ranged weapon draw none',r.pushed===0&&r.stunned===0&&r.ranged===0&&!!r.why,r);

r=await run(async()=>{setup(['bulwark','warrior'],['warrior']);const [bw,al,f]=units;P(bw,3,3);P(al,5,2);P(f,7,3);await cast(bw,'phalanx',null,{x:4,y:3});const w=walls.map(q=>[q.x,q.y]);const foeCan=w.filter(([x,y])=>reach(f,12).has(x+','+y)).length,allyCan=w.filter(([x,y])=>!at(x,y)&&reach(bw,12).has(x+','+y)).length;
  const sh=al.st.shield,un=al.st.unmovable;const zs=LO.zoneStrikers(f,{x:al.x,y:al.y},alive(),dist,walls,9).length+LO.zoneStrikers(f,{x:6,y:2},alive(),dist,walls,9).length;
  turn(bw);LO.fieldTick(walls,bw);const n1=walls.length;LO.fieldTick(walls,bw);return{n:w.length,w,foeCan,allyCan,sh,un,al:[al.x,al.y],zs,n1,n2:walls.length}});
ok('Phalanx Wall: three tiles foes cannot enter and allies can',r.n===3&&r.foeCan===0&&r.allyCan>0,r);
ok('allies in the wall gain barrier, Immovable and a zone',r.sh>0&&r.un>0&&r.zs>0,r);
ok('the wall stands for two of the Bulwark\'s turns',r.n1===3&&r.n2===0,r);

r=await run(async()=>{setup(['bulwark'],['warrior']);const [bw,f]=units;P(bw,3,3);P(f,4,3);const d=async(a,s)=>{f.hp=500;f.st.wither=0;bw.st.shield=s;await cast(bw,a,f);return 500-f.hp};return{r0:await d('rampart_strike',0),r12:await d('rampart_strike',12),c0:await d('crushing',0),c12:await d('crushing',12)}});
ok('Rampart Strike and Crushing Blow grow with the shield held',r.r12>r.r0&&r.c12>r.c0,r);

r=await run(async()=>{setup(['bulwark','bulwark'],['warrior']);const [a,b2,f]=units;P(a,3,3);P(b2,5,3);P(f,4,3);await cast(a,'hold',a);await cast(b2,'hold',b2);const hits=[];const old=resolveAct;window.resolveAct=(u,id,t,tl)=>{hits.push(units.indexOf(u));return old(u,id,t,tl)};turn(f);await moveTo(f,4,5);window.resolveAct=old;return hits});
ok('leaving two units\' zones draws a blow from each',r.includes(0)&&r.includes(1)&&r.length===2,r);

r=await run(()=>{const w=id=>LO.weaponOf(id),ins=Object.keys(GAME_DATA.gear).filter(id=>GAME_DATA.gear[id].weapon&&GAME_DATA.gear[id].weapon.family==='instrument');
  return ins.map(id=>({id,hy:!!w(id).hybrid,p:LO.attackParts(w(id)).map(p=>p.stat+(p.element?':'+p.element:'')).join('+')}))});
ok('instrument attacks are elementless Magic; only the Bladed Harp line splits half Physical',r.length>1&&r.every(x=>x.p===(x.id.includes('bladed_harp')?'physical+magic':'magic')),r);

// ---- a whole fight run by the AI, to catch crashes ----
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['bulwark','warlord','bard'].map(mk),enemyBuilds:['bulwark','warlord','bard'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,log:LOG.length}));
ok('an AI fight between the three kits runs without errors',r.turns>10&&!errs.length,{r,errs:errs.slice(0,3)});
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
