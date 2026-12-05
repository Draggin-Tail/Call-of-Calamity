// Phase 4 skills, first group (design/bard_kit.md, warlord_kit.md, bulwark_kit.md): instruments on Magic, verses, Crescendo, the
// new statuses, Warlord doctrines, banner, Pincer, Command Strike, Overrun, Hold the Line's Zone of Control and the Phalanx Wall.
// Entry classes (entry_classes_kit.md): Parry, Feral, Blind's crit loss, Triage, the leap, regen length and the stack riders.
// The archer family: arrows, Aim and Focus, weapon needs, chain traps and oil, and an AI fight between them.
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

// ---- entry classes ----
r=await run(async()=>{setup(['squire'],['warrior','warrior']);const [sq,f]=units;P(sq,3,3);P(f,4,3);await cast(sq,'brace',sq);const on=sq.st.parry;
  const h0=sq.hp,g0=f.hp;await cast(f,f.attackId,sq);const first={d:h0-sq.hp,back:g0-f.hp,left:sq.st.parry};const h1=sq.hp,g1=f.hp;await cast(f,f.attackId,sq);
  const second={d:h1-sq.hp,back:g1-f.hp};sq.st.parry=1;turn(sq);endTurn(true);const kept=sq.st.parry;return{on,first,second,kept}});
ok('Parry halves the next melee hit and strikes back, once',r.on===1&&r.first.back>0&&r.first.left===0&&r.second.back===0&&r.first.d<r.second.d,r);
ok('Parry outlasts the end of its owner\'s turn',r.kept===1,r);

r=await run(async()=>{setup(['squire'],['archer']);const [sq,f]=units;P(sq,1,3);P(f,4,3);sq.st.parry=1;const g=f.hp;await cast(f,f.attackId,sq);return{p:sq.st.parry,g:g-f.hp}});
ok('a shot from range does not trigger Parry',r.p===1&&r.g===0,r);

r=await run(()=>{setup(['scout'],['warrior']);const u=units[0],A={k:'dmg',parts:[{stat:'physical',k:1,weapon:1}]};u.crit=50;const c0=LO.critChance(u,A,false);u.st.blind=1;const c1=LO.critChance(u,A,false);u.st.blind=0;u.st.feral=2;const m=LO.critMult(u);LO.spendCritStatus(u);return{c0,c1,m,after:u.st.feral,base:LO.critMult(u)}});
ok('Blind takes 20 crit; Feral makes the next crit x2.5 and is spent',r.c0-r.c1===20&&r.m===2.5&&r.after===0&&r.base===1.5,r);

r=await run(async()=>{setup(['scout'],['warrior']);const [sc,f]=units;P(sc,3,3);P(f,4,3);sc.wpn=Object.assign({},sc.wpn,{r:1,ranged:false});await cast(sc,'hit_and_fade',f);
  const at={x:sc.x,y:sc.y},fer=sc.st.feral,m=stepMap(sc),far=[...m.keys()].map(k=>k.split(',').map(Number)).sort((a,b)=>dist({x:b[0],y:b[1]},f)-dist({x:a[0],y:a[1]},f))[0];
  const max=Math.max(...[...m.keys()].map(k=>{const [x,y]=k.split(',').map(Number);return dist(at,{x,y})}));active=sc;mode='step';preview={x:far[0],y:far[1]};window.isAI=()=>false;busy=false;await confirmAct();return{at,fer,max,now:{x:sc.x,y:sc.y},far,free:!!sc.freeStep}});
ok('Hit and Fade stays put, grants Feral and offers a free leap of up to 2',r.at.x===3&&r.fer===2&&r.max===2&&r.now.x===r.far[0]&&r.now.y===r.far[1]&&!r.free,r);

r=await run(async()=>{setup(['acolyte','warrior'],['warrior']);const [ac,al]=units;P(ac,3,3);P(al,2,3);al.hp=al.max-20;const h0=al.hp;await cast(ac,'salve',al);const low=al.hp-h0;al.hp=100;const h1=al.hp;await cast(ac,'salve',al);return{low,high:al.hp-h1}});
ok('Salve heals up to 25% more on a badly hurt target',r.high>=Math.round(r.low*1.2)&&r.high<=Math.ceil(r.low*1.26),r);

r=await run(async()=>{setup(['acolyte','warrior'],['warrior']);const [ac,al]=units;P(ac,3,3);P(al,2,3);await cast(ac,'ward_light',al);const e=al.st.regen.n;al.st.regen=null;await cast(ac,'soothing_circle',null,{x:3,y:3});return{e,al:al.st.regen&&al.st.regen.inst.length,me:ac.st.regen&&ac.st.regen.inst.length,n:al.st.regen&&al.st.regen.n}});
ok('Elixir and Soothing Circle regenerate for 4 turns, once each',r.e===4&&r.n===4&&r.al===1&&r.me===1,r);

r=await run(async()=>{setup(['apprentice','squire'],['warrior']);const [ap,sq,f]=units;P(ap,3,3);P(f,5,3);P(sq,2,3);await cast(ap,'spark',f);const sk=f.st.shock>0;await cast(ap,'ember',f);await cast(ap,'chill',f);await cast(sq,'rally',ap);turn(ap);const sc=cost(ap,'spark');
  const s={sk,sc:f.st.scorched>0,fb:f.st.frostbite>0,ch:f.st.chill>0,h:ap.st.haste,q:ap.st.quick};setup(['scout'],['warrior']);const [u,g]=units;P(u,3,3);P(g,4,3);await cast(u,'pocket_sand',g);s.sand=[g.st.blind,g.st.slow,g.st.wither];u.st.quick=0;turn(u);noteAbility(u,'quickstep');s.qs=u.st.quick;return s});
