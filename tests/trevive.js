// Combat revives (design/combat_revives.md): Rise Again, Martyr's Return, Return to Seed, Call Back the Spirit.
// Bodies remember who fell; as often as the caster's mana allows; a necromancer's raise denies the body; foes' bodies are not ours.
// Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trevive.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.setup=(mine,theirs)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=100;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.kill=(v,k)=>{v.hp=0;onDeath(v,k||null,null)};
  window.rev=async(u,a,x,y)=>{turn(u);const r=summon(u,a,x,y);if(r&&r.then)await r;if(u.cast)resolveCast(u)};
  Math.random=()=>0.5;
});
const run=(fn,a)=>p.evaluate(fn,a);

// The data
let r=await run(()=>{const ids=['rise_again','martyrs_return','return_to_seed','call_back_spirit'],cls=['cleric','paladin','druid','shaman'];
  return{has:ids.every((id,i)=>GAME_DATA.abilities[id]&&GAME_DATA.classes[cls[i]].ab.includes(id)),n:cls.map(c=>GAME_DATA.classes[c].ab.length),old:['mercy','divine_interv','pass_no_trace','spirit_recall'].some(id=>GAME_DATA.abilities[id]),
   jp:ids.map(id=>GAME_DATA.abilities[id].jp),val:GAME_TRIGGERS.validate(GAME_DATA).filter(m=>/rise_again|martyrs_return|return_to_seed|call_back_spirit/.test(m))}});
ok('each class has its revive in place of the old skill, ten skills, 400 JP',r.has&&r.n.every(x=>x===10)&&!r.old&&r.jp.every(x=>x===400)&&!r.val.length,r);

// Bodies remember who fell
r=await run(()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);kill(al,f);const c=corpses[0];return{n:corpses.length,same:c&&c.who===al,at:c&&c.x===4&&c.y===3}});
ok('a body remembers the unit that fell',r.n===1&&r.same&&r.at,r);

// Rise Again
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);al.st.stun=1;al.st.slow=2;al.st.shield=9;kill(al,f);
  const before={why:blockReason(cl,'rise_again'),tiles:summonTiles(cl,'rise_again')};const spent0=cost(cl,'rise_again');
  await rev(cl,'rise_again',4,3);
  return{before,spent0,hp:al.hp,max:al.max,dead:al.dead,up:alive().includes(al),stun:al.st.stun,slow:al.st.slow,shield:al.st.shield,meter:al.meter,left:corpses.length,
    again:(()=>{const g=units[3];g.team=g.baseTeam='P';P(g,2,3);kill(g,f);return blockReason(cl,'rise_again')})()}});
ok('the Cleric sees the body and can call it',r.before.why===''&&r.before.tiles.includes('4,3')&&r.spent0===3,r.before);
ok('Rise Again returns the ally at 35% health, free of harm, with no head start',r.hp===35&&!r.dead&&r.up&&!r.stun&&!r.slow&&!r.shield&&r.meter===0&&r.left===0,r);
ok('and again, as often as its mana allows (user, 2026-12-24)',r.again==='',r.again);

// The sprite stands up again after a revive (the death pose used to stay on)
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);kill(al,f);
  await new Promise(r=>setTimeout(r,400));const downBefore=SPR.down(al);await rev(cl,'rise_again',4,3);await new Promise(r=>setTimeout(r,200));
  return{downBefore,downAfter:SPR.down(al),dying:SPR.dying(al)}});
ok('a revived unit drops its death pose and stands up',r.downBefore===true&&r.downAfter===false&&r.dying===false,r);

// A body can be walked over but never stood on
r=await run(()=>{setup(['warrior','warrior'],['warrior','warrior']);const [a,al,f]=units;P(a,3,3);P(al,5,3);P(f,8,8);kill(al,f);
  const m=reach(a,4),stop=m.has('5,3'),beyond=[...m.keys()].some(k=>{const [x,y]=k.split(',').map(Number);return dist({x,y},{x:5,y:3})===1&&dist({x,y},a)>2}),
   other=m.has('4,3');
  const pp=pushPath(f,{x:8,y:3},0,'push');P(f,6,3);const push=pushPath(f,{x:7,y:3},3,'push');const end=push.steps.length?push.steps[push.steps.length-1]:null;
  return{stop,beyond,other,endOnBody:!!end&&bodyAt(end[0],end[1]),free:freeHex(a,5,3),bodyAt:bodyAt(5,3)}});
