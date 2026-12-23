// Phase 4 skills, first group (design/bard_kit.md, warlord_kit.md, bulwark_kit.md): instruments on Magic, verses, Crescendo, the
// new statuses, Warlord doctrines, banner, Pincer, Command Strike, Overrun, Hold the Line's Zone of Control and the Phalanx Wall.
// Entry classes (entry_classes_kit.md): Parry, Feral, Blind's crit loss, Triage, the leap, regen length and the stack riders.
// The archer family: arrows, Aim and Focus, weapon needs, chain traps and oil, and an AI fight between them.
// The healers: Triage, Blessing, holy ground, Tranquility, Thorn Whip, totems and their echo network, and an AI fight.
// The casters: Freeze and Static, the Gravity Well, enchantments, Madness, corpses and minions, and an AI fight.
// The front line: Warrior stances, Berserker Rage, Sentinel wards, and an AI fight.
// Monk Flow, Rogue coatings, Spirit Link, Vantage and Featherfall, contracts, Shadowmage rifts and Charge, and an AI fight.
// Knights and casters: Judged, Crimson Debt, Rupture, Storm Charge, the Rod and Storm, songs, and an AI fight.
// Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tkits.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
// A fresh fight on open ground, with the AI switched off so each check moves the units itself. Returns nothing; page globals do the rest.
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  Math.random=()=>0.5;
});
const run=fn=>p.evaluate(fn);

// Tier 11 weapons (design/gear_tiers_11.md): elemental damage on weapon hits, the signature status once a turn, resistance, and an AI fight.
const t11=await run(async()=>{const arm=(el)=>{const b=toBuild('warrior');b.gear={MainHand:'t11_'+el+'_iron_sword'};b.level=50;return b};
  setup([arm('fire')],['warrior','warrior']);const [w,f]=units;P(w,3,3);P(f,4,3);w.crit=0;const h0=f.hp;LOG.length=0;await cast(w,w.attackId,f);
  const ev=LOG.filter(e=>e.ev==='dmg'&&e.ab==='weapon_fire').length,burn=f.st.burn&&LO.dotTotal(f.st.burn);await cast(w,w.attackId,f);const burn2=f.st.burn&&LO.dotTotal(f.st.burn);
  const el={};for(const e of GAME_DATA.gearTiers.elite.elements){setup([arm(e)],['warrior']);const [a,t]=units;P(a,3,3);P(t,4,3);await cast(a,a.attackId,t);el[e]=!!t.st[CR.weaponElements[e].status]}
  return{ev,burn,burn2,el}});
ok('a tier 11 sword adds fire damage and Burn, once a turn per target',t11.ev===1&&t11.burn>0&&t11.burn2===t11.burn,t11);
ok('each element lands its status',Object.values(t11.el).every(Boolean),t11.el);
const t11b=await run(async()=>{const els=GAME_DATA.gearTiers.elite.elements,mk=(c,i)=>{const b=toBuild(c);b.level=50;b.gear={MainHand:'t11_'+els[i]+'_iron_sword',Body:'t11_'+els[(i+3)%8]+'_plate_armor'};return b};
  Battle.start({playerBuilds:[0,1,2,3].map(i=>mk('warrior',i)),enemyBuilds:[4,5,6,7].map(i=>mk('warrior',i)),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});return units.every(u=>u.wpn.elem)});
ok('eight warriors start a fight in tier 11',t11b,t11b);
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
ok('a doctrine covers every ally with its bonus and its drawback',r.bas.self===1&&r.bas.a===r.a0+20&&r.bas.m===Math.max(1,r.m0-1)&&r.bas.dm===0.85,r);
ok('a new doctrine replaces the old one',r.blz.b===1&&!r.blz.old&&r.blz.dm===1.2,r);
ok('allies beside the banner keep the bonus and lose the drawback',r.ban.on===1&&!r.ban.cost,r);
ok('the doctrine and banner end when the Warlord falls',!r.dead.on&&!r.dead.c&&r.dead.bn===0,r);
r=await run(async()=>{setup(['warlord','warrior'],['warrior']);const [wl,a]=units;await cast(wl,'bastion',wl);syncField();a.st.parry=0;LO.stanceTurnStart(a);const p=a.st.parry||0;a.st.parry=0;LO.stanceTurnStart(wl);return{p,doc:a.st.doc_bastion}});
ok('Bastion: every ally gets a Parry as its turn starts',r.p>0,r);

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
ok('Pocket Sand blinds and slows, no Wither (retune 2026-12-19); Quickstep gives Quick',r.sand[0]===2&&r.sand[1]===1&&!r.sand[2]&&r.qs>0,r);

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
ok('a shot needs a bow or crossbow; Strike works with any weapon',r.no!==''&&r.sl==='',r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f,g]=units;P(u,1,3);P(f,7,3);P(g,7,6);await cast(u,'bear_trap',null,{x:4,y:3});await cast(u,'explosive_trap',null,{x:5,y:3});const set=traps.length;
  const h=f.hp;turn(f);await moveTo(f,4,3);return{set,left:traps.length,dmg:h-f.hp,pin:f.st.pin}});
ok('stepping on one chain trap sets off its neighbours',r.set===2&&r.left===0&&r.dmg>0&&r.pin>0,r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f]=units;P(u,1,3);P(f,7,3);for(const [a,x] of [['bear_trap',3],['flash_trap',4],['oil_trap',5],['explosive_trap',2]]){await cast(u,a,null,{x,y:5})}return{n:traps.length,first:traps.some(t=>t.a==='bear_trap')}});
ok('a Tracker keeps three chain traps; the oldest makes way',r.n===3&&!r.first,r);

r=await run(async()=>{setup(['tracker'],['warrior','warrior']);const [u,f]=units;P(u,1,3);P(f,7,3);await cast(u,'oil_trap',null,{x:4,y:3});turn(f);await moveTo(f,4,3);const oiled=oils.length,h=f.hp;CUR={u,a:'x'};applyFx(f,{burn:[1,1]});return{oiled,flare:h-f.hp,left:oils.length}});
ok('Burn sets the oil underfoot alight',r.oiled>0&&r.flare>0&&r.left===r.oiled-1,r);

// ---- the healers (design/cleric_kit.md, druid_kit.md, shaman_kit.md) ----
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,3,4);
  const P0=LO.base(cl,LO.resolve(cl,AB.radiant_surge));al.max=al.hp=1000;al.hp=500;await cast(cl,'radiant_surge',al);const surge=al.hp-500;
  al.hp=al.max-1;await cast(cl,'mend',al);const g=holyGround.map(q=>[q.x,q.y]);const g1=holyGround.length;
  al.hp=500;turn(al);fieldTurn(al);const regen=al.hp-500;
  return{P0,surge,g,g1,regen}});
ok('Radiant Surge doubles Triage (+50% at half HP)',r.surge===Math.round(Math.round(r.P0)*1.5),r);
ok('a wasted heal sanctifies the hex, which restores an ally there',r.g1===1&&r.g[0][0]===4&&r.regen>0,r);
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,4);P(f,5,3);cl.mana=50;
  await cast(cl,'smite',f);const b=cl.bless,ex=f.st.exalted;al.hp=100;P(al,4,3);const h=al.hp;await cast(al,al.attackId,f);const drink=al.hp-h;
  const m=cl.mana;al.hp=100;await cast(cl,'heal',al);const casting=cl.mana;return{b,ex,drink,free:m-casting,b2:cl.bless}});
ok('Smite banks a Blessing and lights the target: allies who hit it heal',r.b===1&&r.ex>0&&r.drink>0,r);
ok('the next heal spends the Blessing instead of mana',r.free===0&&r.b2===0,r);
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);await cast(cl,'hallow',null,{x:6,y:3});const n=holyGround.length,h=f.hp;turn(f);await moveTo(f,6,3);return{n,burn:h-f.hp}});
ok('Hallow covers a hex and its neighbours and burns a foe who walks in',r.n===7&&r.burn>0,r);
r=await run(async()=>{setup(['druid'],['warrior','warrior']);const [d,f,g]=units;P(d,2,3);P(f,4,3);P(g,6,6);const A=LO.resolve(d,AB.thorn_whip);
  await cast(d,'thorn_whip',null,{x:3,y:3});const a=500-f.hp;f.hp=500;f.st.spores=0;f.st.root=2;await cast(d,'thorn_whip',null,{x:3,y:3});const b=500-f.hp;
  await cast(d,'thorns',d);return{a,b,sp:f.st.spores,th:d.st.thorns,rg:!!d.st.regen,el:d.thornsEl}});