ok('Spark shocks, Ember scorches, Chill frostbites, Rally gives Quick',r.sk&&r.sc&&r.fb&&r.ch&&r.h>0&&r.q>0,r);
ok('Pocket Sand blinds, slows and withers; Quickstep gives Quick',r.sand.every(x=>x>0)&&r.qs>0,r);

// ---- the archer family (design/archer_kit.md, marksman_kit.md, tracker_kit.md) ----
r=await run(async()=>{setup(['archer'],['warrior','warrior']);const [u,f,g]=units;P(u,2,3);P(f,5,3);P(g,6,3);const range=LO.resolve(u,AB.rapid_fire).r;
  u.arrow=null;await cast(u,'barbed_arrows',u);const on=u.arrow;const h0=f.hp;await cast(u,'rapid_fire',f);const barbed=LO.dotInsts(f.st.bleed||[]).length;await cast(u,'barbed_arrows',u);const off=u.arrow;
  u.arrow='broadhead';const br=LO.resolve(u,AB[u.attackId]).r;u.arrow=null;const pl=LO.resolve(u,AB[u.attackId]).r;
  f.hp=1;turn(u);u.shotList=[f,f,f];const g0=g.hp;act(u,'rapid_fire',f);return{range,on,off,barbed,br,pl,dead:f.hp,over:g0-g.hp,hit:h0}});
ok('Rapid Fire takes the bow\'s range; Barbed bleeds once a shot; arrows toggle',r.range===5&&r.on==='barbed'&&r.off===null&&r.barbed===3,r);
ok('Broadhead loses a hex; shots left over after a kill find another foe',r.br===r.pl-1&&r.dead===0&&r.over>0,r);

r=await run(async()=>{setup(['archer'],['warrior','warrior','warrior']);const [u,f,g]=units;P(u,1,3);P(f,5,3);P(g,6,3);const h=f.hp,i=g.hp;await cast(u,'volley',null,{x:5,y:3});return{mid:h-f.hp,rim:i-g.hp}});
ok('Volley hits the rim for less than the middle',r.rim>0&&r.rim<r.mid,r);

r=await run(async()=>{setup(['marksman'],['warrior','warrior']);const [u,f]=units;P(u,1,3);P(f,5,3);const r0=LO.resolve(u,AB.snap_shot).r,c0=cost(u,'deadeye');
  for(let n=0;n<3;n++)await cast(u,'steady_aim',u);const A=LO.resolve(u,AB.snap_shot),a3={aim:u.aim,r:A.r,focus:u.st.focus,crit:LO.critChance(u,A,false),c:cost(u,'deadeye')};
  await cast(u,'snap_shot',f);const after={aim:u.aim,focus:u.st.focus};await cast(u,'snipe',f);const spent=u.aim;u.aim=2;turn(u);await moveTo(u,2,3);return{r0,c0,a3,after,spent,moved:u.aim}});
ok('Aim stacks to 3 and adds range; the third gives Focus, a sure crit',r.a3.aim===3&&r.a3.r===r.r0+3&&r.a3.focus>0&&r.a3.crit===100,r);
ok('Deadeye is cheaper with Aim; Focus and Snipe spend; moving loses Aim',r.a3.c===r.c0-1&&!r.after.focus&&r.spent===0&&r.moved===0,r);

r=await run(()=>{setup(['marksman'],['warrior']);const u=units[0];u.wpn=Object.assign({},u.wpn,{family:'sword',r:1,ranged:false});return{no:LO.weaponBlocked(u,AB.snipe),sl:LO.weaponBlocked(u,AB.slash)}});
ok('a shot needs a bow or crossbow; Slash needs a blade',r.no!==''&&r.sl==='',r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f,g]=units;P(u,1,3);P(f,7,3);P(g,7,6);await cast(u,'bear_trap',null,{x:4,y:3});await cast(u,'explosive_trap',null,{x:5,y:3});const set=traps.length;
  const h=f.hp;turn(f);await moveTo(f,4,3);return{set,left:traps.length,dmg:h-f.hp,pin:f.st.pin}});
ok('stepping on one chain trap sets off its neighbours',r.set===2&&r.left===0&&r.dmg>0&&r.pin>0,r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f]=units;P(u,1,3);P(f,7,3);for(const [a,x] of [['bear_trap',3],['flash_trap',4],['oil_trap',5],['explosive_trap',2]]){await cast(u,a,null,{x,y:5})}return{n:traps.length,first:traps.some(t=>t.a==='bear_trap')}});
ok('a Tracker keeps three chain traps; the oldest makes way',r.n===3&&!r.first,r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f]=units;P(u,1,3);P(f,7,3);await cast(u,'oil_trap',null,{x:4,y:3});turn(f);await moveTo(f,4,3);const oiled=oils.length,h=f.hp;CUR={u,a:'x'};applyFx(f,{burn:[1,1]});return{oiled,flare:h-f.hp,left:oils.length}});
ok('Burn sets the oil underfoot alight',r.oiled>0&&r.flare>0&&r.left===r.oiled-1,r);

// ---- a whole fight run by the AI, to catch crashes ----
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['bulwark','warlord','bard','squire','scout'].map(mk),enemyBuilds:['squire','scout','acolyte','apprentice','bulwark'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,log:LOG.length}));
ok('an AI fight between the new kits runs without errors',r.turns>10&&!errs.length,{r,errs:errs.slice(0,3)});
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['archer','marksman','tracker','warrior','acolyte'].map(mk),enemyBuilds:['tracker','archer','marksman','bulwark','scout'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));
ok('an AI fight between the archer kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