ok('a unit may pass over a body but cannot stop on it',r.stop===false&&r.other===true&&r.beyond===true&&r.bodyAt===true,r);
ok('a push never ends on a body',r.endOnBody===false,r);
r=await run(()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);kill(al,f);turn(cl);
  const tiles=summonTiles(cl,'rise_again').includes('4,3'),next=nbrs(cl.x,cl.y).filter(([x,y])=>freeHex(cl,x,y)&&!bodyAt(x,y)).length;
  const m=reach(f,6);return{tiles,bodyBlocked:!m.has('4,3'),next}});
ok('the body hex stays free for a revive, and nobody can walk onto it',r.tiles===true&&r.bodyBlocked===true,r);

// Rifts and totems: not on an occupied hex, nobody stops on a rift, your side comes out opposite the side it entered
r=await run(async()=>{setup(['shadowmage','warrior'],['warrior','warrior']);const [u,al,f,g]=units;P(u,2,3);P(al,4,3);P(f,9,9);P(g,8,8);turn(u);u.ab=u.ab.includes('open_rift')?u.ab:u.ab.concat('open_rift');
  const A=LO.resolve(u,AB.open_rift),onUnit=riftTileOk(u,A,al.x,al.y),onSelf=riftTileOk(u,A,u.x,u.y);kill(g,u);const onBody=riftTileOk(u,A,8,8),clear=riftTileOk(u,A,3,3);
  rifts.length=0;rifts.push({x:3,y:3,team:u.baseTeam,owner:u,turns:3},{x:7,y:3,team:u.baseTeam,owner:u,turns:3});
  const foeRoutes=reach(f,12);P(f,3,4);const fm=reach(f,3);const foeStops=fm.has('3,3'),foePasses=[...fm.keys()].some(k=>k==='3,2'||k==='2,2'||k==='4,2');
  P(al,2,3);const am=reach(al,3),mine=am.has('3,3');await moveTo(al,3,3);const out={x:al.x,y:al.y};
  return{onUnit,onSelf,onBody,clear,foeStops,foePasses,mine,out,onRift:al.x===7&&al.y===3}});
ok('a rift cannot be placed on a unit or a body',r.onUnit===false&&r.onSelf===false&&r.onBody===false&&r.clear===true,r);
ok('a foe cannot stop on a rift hex',r.foeStops===false,r);
ok('your side steps in at 3,3 coming from the west and comes out on the east side of the other rift (8,3)',r.mine===true&&!r.onRift&&r.out.x===8&&r.out.y===3,r);
r=await run(()=>{setup(['shaman','warrior'],['warrior','warrior']);const [sh,al,f,g]=units;P(sh,2,3);P(al,4,3);P(f,9,9);P(g,8,8);turn(sh);const id=Object.keys(AB).find(k=>AB[k].k==='totem'&&sh.ab.includes(k))||Object.keys(AB).find(k=>AB[k].k==='totem');
  const A=LO.resolve(sh,AB[id]);const onUnit=totemTileOk(sh,A,al.x,al.y);kill(g,sh);const onBody=totemTileOk(sh,A,8,8);rifts.push({x:3,y:4,team:sh.baseTeam,owner:sh,turns:3});const onRift=totemTileOk(sh,A,3,4);const clear=totemTileOk(sh,A,3,3);
  return{id,onUnit,onBody,onRift,clear}});
ok('a totem cannot be placed on a unit, a body or a rift',r.onUnit===false&&r.onBody===false&&r.onRift===false&&r.clear===true,r);

// Range, foes' bodies, a blocked hex, a necromancer's raise
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f,g]=units;P(cl,1,1);P(al,8,1);P(f,6,6);P(g,5,6);kill(al,f);const far=blockReason(cl,'rise_again');
  P(al,3,1);corpses.length=0;kill(al,f);P(f,3,1);const blocked=blockReason(cl,'rise_again');
  P(f,6,6);corpses.length=0;kill(g,cl);const foeBody=blockReason(cl,'rise_again');return{far,blocked,foeBody}});
ok('a body out of reach cannot be called',/no fallen/i.test(r.far),r.far);
ok('a unit standing on the body blocks the call',/no fallen/i.test(r.blocked),r.blocked);
ok("a foe's body is not ours to call",/no fallen/i.test(r.foeBody),r.foeBody);
r=await run(async()=>{setup(['cleric','warrior'],['necro','warrior']);const [cl,al,nec,f]=units;P(cl,3,3);P(al,4,3);P(nec,6,3);P(f,8,8);kill(al,f);const had=reviveSpots(cl,'rise_again').length;
  turn(nec);const sp=raiseSpots(nec,'skel');await rev(nec,'skel',4,3);return{had,sp:sp.length,left:corpses.length,after:reviveSpots(cl,'rise_again').length,dead:al.hp<=0}});