ok('Thorn Whip hits a Rooted foe harder and leaves Spores',r.a>0&&r.b>r.a&&r.sp>0,r);
ok('Briar Thorns gives Thorns of Nature with regeneration',r.th>0&&r.rg&&r.el==='nature',r);
r=await run(async()=>{setup(['shaman','warrior','warrior'],['warrior','warrior']);const [sh,a,b2,f,g]=units;P(sh,0,3);P(a,2,3);P(b2,5,3);P(f,7,0);P(g,7,6);
  await cast(sh,'ward_totem',null,{x:1,y:3});await cast(sh,'flame_totem',null,{x:2,y:4});await cast(sh,'tide_totem',null,{x:3,y:3});
  const n=totems.length,block=!!at(1,3),walk=reach(a).has('1,3');await cast(sh,'ward_totem',null,{x:4,y:3});const cap={n:totems.length,first:totems.some(t=>t.x===1&&t.y===3)};
  a.hp=200;b2.hp=200;await cast(sh,'spirit_mend',a);const echo={a:a.hp-200,b:b2.hp-200};
  a.st.shield=0;turn(a);P(a,4,4);fieldTurn(a);const ward=a.st.shield;a.mana=10;
  P(f,2,6);f.hp=200;f.st.shield=0;turn(f);fieldTurn(f);const burn=200-f.hp,sc=f.st.scorched>0;
  return{n,block,walk,cap,echo,ward,burn,sc,lift:LO.totemMult(totems,a,dist)}});
ok('totems stand in their hex and nobody walks onto them',r.n===3&&r.block&&!r.walk,r);
ok('a fourth totem replaces the oldest',r.cap.n===3&&!r.cap.first,r.cap);
ok('a heal echoes at half strength through linked totems',r.echo.a>0&&Math.abs(r.echo.b-r.echo.a/2)<=1,r);
ok('Ward Totem shields an ally as its turn starts; Flame Totem burns and Scorches a foe near it as its turn starts (no damage lift for allies)',r.ward>0&&r.burn>0&&r.sc&&r.lift===1,r);
r=await run(async()=>{setup(['shaman','warrior'],['warrior','warrior']);const [sh,al,f]=units;P(sh,1,3);P(al,5,3);P(f,3,5);
  await cast(sh,'tide_totem',null,{x:2,y:3});const t=totems[0],k=KILLS.length;P(f,3,3);const can=(turn(f),targets(f,f.attackId).includes(t));const h=t.hp;
  await cast(f,f.attackId,t);const hurtT=h-t.hp;t.hp=1;await cast(f,f.attackId,t);const gone=totems.length===0&&KILLS.length===k;
  return{can,hurtT,gone}});
ok('a foe can strike a totem and break it, which is no kill',r.can&&r.hurtT>0&&r.gone,r);

// ---- Wizard ----
r=await run(async()=>{setup(['wizard'],['warrior','warrior']);const [w,f,g]=units;P(w,1,3);P(f,4,3);P(g,7,6);for(let i=0;i<2;i++)await cast(w,'ice_blast',f);const two={c:LO.stacks(f,'chill'),z:f.st.freeze||0,fb:LO.stacks(f,'frostbite')};
  f.cast={a:'fire'};await cast(w,'ice_blast',f);return{two,c:LO.stacks(f,'chill'),z:f.st.freeze,cast:!!f.cast}});
ok('Ice Blast stacks Chill and Frostbite; the third Chill Freezes and breaks a cast',r.two.c===2&&!r.two.z&&r.two.fb===2&&r.c===0&&r.z>0&&!r.cast,r);
r=await run(async()=>{setup(['wizard'],['warrior','warrior']);const [w,f,g]=units;P(w,1,3);P(f,4,3);P(g,7,6);await cast(w,'bolt',null,{x:4,y:3});const a=LO.stacks(f,'static');await cast(w,'bolt',null,{x:4,y:3});let h=f.hp;await cast(w,'bolt',null,{x:4,y:3});const third=h-f.hp,s=LO.stacks(f,'static');
  f.st.static=0;f.stk.static=0;f.st.shock=0;f.stk.shock=0;h=f.hp;await cast(w,'bolt',null,{x:4,y:3});return{a,s,third,plain:h-f.hp}});
ok('Lightning stacks Static; the third discharges',r.a===1&&r.s===0&&r.third>r.plain*1.8,r);
r=await run(async()=>{setup(['wizard'],['warrior','warrior']);const [w,f,g]=units;P(w,0,3);P(f,6,3);P(g,7,6);await cast(w,'gravity_well',null,{x:5,y:3});const a={n:wells.length,x:f.x,y:f.y};
  P(f,6,3);turn(g);endTurn(true);const pulled=[f.x,f.y];P(f,5,3);turn(w);const h=f.hp;hurt(w,f,100,{k:'dmg',tags:['spell','magic']},'fire');const d=h-f.hp,h2=f.hp;wells.length=0;hurt(w,f,100,{k:'dmg',tags:['spell','magic']},'fire');return{a,pulled,d,plain:h2-f.hp}});
ok('Gravity Well drags to its centre, pulls at every turn end and strengthens your other spells',r.a.n===1&&r.a.x===5&&r.pulled[0]===5&&r.pulled[1]===3&&r.d>r.plain,r);
r=await run(async()=>{setup(['wizard'],['warrior','warrior']);const [w,f,g]=units;P(w,1,3);P(f,4,3);P(g,7,6);await cast(w,'twin',w);await cast(w,'fire',f);return{b:f.st.burn&&f.st.burn.inst.length,s:LO.stacks(f,'scorched')}});
ok('Twin Firebolt leaves a second Burn and a second Scorched',r.b===2&&r.s===2,r);
// ---- Enchanter ----
r=await run(async()=>{setup(['enchanter','warrior'],['warrior','warrior']);const [en,al,f,g]=units;P(en,1,3);P(al,3,3);P(f,4,3);P(g,7,6);let h=f.hp;await cast(al,al.attackId,f);const plain=h-f.hp;await cast(en,'flame_enchant',al);h=f.hp;await cast(al,al.attackId,f);const fl={d:h-f.hp,b:!!f.st.burn,s:f.st.scorched>0};
  await cast(en,'frost_enchant',al);return{plain,fl,one:[al.st.flame_enchant||0,al.st.frost_enchant>0]}});
ok('Flame Enchant adds fire damage, Burn and Scorched to weapon hits',r.fl.d>r.plain&&r.fl.b&&r.fl.s,r);
ok('an ally holds one enchantment at a time',!r.one[0]&&r.one[1],r);
r=await run(async()=>{setup(['enchanter','warrior','warrior'],['warrior']);const [en,a,b2,f]=units;P(en,3,3);P(a,4,3);P(b2,2,3);P(f,7,6);await cast(en,'storm_enchant',a);await cast(en,'mass_enchant',null,{x:3,y:3});return[en,a,b2].map(u=>u.st.storm_enchant>0)});
ok('Mass Enchant repeats the last enchantment on every ally close by',r.every(x=>x),r);
r=await run(async()=>{setup(['enchanter'],['wizard','warrior']);const [en,w,g]=units;P(en,1,3);P(w,4,3);P(g,7,6);await cast(en,'mind_fog',null,{x:4,y:3});const st={f:w.st.fatigue>0,m:w.st.madness>0,s:w.st.slow>0};P(en,7,0);const h=w.hp,m=w.mana;await cast(w,'arcane_ward',w);const free=h-w.hp;await cast(w,'fire',en);return{st,free,d:h-w.hp,spent:m-w.mana}});
ok('Mind Fog Fatigues, Slows and brings Madness, which makes spells hurt their caster',r.st.f&&r.st.m&&r.st.s&&r.free===0&&r.d>0,r);
r=await run(async()=>{setup(['enchanter'],['warrior','warrior']);const [en,f,g]=units;P(en,1,3);P(f,4,3);P(g,7,6);await cast(en,'stasis',f);return{p:f.st.pin>0,d:f.st.disrupt>0}});
ok('Stasis Pins and Disrupts',r.p&&r.d,r);
// ---- Necromancer ----
r=await run(async()=>{setup(['necro','warrior'],['warrior','warrior','warrior','warrior']);const [n,al,f,g,h2,i]=units;P(n,2,3);P(al,0,0);P(f,4,3);P(g,4,4);P(h2,7,6);const before={c:cost(n,'skel'),g:blockReason(n,'raise_golem'),b:blockReason(n,'corpse_burst')};
  directLoss(f,9999,null);directLoss(g,9999,null);const two={n:corpses.length,c:cost(n,'skel'),g:blockReason(n,'raise_golem')};turn(n);await summon(n,'skel',4,3);const pets=units.filter(u=>u.owner===n&&u.hp>0);return{before,two,pets:pets.length,cast:!!n.cast,left:corpses.length}});
ok('a corpse lets a raise happen at once for 1 AP; the Golem needs two',r.before.c===3&&r.before.g&&r.before.b&&r.two.n===2&&r.two.c===1&&!r.two.g&&r.pets===1&&!r.cast&&r.left===1,r);
r=await run(async()=>{const [n]=units;const sk=units.find(u=>u.owner===n&&u.hp>0);const ids=()=>units.filter(u=>u.owner===n&&u.hp>0).map(u=>u.minion);resolveSummon(n,'raise_archer',1,3);const two=ids().length,dead=corpses.length;resolveSummon(n,'skel',2,2);const cap={n:ids().length,first:sk.hp>0};resolveSummon(n,'raise_golem',3,2);directLoss(units.find(u=>u.owner===n&&u.hp>0),9999,null);return{two,cap,golem:ids().length,added:corpses.length-dead}});
ok('two minions at most, the oldest making way; the Golem takes both places; minions leave no corpse',r.two===2&&r.cap.n===2&&!r.cap.first&&r.golem===0&&r.added===0,r);
r=await run(async()=>{setup(['necro'],['warrior','warrior','warrior']);const [n,f,g,h2]=units;P(n,1,3);P(f,4,3);P(g,5,3);P(h2,7,6);directLoss(f,9999,null);const h=g.hp;await cast(n,'corpse_burst',null,{x:4,y:3});return{d:h-g.hp,gl:g.st.gloom>0,left:corpses.length}});
ok('Corpse Burst spends a corpse to hit the foes beside it',r.d>0&&r.gl&&r.left===0,r);

// ---- Disarm ----
r=await run(async()=>{setup(['rogue','warrior'],['warrior','warrior']);const [ro,al,f,g]=units;P(ro,3,3);P(f,4,3);const snap=()=>({id:f.attackId,ab:f.ab[0],fam:f.wpn.family,pa:f.pa,c:blockReason(f,'cleave'),war:blockReason(f,'step_in'),n:f.ab.length});
  const a=snap();f.st.disarm=1;const b=snap();const h=al.hp;P(al,5,3);await cast(f,f.attackId,al);const hit=h-al.hp;f.st.disarm=0;return{a,b,hit,c:snap()}});
ok('Disarm leaves a unit bare-handed: it punches, loses the weapon\'s stats and blade skills, keeps the rest',r.b.id==='atk_unarmed'&&r.b.ab==='atk_unarmed'&&r.b.fam==='fist'&&r.b.pa<r.a.pa&&!!r.b.c&&!r.b.war&&r.b.n===r.a.n&&r.hit>0,r);
ok('the weapon returns when Disarm ends',r.c.id===r.a.id&&r.c.pa===r.a.pa&&!r.c.c,r);

// ---- Warrior stances ----
r=await run(async()=>{setup(['warrior','squire'],['warrior','warrior']);const [w,al,f,g]=units;P(w,3,3);P(f,4,3);const arm=()=>LO.mitigationPct(f,w,{k:'dmg',parts:[{stat:'physical',k:1}]});const a0=arm();
  await cast(w,'riposte_stance',w);const rp={st:w.st.stance_riposte,pa:w.st.parry,dm:LO.dealtMult(w)};w.st.parry=0;turn(w);LO.stanceTurnStart(w);const renewed=w.st.parry;
  await cast(w,'breaker_stance',w);const br={r:w.st.stance_riposte,b:w.st.stance_breaker,pa:w.st.parry,a:arm()};await cast(w,'cleave',f);const ex=LO.stacks(f,'exposed');f.st.exposed=0;f.stk={};await cast(w,w.attackId,f);const atk=f.st.exposed||0;
  TA.stripBuffs(w,9,null);const kept=w.st.stance_breaker;await cast(w,'breaker_stance',w);return{a0,rp,renewed,br,ex,atk,kept,left:LO.stanceOf(w)}});
ok('Riposte Stance gives Parry, renews it and deals 15% less',r.rp.st===1&&r.rp.pa===1&&r.renewed===1&&r.rp.dm===0.85,r);
ok('stances swap; Breaker costs armor and adds Exposed on weapon skills, not the Attack',!r.br.r&&r.br.b===1&&!r.br.pa&&r.br.a<r.a0&&r.ex===2&&r.atk===0,r);
ok('a stance cannot be dispelled and the same skill leaves it',r.kept===1&&r.left===null,r);
r=await run(async()=>{setup(['warrior'],['warrior']);const [w,f]=units;P(w,1,3);P(f,5,3);const r0=LO.resolve(w,AB.shield_charge).r;await cast(w,'vanguard_stance',w);const r1=LO.resolve(w,AB.shield_charge).r,mv=LO.resolve(w,AB.step_in).mv;
  turn(w);LO.stanceTurnStart(w);const h=f.hp;const c=act(w,'shield_charge',f);if(c&&c.then)await c;const moved={x:w.x,hex:w.hexMoved,used:w.vanStruck,d:h-f.hp};const h1=f.hp;const c2=act(w,'shield_charge',f);if(c2&&c2.then)await c2;return{r0,r1,mv,moved,second:h1-f.hp}});
ok('Vanguard: gap closers reach 1 further',r.r1===r.r0+1&&r.mv===4,r);
ok('Vanguard: the first strike after moving 2+ hexes hits harder, only once',r.moved.x===4&&r.moved.hex>=2&&r.moved.used===true&&r.moved.d>r.second&&r.second>0,r);
r=await run(async()=>{setup(['warrior','squire'],['warrior']);const [w,al,f]=units;P(w,1,3);P(al,4,3);P(f,8,6);turn(w);const m=slipMap(w,'step_in');return{n:m.size,beside:[...m.keys()].every(k=>{const [x,y]=k.split(',').map(Number);return[al,f].some(o=>dist(o,{x,y})===1)})}});
ok('Intercept dashes beside a foe or an ally',r.n>0&&r.beside,r);

// ---- Berserker ----
r=await run(async()=>{setup(['berserker'],['warrior']);const [z,f]=units;z.hp=z.max=1000;P(z,3,3);P(f,4,3);for(let i=0;i<8;i++)hurt(f,z,5,{k:'dmg'},'x');const high=LO.stacks(z,'rage');z.hp=400;for(let i=0;i<8;i++)hurt(f,z,5,{k:'dmg'},'x');const low=LO.stacks(z,'rage');z.hp=900;hurt(f,z,5,{k:'dmg'},'x');
  const kept=LO.stacks(z,'rage');z.st.rage=0;z.stk={};const h=z.hp;await cast(z,'open_vein',z);const vein={n:LO.stacks(z,'rage'),paid:h-z.hp};z.hp=3;await cast(z,'open_vein',z);return{high,low,kept,vein,floor:z.hp,pp:z.painPower/z.pa}});