ok("a necromancer's raise uses up the body, so it can no longer be revived",r.had===1&&r.sp===1&&r.left===0&&r.after===0&&r.dead,r);

// Martyr's Return
r=await run(async()=>{setup(['paladin','warrior'],['warrior','warrior']);const [pa,al,f,g]=units;P(pa,3,3);P(al,4,3);P(f,7,3);P(g,8,8);pa.hp=80;kill(al,f);
  const c=cost(pa,'martyrs_return');P(pa,2,3);const far=blockReason(pa,'martyrs_return');P(pa,3,3);const near=blockReason(pa,'martyrs_return');await rev(pa,'martyrs_return',4,3);return{c,far,near,hp:al.hp,paHp:pa.hp}});
ok("Martyr's Return costs 4 AP and works only next to the body",r.c===4&&/no fallen/i.test(r.far)&&r.near==='',r);
ok("it returns the ally at half health and costs the Paladin a fifth of its current health",r.hp===50&&r.paHp===64,r);

// Return to Seed
r=await run(async()=>{setup(['druid','warrior'],['warrior','warrior']);const [dr,al,f,g]=units;P(dr,3,3);P(al,4,3);P(f,7,3);P(g,8,8);kill(al,f);
  turn(dr);const x=summon(dr,'return_to_seed',4,3);if(x&&x.then)await x;const casting=!!dr.cast,still=al.hp<=0;resolveCast(dr);
  return{casting,still,hp:al.hp,regen:!!al.st.regen,up:alive().includes(al)}});
ok('Return to Seed is a cast: the ally returns only when it lands, at 30% with Regeneration',r.casting&&r.still&&r.hp===30&&r.regen&&r.up,r);
r=await run(async()=>{setup(['druid','warrior'],['necro','warrior']);const [dr,al,nec,f]=units;P(dr,3,3);P(al,4,3);P(nec,6,3);P(f,8,8);kill(al,f);
  turn(dr);const x=summon(dr,'return_to_seed',4,3);if(x&&x.then)await x;corpses.length=0;resolveCast(dr);return{hp:al.hp,used:dr.revived}});
ok('if the body is taken while the cast gathers, it fizzles and the revive is not spent',r.hp<=0&&!r.used,r);

// Call Back the Spirit
r=await run(async()=>{setup(['shaman','warrior'],['warrior','warrior']);const [sh,al,f,g]=units;P(sh,1,3);P(al,4,3);P(f,7,3);P(g,8,8);kill(al,f);const c=cost(sh,'call_back_spirit');await rev(sh,'call_back_spirit',4,3);
  return{c,hp:al.hp,max:al.max,shield:al.st.shield}});
ok('Call Back the Spirit costs 3 AP, reaches 3 hexes, and returns the ally at a quarter of a smaller maximum, shielded',r.c===3&&r.max===80&&r.hp===20&&r.shield>0,r);

// A revived unit can fall again, and leaves a new body
r=await run(async()=>{setup(['cleric','warrior'],['warrior','warrior']);const [cl,al,f]=units;P(cl,3,3);P(al,4,3);P(f,7,3);kill(al,f);await rev(cl,'rise_again',4,3);kill(al,f);
  const c=corpses[0];return{n:corpses.length,who:c&&c.who===al,fell:KILLS.filter(k=>k.victim===(al.uid!==null?al.uid:al.n)).length}});
ok('a revived unit that falls again leaves a new body',r.n===1&&r.who,r);

// The AI (foes with these classes use them too)
for(const [cls,ab] of [['cleric','rise_again'],['paladin','martyrs_return'],['druid','return_to_seed'],['shaman','call_back_spirit']]){
  r=await run(async(cls)=>{setup(['warrior'],[cls,'warrior']);const [pw,ec,ew]=units;P(pw,8,8);P(ec,3,3);P(ew,4,3);turn(ec);kill(ew,pw);turn(ec);ec.meter=100;
    const used=[];const old=LOG.length;for(let n=0;n<4&&ew.hp<=0&&!ec.cast;n++){const more=await aiStep(ec);if(!more)break}
    if(ec.cast){turn(ec);ec.cast.meter=ec.cast.need;resolveCast(ec)}
    return{up:ew.hp>0,used:LOG.slice(old).filter(e=>e.ev==='revive').length,left:corpses.length}},cls);
  ok('a foe '+cls+' calls its fallen ally back on its own ('+ab+')',r.up&&r.used===1&&r.left===0,r);
}
ok('no page errors',errs.length===0,errs);
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