ok('Rage: a Berserker gains it when struck, 4 stacks, 6 while Bloodied, never lost to healing',r.high===4&&r.low===6&&r.kept===6,r);
ok('Open a Vein pays 10% of max HP for 2 Rage and never kills',r.vein.n===2&&r.vein.paid===100&&r.floor===1&&Math.abs(r.pp-0.08)<0.002,r);
r=await run(async()=>{setup(['berserker'],['warrior']);const [z,f]=units;P(z,1,3);P(f,4,3);await cast(z,'reaving_charge',f);return{x:z.x,fe:z.st.feral,bl:!!f.st.bleed}});
ok('Reaving Charge closes in, leaves a Bleed and turns Feral',r.x===3&&r.fe>0&&r.bl,r);

// ---- Sentinel wards ----
r=await run(async()=>{setup(['sentinel','squire'],['warrior','warrior']);const [s,al,f,g]=units;P(s,1,3);P(al,3,3);P(f,4,3);P(g,2,3);g.team=g.baseTeam;await cast(s,'aegis',al);const on={w:LO.wardsOn(al).join(),sh:al.st.shield};
  const h=f.hp,m=f.meter=50;turn(f);hurt(f,al,5,LO.resolve(f,AB[f.attackId]),f.attackId);const hit={d:h-f.hp,d2:g.max-g.hp,m:f.meter,w:LO.wardsOn(al).length};const h2=f.hp;hurt(f,al,5,LO.resolve(f,AB[f.attackId]),f.attackId);return{on,hit,again:h2-f.hp}});
ok('Aegis wards an ally and a weapon hit bursts it once on the adjacent foes',r.on.w==='aegis'&&r.on.sh>0&&r.hit.d>0&&r.hit.d2>0&&r.hit.m===35&&r.hit.w===0&&r.again===0,r);
r=await run(async()=>{setup(['sentinel','squire'],['wizard','warrior']);const [s,al,f,g]=units;P(s,1,3);P(al,3,3);P(f,5,3);P(g,4,3);await cast(s,'spellward',al);await cast(s,'retribution_ward',al);await cast(s,'aegis',al);const n=LO.wardsOn(al).length;
  const h=f.hp;hurt(f,al,5,LO.resolve(f,AB.fire||AB.spark),'spark');const sp={d:h-f.hp,u:LO.stacks(f,'unraveled'),left:LO.wardsOn(al).sort().join()};const h2=g.hp;hurt(g,al,5,LO.resolve(g,AB[g.attackId]),g.attackId);return{n,sp,mel:{d:h2-g.hp,sl:g.st.slow,th:al.st.thorns,left:LO.wardsOn(al).length}}});
ok('Spell Ward bursts only on a spell, reaching 2 hexes, and unravels',r.n===3&&r.sp.d>0&&r.sp.u===1&&r.sp.left==='aegis,thorn',r);
ok('one melee weapon hit springs Aegis and Retribution together',r.mel.d>0&&r.mel.sl>0&&r.mel.th>0&&r.mel.left===0,r);
r=await run(async()=>{setup(['sentinel','squire','squire'],['warrior']);const [s,a1,a2,f]=units;P(s,0,0);P(a1,3,3);P(a2,2,3);P(f,4,3);await cast(s,'sanctuary',null,{x:3,y:3});const n=[a1,a2].map(m=>LO.wardsOn(m).join()),res=a1.st.warded;const h=f.hp;applyFx(a1,{stun:1,exposed:3});
  return{n,res,stun:a1.st.stun||0,ex:a1.st.exposed,tq:a1.st.tranquil,d:h-f.hp,left:LO.wardsOn(a1).length}});
ok('Sanctuary wards a cluster; a control effect is stopped and springs Second Wind',r.n.join()==='sanctuary,sanctuary'&&r.res>0&&r.stun===0&&r.ex>0&&r.tq>0&&r.d>0&&r.left===0,r);
r=await run(async()=>{setup(['sentinel','squire'],['warrior']);const [s,al,f]=units;P(s,0,0);P(al,3,3);P(f,4,3);await cast(s,'aegis',al);await cast(s,'retribution_ward',s);const h=f.hp;await cast(s,'ward_burst',s);const d=h-f.hp,left=LO.wardsOn(al).length+LO.wardsOn(s).length;
  await cast(s,'aegis',al);for(let i=0;i<3;i++){turn(al);endTurn(true)}return{d,left,fizzle:LO.wardsOn(al).length}});
ok('Ward Burst springs every ward at once; an untouched ward fizzles',r.d>0&&r.left===0&&r.fizzle===0,r);
r=await run(async()=>{setup(['sentinel','squire'],['warrior']);const [s,al,f]=units;P(s,0,0);P(al,2,2);P(f,6,6);await cast(s,'aegis',al);const base=LO.base(s,AB.judgment);turn(s);const wl=s.wpn.r;return{b:abPct(s,LO.resolve(s,AB.judgment),f,false,0),len:LO.resolve(s,AB.spellstrike).len,wl}});
ok('Radiant Verdict counts warded allies; Spellstrike is as long as the weapon reach',r.b===.15&&r.len===r.wl,r);
r=await run(async()=>{setup(['sentinel'],['warrior','warrior']);const [s,f,g]=units;P(s,1,3);P(f,2,3);P(g,3,3);const h=f.hp,hg=g.hp;await cast(s,'spellstrike',null,{x:2,y:3});const sword={f:h-f.hp,g:hg-g.hp};
  s.wpn=Object.assign({},s.wpn,{r:3});const h1=f.hp,h2=g.hp;await cast(s,'spellstrike',null,{x:3,y:3});return{sword,wand:{f:h1-f.hp,g:h2-g.hp}}});
ok('Spellstrike strikes the line its weapon reaches',r.sword.f>0&&r.sword.g===0&&r.wand.f>0&&r.wand.g>0,r);
r=await run(()=>{const S=GAME_SAVE;const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'A',primary:'warrior',learned:{warrior:['pommel','war_cry','bash'],sentinel:['vigilant'],berserker:['throw_caution']},jp:{},gear:{},passives:[]}],party:['u1']};
  const u=S.repair(st).state.roster[0];return{jp:u.jp,l:u.learned}});
ok('an old save gets the JP for removed skills back',r.jp.warrior===385&&r.jp.sentinel===175&&r.jp.berserker===210&&r.l.warrior.join()==='pommel',r);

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
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['cleric','druid','shaman','warrior','bulwark'].map(mk),enemyBuilds:['shaman','cleric','druid','warrior','archer'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));
ok('an AI fight between the healer kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['wizard','enchanter','necro','warrior','archer'].map(mk),enemyBuilds:['necro','wizard','enchanter','warrior','bulwark'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));
ok('an AI fight between the caster kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
// the front-line fight: stances, Rage and wards in the AI's hands
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['warrior','berserker','sentinel','squire','scout'].map(mk),enemyBuilds:['sentinel','warrior','berserker','acolyte','bulwark'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(30000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));
ok('an AI fight between the front-line kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));

// ---- batch 7: Monk, Rogue, Ascetic, Zen Archer, Assassin, Shadowmage ----
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{Battle.start({playerBuilds:mine.map(toBuild),enemyBuilds:theirs.map(toBuild),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{active=u;spent=0;bonus=20;u.cd={};const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast)resolveCast(u)};
  Math.random=()=>0.5;});
r=await run(async()=>{setup(['monk'],['warrior']);const [m,f]=units;P(m,3,3);P(f,4,3);turn(m);LO.flowReset(m);await cast(m,'palm',f);const a=m.flow;await cast(m,'palm',f);const b=m.flow;await cast(m,'chakra',m);const c=m.flow;
  const fp=LO.resolve(m,AB.force_palm),k=fp.parts[0].k/AB.force_palm.parts[0].k;await cast(m,'tiger_pounce',f);const d=m.flow;m.flow=3;const cw=LO.resolve(m,AB.chi_wave),ww=LO.resolve(m,AB.whirlwind_kick),fs=LO.resolve(m,AB.force_palm).stagger;
  m.flow=2;const h=LOG.length;await cast(m,'flurry',f);const hits=LOG.slice(h).filter(e=>e.ev==='dmg'&&e.ab==='flurry').length;m.flow=2;turn(m);endTurn(true);return{a,b,c,k,d,area:cw.area,rad:ww.radius,fs,hits,end:m.flow,plain:LO.resolve(m,AB.chi_wave).area}});
ok('Flow: varied openers build it, finishers grow and spend it, it lasts between turns (2026-12-22)',r.a===1&&r.b===1&&r.c===2&&r.k===1.5&&r.d===0&&r.area==='cone'&&r.plain==='line'&&r.rad===2&&r.fs===30&&r.hits===4&&r.end===2,r);
r=await run(async()=>{setup(['rogue'],['warrior','warrior']);const [u,f,g]=units;P(u,3,3);P(f,4,3);P(g,9,9);await cast(u,'poison_coat',u);const n0=u.coatN;await cast(u,'backstab',f);const one={n:u.coatN,p:f.st.poison&&f.st.poison.inst[0].d,s:f.st.sickened>0};
  f.st.poison=null;u.st.vanish=1;await cast(u,'backstab',f);const van=f.st.poison&&f.st.poison.inst[0].d;await cast(u,'sapping_coat',u);const m=f.mana;u.mana=50;await cast(u,'backstab',f);const sap=m-f.mana;
  f.st.stun=0;P(g,2,3);await cast(u,'cheap_shot',g);const front=g.st.stun||0;u.st.vanish=1;await cast(u,'cheap_shot',f);return{n0,one,van,sap,front,st:f.st.stun,dis:f.st.disarm}});
ok('coatings ride three weapon hits, doubled from Vanish; Cheap Shot stuns only from stealth or a flank',r.n0===3&&r.one.n===2&&r.one.p>0&&r.one.s&&r.van===r.one.p*2&&r.sap===3&&r.front===0&&r.st>0&&r.dis>0,r);
r=await run(async()=>{setup(['ascetic','squire','squire'],['warrior']);const [u,al,b,f]=units;P(u,3,3);P(al,2,5);P(f,4,3);P(b,9,0);await cast(u,'spirit_link',al);const linked=u.link===al,tq=al.st.tranquil>0,list=targets(u,'spirit_link').includes(al);
  const h0=u.hp,a0=al.hp;hurt(f,al,100,{k:'dmg',ignore:1},'x');const share={al:a0-al.hp,u:h0-u.hp};al.hp=300;await cast(u,'spirit_tithe',f);const tithe=al.hp-300;
  al.st.slow=2;await cast(u,'transference',f);const mv={al:al.st.slow||0,f:f.st.slow};u.hp=400;al.hp=300;await cast(u,'spirit_ward',u);const ward={u:u.hp-400,al:al.hp-300};
  P(al,10,8);const far=targets(u,'spirit_swap').includes(al),veil=targets(u,'spirit_veil').includes(al),other=targets(u,'spirit_swap').includes(b);turn(u);endTurn(true);return{linked,tq,list,share,tithe,mv,ward,far,veil,other,broke:!u.link}});
ok('Spirit Link: shares hurt, takes the strikes’ healing, reaches any range and breaks when far',r.linked&&r.tq&&!r.list&&r.share.u>0&&r.share.u<r.share.al&&r.tithe>0&&!r.mv.al&&r.mv.f>0&&r.ward.u>0&&r.ward.al>0&&r.far&&r.veil&&!r.other&&r.broke,r);
r=await run(async()=>{setup(['zen_archer','squire'],['warrior']);const [u,al,f]=units;P(u,3,3);P(f,5,3);P(al,4,3);const A=LO.resolve(u,AB.gale_shot),m0=abMult(A,f,u);HT[3][3]=2;const m2=abMult(A,f,u);HT[3][3]=9;const m9=abMult(A,f,u);HT[3][3]=0;
  turn(u);ROCKS.push('3,4');HT[3][6]=4;const map=slipMap(u,'skyward_leap'),over=map.has('6,3'),rock=map.has('3,4');await moveTo(u,6,3,1,3,false,3,'skyward_leap');noteAbility(u,'skyward_leap');const at6=u.x===6&&ht(u.x,u.y)===4,quick=u.st.quick;ROCKS.length=0;
  HT[3][3]=9;al.x=3;al.y=3;const fall0=LO.fallDmg(al,9);const r0=reach(al,3).size;await cast(u,'featherfall',al);const fall1=LO.fallDmg(al,9),r1=reach(al,3).size;HT[3][3]=0;HT[3][6]=0;al.st.featherfall=0;
  P(u,3,3);P(f,4,3);await cast(u,'flying_kick',f);return{m0,m2,m9,over,rock,at6,quick,fall0,fall1,r0,r1,step:u.freeStep===true,pushed:f.x>4}});
ok('Vantage, Skyward Leap, Featherfall and Flying Kick',r.m0===1&&Math.abs(r.m2-1.3)<1e-9&&Math.abs(r.m9-1.45)<1e-9&&r.over&&!r.rock&&r.at6&&r.quick>0&&r.fall0>0&&r.fall1===0&&r.r1>r.r0&&r.step&&r.pushed,r);
r=await run(async()=>{setup(['assassin','squire'],['warrior','warrior']);const [u,al,f,g]=units;P(u,3,3);P(f,4,3);P(g,8,8);await cast(u,'sign_contract',f);const m=abMult(AB.hidden_blade,f,u),mo=abMult(AB.hidden_blade,f,al);f.st.vanish=1;const see=targets(u,'hidden_blade').includes(f),other=!hidden(f,al);f.st.vanish=0;
  f.hp=100;const ex=abMult(LO.resolve(u,AB.coup_de_grace),f,u);f.hp=1;active=u;spent=0;bonus=20;u.cd={headshot:2,shadowstep:1};act(u,'hidden_blade',f);const paid={spent,van:u.st.vanish,hs:u.cd.headshot,ss:u.cd.shadowstep};
  await cast(u,'sign_contract',g);u.st.vanish=0;directLoss(g,999,al);return{m,mo,see,other,ex,paid,slip:u.st.vanish,none:!u.contract}});
ok('contracts: more damage, no hiding, a payout for the kill and a way out otherwise; Coup de Grâce executes',Math.abs(r.m-1.15)<1e-9&&r.mo===1&&r.see&&!r.other&&r.ex>3&&r.paid.spent===0&&r.paid.van&&r.paid.hs===0&&r.paid.ss===1&&r.slip&&r.none,r);
r=await run(async()=>{setup(['shadowmage','squire'],['warrior','warrior','warrior']);const [u,al,f,g,h]=units;P(u,2,3);P(al,1,5);P(f,6,1);P(g,3,3);P(h,9,9);u.shade=0;
  await cast(u,'open_rift',null,{x:3,y:5});await cast(u,'open_rift',null,{x:6,y:2});const two=rifts.length;turn(al);await moveTo(al,3,5);const thru={x:al.x,y:al.y};
  P(al,0,8);turn(u);await moveTo(u,3,5);const own={x:u.x,y:u.y,s:u.shade};
  P(u,3,4);const h0=f.hp;await cast(u,'rift_pulse',null,{x:3,y:5});const pulse={d:h0-f.hp,s:u.shade};
  P(u,2,3);P(g,3,3);await cast(u,'arcane_shiv',g);const sh=u.shade;await cast(u,'umbral_ambush',g);const spent0=u.shade;
  const ft=aoeFootprint(u,LO.resolve(u,AB.void_lance),{x:3,y:3});
  P(f,7,2);P(g,3,5);const e0=f.hp;u.st.vanish=0;await cast(u,'umbral_snare',g);const echo=e0-f.hp;
  P(u,2,3);P(g,3,3);P(h,8,8);P(f,7,7);const gh=g.hp;await cast(u,'blink_strike',h);const blink={moved:u.x!==2||u.y!==3,burst:gh-g.hp,s:u.shade};
  await cast(u,'open_rift',null,{x:1,y:1});return{two,thru,own,thruD:dist(thru,{x:6,y:2}),ownD:dist(own,{x:6,y:2}),pulse,sh,spent0,echo,blink,n:rifts.length,first:rifts.some(q=>q.x===3&&q.y===5)}});
ok('rifts pair, carry allies, pulse at both ends and give way to a third',r.two===2&&r.thruD===1&&r.pulse.d>0&&r.n===2&&!r.first,r);
ok('Umbra Charge: stabs, rift steps and blinks build it, finishers spend it; the snare and the blink burst reach further',r.own.s===2/* the rift, and Charge Rush: innate since 2026-12-22 */&&r.ownD===1&&r.pulse.s===0&&r.sh===1&&r.spent0===0&&r.echo>0&&r.blink.moved&&r.blink.burst>0&&r.blink.s===1,r);
r=await run(async()=>{setup(['shadowmage'],['warrior']);const [u,f]=units;P(u,0,3);P(f,9,9);rifts.push({x:2,y:3,team:u.baseTeam,owner:u,turns:3},{x:2,y:7,team:u.baseTeam,owner:u,turns:3});const fp=aoeFootprint(u,LO.resolve(u,AB.void_lance),{x:6,y:3});return{a:fp.shares.get('1,3'),exit:fp.shares.get('4,7'),past:fp.shares.get('4,3')||0,burst:fp.shares.get('1,7')}});
ok('Void Lance goes in one rift and out of the other, each bursting at half',r.a===1&&r.exit===1&&r.past===0&&r.burst===.5,r);
await p.evaluate(()=>{setup(['shadowmage'],['warrior']);const [u,f]=units;P(u,3,3);P(f,8,8);turn(u);u.ab=u.ab.includes('open_rift')?u.ab:u.ab.concat('open_rift','rift_pulse');mode='open_rift';render()});
await p.evaluate(()=>tap(4,3));await p.evaluate(()=>confirmAct());
await p.evaluate(()=>{turn(units[0]);mode='rift_pulse';render()});await p.evaluate(()=>tap(5,3));const miss=await p.evaluate(()=>!preview);await p.evaluate(()=>tap(4,3));
r=await p.evaluate(()=>({n:rifts.length,pv:!!preview}));
ok('by tapping: Open Rift places a rift; Rift Pulse aims only at one',r.n===1&&miss&&r.pv,{r,miss});
r=await run(async()=>{setup(['assassin','zen_archer'],['warrior','warrior']);const [u,z,f,g]=units;P(u,2,3);P(f,4,3);P(z,2,6);P(g,5,6);await cast(u,'shadowstep',f);const a=dist(u,f);await cast(z,'heavens_descent',g);return{a,ax:u.x,b:dist(z,g)}});
ok('blinks and leaps with no hex limit still move the unit (Shadowstep, Heaven\u2019s Descent)',r.a===1&&r.ax!==2&&r.b===1,r);
r=await run(()=>{const S=GAME_SAVE;const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'A',primary:'rogue',learned:{rogue:['backstab','poison','venom_coat'],ascetic:['serene_strike'],zen_archer:['wind_vault','stillness_shot'],assassin:['smoke_bomb','shadow_veil'],shadowmage:['rift_step','umbral_sweep']},jp:{},gear:{},passives:[]}],party:['u1']};
  const u=S.repair(st).state.roster[0];return{jp:u.jp,l:u.learned.rogue}});
ok('an old save gets the JP back for this batch’s removed skills',r.jp.rogue===210&&r.jp.ascetic===225&&r.jp.zen_archer===355&&r.jp.assassin===570&&r.jp.shadowmage===440&&r.l.join()==='backstab',r);
// ---- percentage bonuses: every conditional or per-point damage bonus is a share of the skill's damage ----
r=await run(async()=>{const bad=[];const F=['bonusIfVanished','rootedAim','bonusIfPetAdjacent','bonusPerNegative','bonusPerWardedAlly'];
  for(const [id,A] of Object.entries(GAME_DATA.abilities)){if(A.k!=='dmg')continue;const v=F.map(k=>A[k]).concat(A.echo&&A.echo.p,A.bloodied&&A.bloodied.p,A.spendCharge&&A.spendCharge.dmgPer,A.shadeSpend&&A.shadeSpend.dmgPer,A.spendVerse&&A.spendVerse.per,A.shieldScale&&A.shieldScale.per,A.perDistinct&&A.perDistinct.per,A.exorcism&&A.exorcism.perStatus,...Object.values(A.bonusVsStatus||{}),...Object.values(A.bonusPerStack||{}));
    if(v.some(x=>x!==undefined&&!(typeof x==='number'&&x>0&&x<1)))bad.push(id)}
  setup(['shadowmage'],['warrior']);const [u,f]=units;P(u,2,3);P(f,3,3);const A=LO.resolve(u,GAME_DATA.abilities.umbral_ambush);
  const q=[0,1,3].map(n=>{u.shade=n;return abPct(u,A,f,false,0)});
  const hit=async n=>{P(u,2,3);P(f,3,3);turn(u);u.shade=n;u.cd={};u.mana=99;f.hp=f.max=999;f.st.shield=0;f.st.guard=0;await cast(u,'umbral_ambush',f);return 999-f.hp};
  const d0=await hit(0),d3=await hit(3);return{bad,q,d0,d3}});
ok('damage bonuses are percentages, not flat numbers',!r.bad.length,r.bad);
ok('Umbral Ambush gains +25% per Charge, in the real hit',r.q[0]===0&&r.q[1]===.25&&r.q[2]===.75&&r.d3>r.d0*1.4&&r.d3<r.d0*2.1,r);

await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const mk=id=>toBuild(id);Battle.start({playerBuilds:['monk','rogue','ascetic','zen_archer','assassin','shadowmage'].map(mk),enemyBuilds:['shadowmage','assassin','monk','zen_archer','ascetic','rogue'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(30000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));
ok('an AI fight between the shadow kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
await p.screenshot({path:'/tmp/b7/fight.png'});
// ---- Knights and casters: Paladin, Inquisitor, Shadowknight, Blood Knight, Stormcaller, Songweaver ----
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{Battle.start({playerBuilds:mine.map(toBuild),enemyBuilds:theirs.map(toBuild),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  Math.random=()=>0.5;
});
r=await run(async()=>{setup(['paladin'],['warrior','warrior','warrior']);const [pl,f1,f2,f3]=units;P(pl,3,3);P(f1,4,3);P(f2,0,3);P(f3,8,6);
  await cast(pl,'holy_strike',f1);const j1=f1.st.judged,ma=f1.judgeMa,flat=LO.flatTaken(f1);applyFx(f1,{vanish:2});const van=f1.st.vanish;
  await cast(pl,'condemn',f2);const c={j:f2.st.judged,k:LO.stacks(f2,'condemn')};const h3=f3.hp;await cast(pl,'judgement_day',null,{x:pl.x,y:pl.y});
  return{j1,ma,pma:pl.ma,flat,van,c,after:[LO.stacks(f2,'condemn'),f2.st.exalted,f1.st.exalted,f3.st.exalted||0,h3-f3.hp,f1.st.judged>0]}});
ok('Holy Strike judges; Judged damage follows the judge\'s Magic and blocks Vanish',r.j1===1&&r.ma===r.pma&&r.flat===Math.max(1,Math.round(.15*r.pma))&&!r.van,r);
ok('Judge marks and Condemns; Judgement Day hits only the Judged and keeps the marks',r.c.j===3&&r.c.k===1&&r.after[0]===2&&r.after[1]>0&&r.after[2]>0&&r.after[3]===0&&r.after[4]===0&&r.after[5],r);
r=await run(async()=>{setup(['paladin'],['warrior','warrior']);const [pl,f1,f2]=units;P(pl,3,3);P(f1,4,3);P(f2,2,3);f2.st.judged=2;await cast(pl,'consecrate',null,{x:3,y:3});
  const g=holyGround.length,pin=[f1.st.pin||0,f2.st.pin];f1.st.judged=0;const h=f1.hp;turn(f1);fieldTurn(f1);return{g,pin,burn:h-f1.hp,j:f1.st.judged}});
ok('Consecrate pins the Judged and leaves ground that burns and Judges at turn start',r.g===6&&!r.pin[0]&&r.pin[1]>0&&r.burn>0&&r.j===2,r);
r=await run(async()=>{setup(['inquisitor'],['warrior']);const [iq,f]=units;P(iq,3,3);P(f,5,3);await cast(iq,'scourge',f);const a=[LO.stacks(f,'exposed'),f.st.dizzy];await cast(iq,'heretics_brand',f);const b=LO.stacks(f,'condemn');await cast(iq,'brand_penance',f);return{a,b,c:LO.stacks(f,'unraveled'),m:f.st.marked}});
ok('Inquisitor lays two stacks at once',r.a[0]===2&&r.a[1]>0&&r.b===2&&r.c===2&&r.m>0,r);
r=await run(async()=>{setup(['shadowknight'],['warrior']);const [sk,f]=units;P(sk,3,3);P(f,4,3);await cast(sk,'clinging_dark',f);sk.hp=100;const h=f.hp;await cast(sk,'harm_touch',f);return{lost:h-f.hp,healed:sk.hp-100,p:f.st.poison}});
ok('Rupture bursts the poison and heals the Shadowknight',r.healed>0&&!r.p&&r.lost>20,r);
r=await run(async()=>{setup(['blood_knight','warrior'],['warrior','warrior']);const [bk,al,f1,f2]=units;P(bk,3,3);P(al,1,5);P(f1,4,3);P(f2,5,3);
  await cast(bk,'crimson_aegis',bk);const d0=bk.debt;await cast(bk,'sanguine_lance',null,{x:4,y:3});const line=[f1.st.bleed&&1,f2.st.bleed&&1],d1=bk.debt;
  const hp=bk.hp,take=LO.debtInterest(bk);const blocked=(bk.debt=0,blockReason(bk,'reckoning'));bk.debt=40;const h=f1.hp;await cast(bk,'reckoning',null,{x:4,y:3});const owed=bk.debt;
  P(al,4,4);await cast(bk,'sanguine_ward',al);turn(al);f2.st.bleed=null;P(al,6,3);hurt(al,f2,10,{k:'dmg'},al.attackId);
  return{d0,d1,line,take,blocked,rk:h-f1.hp,after:owed,bl:!!f1.st.bleed,link:!!f2.st.bleed}});
ok('Crimson Debt grows when HP is paid, is repaid by hits and charges interest',r.d0>0&&r.d1<r.d0&&r.take>0,r);
ok('Sanguine Lance bleeds a line; Reckoning spends the Debt and bursts Bleeds',r.line[0]&&r.line[1]&&r.blocked&&r.rk>20&&r.after===0&&!r.bl,r);
ok('Blood Link makes the ally\'s hits cause Bleed',r.link,r);
r=await run(async()=>{setup(['stormcaller','warrior'],['warrior','warrior','warrior']);const [st,al,f1,f2,f3]=units;P(st,2,3);P(al,1,5);P(f1,4,3);P(f2,5,3);P(f3,9,6);
  await cast(st,'static_field',null,{x:4,y:3});const v1=st.volts;await cast(st,'bolt_rush',null,{x:6,y:3});const rush={x:st.x,y:st.y,v:st.volts};
  await cast(st,'thunder_mend',al);const sh={s:al.st.shield,v:st.volts};f1.st.static=3;f1.stk={static:2};f2.st.static=0;const h2=f2.hp;P(f1,4,3);P(f2,5,3);CUR={u:st,a:'static_field'};applyFx(f1,{static:3});
  return{v1,rush,sh,arc:h2-f2.hp}});
ok('Storm Charge comes from casting; Bolt Rush dashes and gains per foe',r.v1===1&&r.rush.x===6&&r.rush.v===3,r);
ok('Storm Shield spends all Storm Charge; a discharge arcs to the next foe',r.sh.s>6&&r.sh.v===0&&r.arc>0,r);
r=await run(async()=>{setup(['stormcaller'],['warrior','warrior']);const [st,f1,f2]=units;P(st,2,3);P(f1,5,3);P(f2,9,6);st.volts=4;await cast(st,'lightning_rod',null,{x:5,y:4});await cast(st,'thunderstorm',null,{x:5,y:3});
  const made={r:rods.length,s:storms.length,b:storms[0].bolts,v:st.volts},h=f1.hp;turn(st);skyTurn(st);const a={d:h-f1.hp,v:st.volts};skyTurn(st);skyTurn(st);return{made,a,left:rods.length+storms.length}});
ok('the Rod and the Thunderstorm strike on the caster\'s turns and run out',r.made.r===1&&r.made.s===1&&r.made.b===5&&r.made.v===0&&r.a.d>0&&r.a.v>0&&r.left===0,r);
r=await run(async()=>{setup(['songweaver','warrior'],['warrior','warrior']);const [sw,al,f1,f2]=units;P(sw,3,3);P(al,5,3);P(f1,8,3);P(f2,9,3);al.hp=300;
  await cast(sw,'lifesong',null,{x:3,y:3});const h1=al.hp;al.st.slow=2;songsPlay(sw);const h2=al.hp,sl=al.st.slow,none=sw.songs.length;
  await cast(sw,'thunderous_chorus',null,{x:8,y:3});const a=f1.hp;songsPlay(sw);const again=a-f1.hp;
  await cast(sw,'warding_hymn',null,{x:3,y:3});al.st.shield=0;sw.st.silence=1;songsPlay(sw);return{h1,h2,sl,none,again,sil:al.st.shield}});
ok('songs sound again free on the next turn, and Silence stops them',r.h1>300&&r.h2>r.h1&&!r.sl&&r.none===0&&r.again>0&&r.sil===0,r);
r=await run(async()=>{setup(['songweaver'],['warrior','warrior']);const [sw,f1,f2]=units;P(sw,3,3);P(f1,6,3);P(f2,7,3);await cast(sw,'siren_song',f1);const c=f1.st.charm;f1.st.charm=0;songsPlay(sw);return{c,d:[f1.st.dizzy,f2.st.dizzy]}});
ok('Siren Song charms, then leaves the foe and its neighbours Dizzy',r.c>0&&r.d[0]>0&&r.d[1]>0,r);
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const k=['paladin','inquisitor','shadowknight','blood_knight','stormcaller','songweaver'],mk=id=>toBuild(id);Battle.start({playerBuilds:k.map(mk),enemyBuilds:k.slice().reverse().map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(40000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ev==='ab').map(e=>e.ab))]}));
ok('an AI fight between the knight and caster kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,over:r.over,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
await p.screenshot({path:'/tmp/b8/fight.png'});
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
// ---- Last batch: Ranger, Spellbow, Siegebreaker, Beastlord, Warden ----
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{Battle.start({playerBuilds:mine.map(toBuild),enemyBuilds:theirs.map(toBuild),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  Math.random=()=>0.5;
});
r=await run(async()=>{setup(['ranger'],['warrior','warrior']);const [rg,f1,f2]=units;P(rg,2,3);P(f1,6,3);P(f2,9,6);await cast(rg,'hail_of_thorns',null,{x:6,y:3});
  const laid=wilds.length,cost=LO.wildCost(wilds,6,3,f1),mine=LO.wildCost(wilds,6,3,rg);const near=wilds.filter(e=>dist(rg,e)<=AB.wildfire.igniteR).length;await cast(rg,'wildfire',rg);return{laid,cost,mine,near,burn:wilds.filter(e=>e.kind==='burn').length}});
ok('Hail of Thorns lays thorns that slow anyone, the maker too; Wildfire sets them alight',r.laid>3&&r.cost===1&&r.mine===1&&r.near>0&&r.burn===r.near,r);
r=await run(async()=>{setup(['spellbow'],['warrior','warrior']);const [sb,f1,f2]=units;P(sb,2,3);P(f1,5,3);P(f2,6,3);await cast(sb,'ember_shot',f1);const fs=sb.freeStep&&sb.freeStep.leap,sc=[f1.st.scorched>0,f2.st.scorched>0];
  f1.st.frostbite=2;f1.stk=Object.assign(f1.stk||{},{frostbite:2});await cast(sb,'frost_shot',f1);return{fs,sc,frz:f1.st.freeze}});
ok('Spellbow arrows spray their element and give a blink; the third Frostbite Freezes',r.fs===1&&r.sc[0]&&r.sc[1]&&r.frz>0,r);
r=await run(async()=>{setup(['spellbow'],['warrior']);const [sb,f1]=units;P(sb,2,3);P(f1,7,3);turn(sb);window.isAI=()=>false;busy=false;sb.freeStep={leap:1,shot:true};mode=null;preview=null;pick('step');
  const n=mvMap().size;preview={x:3,y:3};render();const panel=/Move here/.test(document.getElementById('ask').textContent);await confirmAct();return{n,panel,x:sb.x,free:!!sb.freeStep,spent}});
ok('the free blink can be picked, previewed and confirmed at no cost',r.n>0&&r.panel&&r.x===3&&!r.free&&r.spent===0,r);
r=await run(async()=>{setup(['siegebreaker'],['warrior']);const [sg,f1]=units;P(sg,2,3);P(f1,6,3);await cast(sg,'dig_in',sg);const a={e:LO.emplaced(sg),c:cost(sg,'dig_in')};
  f1.st.shield=40;const h=f1.hp;await cast(sg,'sapper_shell',null,{x:6,y:3});const b={d:h-f1.hp,s:f1.st.shield};await cast(sg,'dig_in',sg);return{a,b,e:LO.emplaced(sg),cd:sg.cd.dig_in}});
ok('Dig In emplaces and packs up free; Sapper Shell goes past a shield',r.a.e&&r.a.c===0&&r.b.d>0&&r.b.s===40&&!r.e&&r.cd>0,r);
r=await run(async()=>{setup(['beastlord'],['warrior']);const [bl,f1]=units;P(bl,2,3);P(f1,7,3);turn(bl);summon(bl,'call_warder',3,3);if(bl.cast)resolveCast(bl);const pet=petOf(bl);await cast(bl,'guard_order',bl);turn(bl);P(pet,3,3);P(f1,3,4);const h=pet.hp;hurt(f1,bl,40,{k:'dmg'},'x');
  const share=h-pet.hp;turn(bl);endTurn(true);const next=active===pet;hurt(f1,bl,9999,{k:'dmg'},'x');return{f:pet.follows,ord:bl.order,share,next,gone:pet.hp<=0}});
ok('the Warder shares damage on Guard, acts right after its master and dies with them',r.f&&r.ord==='guard'&&r.share>0&&r.next&&r.gone,r);
r=await run(async()=>{setup(['beastlord'],['warrior']);const [bl,f1]=units;P(bl,2,3);P(f1,6,3);turn(bl);summon(bl,'call_warder',3,3);if(bl.cast)resolveCast(bl);const pet=petOf(bl);bl.order='flank';turn(pet);const h=f1.hp;await warderTurn(pet);return{d:dist(pet,f1),hit:h-f1.hp}});
ok('a Warder on Flank Order moves in and bites',r.d===1&&r.hit>0,r);
r=await run(async()=>{setup(['beastlord'],['warrior']);const [bl,f1]=units;P(bl,2,3);P(f1,6,3);turn(bl);summon(bl,'call_warder',3,3);if(bl.cast)resolveCast(bl);const pet=petOf(bl);turn(bl);const ap=left(),h=f1.hp;await cast(bl,'hunt_order',bl);const bit=h-f1.hp,adj=dist(pet,f1),apAfter=left(),again=blockReason(bl,'guard_order');
  turn(bl);P(pet,5,5);await cast(bl,'guard_order',bl);return{bit,adj,free:ap===apAfter,again:!!again,shield:pet.st.shield,cap:Math.round(pet.max*CR.warder.guardShield),beside:dist(pet,bl)}});
ok('orders are free, one a turn; Hunt bites at once, Guard brings the Warder beside you with a shield',r.bit>0&&r.adj===1&&r.free&&r.again&&r.shield===r.cap&&r.beside===1,r);
r=await run(async()=>({hale:LO.onceMult('siphoned',{hp:30,max:40}),low:LO.onceMult('siphoned',{hp:19,max:40})}));
ok('Siphon Strength: +30% on the next blow, +100% on a foe under half HP',r.hale===1.3&&r.low===2,r);
r=await run(async()=>{setup(['marksman'],['warrior']);const [m]=units;const a0=LO.resolve(m,AB[m.attackId]).r;m.aim=2;const a2=LO.resolve(m,AB[m.attackId]).r;return{a0,a2}});
ok('Aim lengthens the Attack too',r.a2===r.a0+2,r);
r=await run(async()=>{setup(['warden'],['warrior','warrior']);const [wd,f1,f2]=units;P(wd,3,3);P(f1,5,3);P(f2,9,6);await cast(wd,'briar_bloom',null,{x:5,y:3});const laid=wilds.length,h=f1.hp,sl=f1.st.slow;
  await cast(wd,'barkskin',wd);await cast(wd,'barkskin',wd);const st=LO.stacks(wd,'thorns');f1.st.root=2;const h1=f1.hp,t0=wilds[0].turns;await cast(wd,'strangling_briars',wd);return{laid,sl,hit:500-h,st,d:h1-f1.hp,longer:wilds[0].turns-t0}});
ok('Briar Bed cuts and slows; Thorns stack; Strangling Briars scales with them',r.laid===7&&r.sl>0&&r.hit>0&&r.st===2&&r.d>0&&r.longer===1,r);
r=await run(async()=>{setup(['warden'],['warrior','warrior']);const [wd,f1,f2]=units;P(wd,3,3);P(f1,5,3);P(f2,10,7);await cast(wd,'lashing_vines',null,{x:5,y:3});const laid1=wilds.filter(e=>e.kind==='vine').length,ap1=wd.ap;for(const [x,y] of [[5,4],[4,4],[6,3],[5,2],[4,2]]){wd.ap=9;await cast(wd,'lashing_vines',null,{x,y})}const laid=wilds.filter(e=>e.kind==='vine').length,turns=wilds[0].turns,cdv=wd.cd&&wd.cd.lashing_vines||0;
  P(wd,4,3);const near=LO.vineLashers(wilds,wd,f1,AB.knotted_fist,dist).length,far=LO.vineLashers(wilds,wd,f2,AB.knotted_fist,dist).length,spell=LO.vineLashers(wilds,wd,f1,AB.rootbind,dist).length;
  const sv=wilds.slice();wilds.length=0;f1.hp=f1.max=900;await cast(wd,'knotted_fist',f1);const plain=900-f1.hp;wilds.push(...sv);f1.hp=900;wd.ap=9;await cast(wd,'knotted_fist',f1);const lashed=900-f1.hp;
  return{laid1,laid,turns,cdv,near,far,spell,plain,lashed,ap:AB.lashing_vines.c,cd:AB.lashing_vines.cd||0}});
ok('Lashing Vines: one hex for 1 AP with no cooldown that lasts 6 turns; each vine hex within 3 lashes a foe Knotted Blow hits, a far foe and a spell get none',r.ap===1&&!r.cd&&r.laid1===1&&r.laid===6&&r.turns>=6&&!r.cdv&&r.near===6&&r.far===0&&r.spell===0&&r.lashed>r.plain,r);
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const k=['ranger','spellbow','siegebreaker','beastlord','warden'],mk=id=>toBuild(id);Battle.start({playerBuilds:k.map(mk),enemyBuilds:k.slice().reverse().map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(40000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ev==='ab').map(e=>e.ab))],busy,act:active&&active.n}));
ok('an AI fight between the last five kits runs without errors',r.turns>10&&!errs.length,{turns:r.turns,over:r.over,act:r.act,errs:errs.slice(0,3)});
console.log('AI used: '+r.used.join(' '));
await p.screenshot({path:'/tmp/b9/fight.png'});
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
