// The battle AI, shared by the game (index.html) and the simulator (data/simEngine.js). design/ai_tactics.md.
// step(E, u) plays one action for unit u and returns true or false (or a promise of it in the game, where moves are animated).
// E is the engine's environment: its rules, its board and its helpers, built fresh for each step (aiEnv() in each engine).
// E.seq(x, f) runs f after x: at once in the simulator, after the animation in the game.
// When a turn ends with no skill used, u.aiWhy says why: out of reach (after moving, or on the way), no better tile, cannot move, no AP to move,
// nothing worth it, no AP, cooldowns, no mana, blocked (a status or a need such as a corpse, a pet or a weapon).
(function(){
function step(E,u){
  const {EFX,AB,AI_OWN,CR,GATE,H,HZ,LO,NEG,ROUND,SH,TR,TURN,W,abBonus,abMult,abPct,act,aiConfused,aimSpec,alive,aoeFootprint,areaUnits,at,blockReason,canHit,canStep,corpseAims,corpses,cost,covers,dashCells,dist,effP,enchantOfCast,flank,gateShut,groundTargeted,hidden,holyGround,ht,hzRisk,inRange,inb,isBlocked,jumpOf,leapMap,leapTo,left,lofBlock,manaCost,moveCost,moveTo,nbrs,noStop,noteAbility,onTiles,byWinch,openGateBy,petOf,pushPath,reach,reachSafe,reviveSpots,riftTileOk,rifts,rockAt,rods,seq,shareAt,shoreSteps,slipMap,sp,standing,stepMap,storms,summon,summonTiles,targets,totemTileOk,totems,trapTileOk,traps,under,units,walkDist,walls,wells,wet,wilds}=E;
  const AI=CR.ai,L=left();
  if(u.freeStep&&u.freeStep.leap&&!(u.st.confused>0)){ // Hit and Fade: leap clear when that leaves fewer foes adjacent
    const press=p=>alive().filter(f=>f.team!==u.team&&!hidden(f)&&dist(f,p)<=1).length,away=p=>Math.min(99,...alive().filter(f=>f.team!==u.team).map(f=>dist(f,p)));
    const now=press(u),was=u.freeStep,best=[...leapMap(u).keys()].map(k=>k.split(',').map(Number)).map(([x,y])=>({x,y,p:press({x,y}),d:away({x,y})})).sort((a,b)=>a.p-b.p||(was.shade?Math.abs(a.d-3)-Math.abs(b.d-3):b.d-a.d))[0];u.freeStep=false;   // the Shadowmage stays within a blink of the fight
    if(best&&(best.p<now||was.shade&&best.p===now)){if(was&&was.shot)u.blinked=true;leapTo(u,best.x,best.y);if(was.shade)LO.shadeGain(u,1);return true}
  }
  if(u.freeStep&&!(u.st.confused>0)){ // Skirmish: a ranged unit steps back out of reach when that is safe
    const press=p=>alive().filter(f=>f.team!==u.team&&!hidden(f)&&dist(f,p)<=1).length,now=press(u),tiles=[...stepMap(u).keys()];u.freeStep=false;
    if(now&&u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>=AI.rangedMinRange)&&!LO.zoneStrikers(u,{x:u.x,y:u.y},alive(),dist,walls,ROUND()).length){
      const best=tiles.map(k=>k.split(',').map(Number)).map(([x,y])=>({x,y,p:press({x,y})})).sort((a,b)=>a.p-b.p)[0];
      if(best&&best.p<now){u.freeStep=true;const go=moveTo(u,best.x,best.y,0,2,false);u.freeStep=false;return seq(go,()=>true)}}
  }
  if(u.st.confused>0)return aiConfused(u,L);
  if(gateShut()&&u.team!==GATE.team&&L>=AB.open_gate.c&&!isBlocked(u,'ability')){ // a shut gate: an attacker beside the winch, or a move from it, opens the way
    if(byWinch(u)){openGateBy(u);return true}
    if(L>=moveCost(u)+AB.open_gate.c&&!u.hasMovedThisTurn&&!isBlocked(u,'move')){const R=reach(u),to=GATE.beside.find(t=>R.has(t+''));if(to)return seq(moveTo(u,...to),()=>true)}
  }
  const ok=LO.rw.expand(u.ab,u).filter(a=>AB[a]&&!(AB[a].swap&&!AB[a].linkReach&&!AB[a].nw)&&!AB[a].swapPet&&cost(u,a)<=L&&!(AB[a].ct>0&&u.cast)&&!(u.cd[a]>0)&&!blockReason(u,a));
  // Why a turn ends with no skill used (design/ai_tactics.md, phase 1): read by the engines' telemetry.
  const whyIdle=(fin,moving)=>{if(fin&&fin.length)return fin[0][0]>0.5?(moving?'closing in':'other'):'nothing worth it';
    const all=u.ab.filter(a=>AB[a]&&!AB[a].passive&&a!==u.attackId);if(!all.length)return 'no skills';
    const byAP=all.filter(a=>cost(u,a)<=L);if(!byAP.length)return 'no AP';
    const free=byAP.filter(a=>!(u.cd[a]>0));if(!free.length)return 'cooldowns';
    const r=free.map(a=>blockReason(u,a));if(r.every(x=>x==='mana'))return 'no mana';if(r.every(x=>x))return 'blocked';
    if(moving)return 'out of reach';if(u.hasMovedThisTurn||u.movedAny)return 'out of reach after moving';
    return L>=moveCost(u)&&!isBlocked(u,'move')?'no better tile':isBlocked(u,'move')?'cannot move':'no AP to move';};
  const foes=alive().filter(f=>f.team!==u.team),bold=foes.filter(f=>!LO.fears(u,f)),prey=bold.length?bold:foes; // prey: the foes it may target and walk toward (Fear bars the one that frightened it)
  const ndHex=(x,y)=>prey.length?Math.min(...prey.map(f=>dist({x,y},f))):99,near=(t,r)=>foes.filter(f=>dist(f,t)<=r).length;
  // walking distance to the nearest foe for this unit's climb (map pass 2): bridges, cliffs, chasms and walls send it the long way round instead of
  // pressing against the straight line; tiles it cannot walk to from here fall back to the straight distance plus a large penalty
  const pdAt=walkDist(u,prey),usePd=pdAt(u.x,u.y)>=0,nd=(x,y)=>{if(!usePd)return ndHex(x,y);const v=pdAt(x,y);return v<0?ndHex(x,y)+40:v};
  const mates=alive().filter(f=>f.team===u.team);
  // monster instincts (instincts.js, design/monster_instincts.md): leanings of ordinary creatures; people, bosses and pets have none, and nothing below changes for them
  const INS=typeof window!=='undefined'?window.GAME_INSTINCTS:null,ins=INS?INS.active(u,TURN):{kind:null,hitRun:false},ictx=ins.kind||ins.hitRun?{foes:foes.filter(f=>!f.totem&&!hidden(f,u)),mates,dist,nbrs,flank,round:ROUND()}:null;
  const bias=(A,f)=>ins.kind&&!f.totem&&!hidden(f,u)?INS.foeBias(ins,u,f,A,ictx):0,mad=ins.kind==='mindless'; // mad: walks into danger, hazards and threat zones without a thought
  const lvl=u.factor||1,amb=hidden(u),spellUser=t=>t.ab.some(a=>AB[a]&&AB[a].tags&&AB[a].tags.includes('spell')&&AB[a].k==='dmg');
  const est=(a,t)=>{const A=LO.resolve(u,AB[a]);const chg=A.spendVolts?u.volts||0:u.charge||0,base=A.debtDmg?A.debtDmg*(u.debt||0):0;let p=((A.debtDmg?base:effP(u,A,a))+abPct(u,A,t,amb,chg)*(base||LO.base(u,A))+abBonus(u,A,t,amb,chg))*abMult(A,t,u)*LO.dealtMult(u)*LO.debtMult(u)*LO.totemMult(totems,u,dist)*(wells.length?LO.wellMult(wells,u,t,A,dist):1);
    if(A.flank&&(amb||flank(u,t)))p*=amb?2:1.5;if(A.flurry)p*=A.flurry;if(u.st.wither)p*=CR.damage.witherMultiplier;
    for(const k in CR.statuses){const D2=CR.statuses[k];if(D2.damageTakenMultiplier&&t.st[k]>0)p*=D2.damageTakenMultiplier}
    const mp=LO.mitigationPct(u,t,A);if(mp)p=mp>=100?0:Math.max(CR.loadout.minHit,p*(1-mp/100));
    if(!A.ignore){if(t.guard)p*=CR.damage.guardMultiplier;if(!A.pierceShield)p-=Math.min(t.st.shield||0,p)*0.6}return Math.max(0,p)};
  const RW={nulled:t=>spellUser(t)?5:0.3,scorched:1,frostbite:1,shock:1,slow:3,pin:4,root:4,stun:9,wither:3,marked:3,blind:3,taunt:2,confused:7,charm:9,mez:8,dontAct:8,silence:t=>spellUser(t)?7:2,exposed:3,chill:3,judged:5,fear:t=>dist(t,u)<=(t.mv||3)+1?4:1,dizzy:t=>t.ab.some(x=>AB[x]&&(AB[x].tags||[]).includes('weapon'))?4:2,disrupt:t=>Object.values(t.cd||{}).some(n=>n>0)?6:2,grievous:t=>t.max-t.hp>6*lvl||t.ab.some(x=>AB[x]&&AB[x].k==='heal')?4:1.5,disarm:t=>!t.wpn||t.wpn.id==='unarmed'||t.wpn.id==='natural'?0.2:t.ab.some(x=>AB[x]&&LO.weaponSkill(AB[x]))?6:3,fatigue:6,gloom:1,unraveled:1,static:1,madness:t=>t.manaMax&&t.ab.some(x=>AB[x]&&LO.isSpell(AB[x])&&manaCost(t,x)>0)?7:0.2,quarry:t=>3+4*t.hp/t.max,sickened:1,spores:1,exalted:t=>foes.length&&alive().some(m=>m.team===u.team&&m!==u&&m.hp<m.max*0.8&&dist(m,t)<=4)?4:1.5};
  // Effect values (design/effect_values.md): the table's formulas, fed this target and this moment. Values are at level-1 scale, like d/lvl.
  const EF=EFX||(typeof GAME_EFFECTS!=='undefined'?GAME_EFFECTS:null),SDEF=CR.statuses,REFV=EF&&EF.REF,outC=new Map();
  const outOf=t=>{if(outC.has(t))return outC.get(t);let b=0;for(const x of t.ab||[]){const X=AB[x];if(!X||(X.k!=='dmg'&&X.k!=='heal')||!X.parts||!X.c)continue;b=Math.max(b,LO.base(t,LO.resolve(t,X))/X.c/(t.factor||1))}
    const o=REFV.out*Math.max(0.3,Math.min(3,b/5.25));outC.set(t,o);return o}; // 5.25: the average best skill per AP at the reference
  const reachC=new Map(),reachOf=t=>{if(reachC.has(t))return reachC.get(t);let r=0;for(const x of t.ab||[]){const X=AB[x];if(X&&X.k==='dmg')r=Math.max(r,LO.resolve(t,X).r||1)}reachC.set(t,r);return r}; // a unit's longest damaging reach
  const ctxFor=(t,friend)=>{const healer=t.ab.some(x=>AB[x]&&AB[x].k==='heal'),ranged=t.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>=3),adj=alive().some(f=>f.team!==t.team&&dist(f,t)<=1);
    return {out:outOf(t),dmgShare:healer?0.5:0.9,spellShare:spellUser(t)?0.8:0.05,weaponShare:t.ab.some(x=>AB[x]&&LO.usesWeapon(AB[x]))?0.8:0.2,rangedShare:ranged?0.8:0.1,
      moveNeed:adj?0.1:0.8,castChance:t.cast?1:0,manaNeed:t.manaMax&&t.ab.some(x=>AB[x]&&manaCost(t,x)>0)?Math.max(0,1-t.mana/t.manaMax):0,turnsLeft:REFV.turnsLeft*Math.max(0.3,Math.min(1,t.hp/t.max+0.2)),manaPool:t.manaMax||0,pFollow:0,
      inc:friend?REFV.inc*(alive().some(f=>f.team!==t.team&&dist(f,t)<=3)?1.5:0.4):REFV.inc}};
  // Phase 5, focus (design/ai_tactics.md): an HP off a foe is worth more on a foe that does much with few HP left (output per HP), against the foes' average,
  // so the side spends its blows where they end the most output soonest: the same foe for everyone, as a rule, without a shared plan.
  const fragF=t=>outOf(t)/Math.max(1,t.hp/(t.factor||1)),fragFoes=foes.length?foes.reduce((a,f)=>a+fragF(f),0)/foes.length:1,FW=1;   // tai_vs against phase 4: weight 1 3v3 52.5%, 5v5 52.2%; 0.5: 50.7%, 53.5%; 2: 50.5%, 51.5%
  let PLAN=null;   // the side's plan for this battle (team_tactics.js), set below
  const foc=t=>EF&&!t.totem&&t.team!==u.team?Math.max(0.5,Math.min(2,1+FW*(fragF(t)/Math.max(1e-6,fragFoes)-1)))*(PLAN?PLAN.foe(t):1):1;
  // what status k (from fx value q) is worth to t, counting only what is new: a status already on adds only the turns beyond what is left
  const stVal=(k,q,t,friend)=>{if(!EF||k==='shield')return 0;const sd=SDEF[k];if(t.st.tranquil>0&&!friend&&SDEF.tranquil.immune.includes(k))return 0;
    let n=Array.isArray(q)?q[0]:q;const cur=t.st[k];if(cur&&!(sd&&sd.stackable)&&!Array.isArray(q)){const left=typeof cur==='number'?cur:1;if(typeof n==='number'&&n<=left)return 0;if(typeof n==='number')n-=left}
    const v=EF.status(SDEF,k,Array.isArray(q)?[n,q[1]]:n,1,ctxFor(t,friend)).v;return k==='fear'?v*(dist(t,u)<=(t.mv||3)+reachOf(t)?1.5:0.3):v}; // Fear keeps t off this unit alone: worth it on one that could come for it
  const SELF_HAND=new Set(['shield','vessel','vanish','taunt','kings_writ','lantern','break_word','unbent','running_fire','last_rider','steeled','thorns','zoc','holdline','lockdown','unmovable','standfast','parry','siege','farsight','haste','reckless','exposed','winded','dazed','evasion','widen','reach','twin','quickcast','regen','deathSave']);   // self statuses priced by hand in the self block
  const rider=(A,t)=>{if(t.totem)return 0;let v=0;const fx=A.fx||{};
  v+=kitRider(A,t);if(t.team!==u.team)v+=LO.pv.aiSkill(u,A,t); // what this side's passives add
  if(A.blessing&&(u.bless||0)<CR.blessing.max&&u.ab.some(x=>AB[x]&&AB[x].k==='heal')&&alive().some(m=>m.team===u.team&&m.hp<m.max*0.85))v+=2;
  if(A.drainIfPulled&&u.pulled&&u.pulled.has(t))v+=7; // Soul Leech on a pulled foe: full heal
  if(u.ab.includes('soul_leech')&&!(u.cd.soul_leech>0)&&L>=A.c+2&&A.triggers&&A.triggers.some(g=>g.effects&&g.effects.some(e=>e.type==='pull'&&e.target==='victim')))v+=4; // setting up Leech
    if(A.stagger)v+=EF?EF.RIDER.stagger(A.stagger,Object.assign({},REFV,ctxFor(t))):(t.cast?10+A.stagger/5:A.stagger/7);
    if(A.detonate){let n=0;for(const k of A.detonate.statuses)if(t.st[k])n+=LO.dotTotal(t.st[k]);let m=1;for(const k in A.detonate.perStack||{})m+=A.detonate.perStack[k]*LO.stacks(t,k);v+=n*m*(1+(A.detonate.heal&&u.hp<u.max?A.detonate.heal*0.6:0))/lvl*0.7}
    if(A.judgedBurst&&t.st.judged>0)v+=foes.filter(f=>f!==t&&f.st.judged>0&&dist(f,t)<=A.judgedBurst.radius).length*LO.base(u,A)*A.judgedBurst.frac/lvl;
    if(A.healSelfPerHit)v+=Math.min(u.max-u.hp,A.healSelfPerHit.base+A.healSelfPerHit.perBleed*LO.dotCount(t,'bleed'))/lvl*0.8;
    if(A.healPerFeared&&!(t.st.tranquil>0))v+=Math.min(u.max-u.hp,A.healPerFeared)/lvl*0.8;
    if((A.voltGain||A.voltPerHit)&&(u.volts||0)<CR.volts.max)v+=1.5;
    if(A.encore){if(A.parts&&A.parts.length)v+=LO.applyPct(LO.base(u,A),LO.mitigationPct(u,t,A))/lvl*0.6;else v+=2}
    if(fx.chill&&LO.stacks(t,'chill')>=CR.statuses.chill.resetAt-1&&!(t.st.tranquil>0))v+=8; // the third Chill Freezes
    if(fx.static&&LO.stacks(t,'static')>=CR.statuses.static.resetAt-1)v+=LO.elemHit(LO.dischargePower(u),t,'electric')/lvl; // the third Static discharges
    if(EF){for(const k in fx)v-=stVal(k,fx[k],t)}else{for(const k of ['poison','bleed','burn'])if(fx[k]&&!t.st[k]){const q=Array.isArray(fx[k])?fx[k]:[2,fx[k]];v+=q[0]*q[1]/lvl*0.8}
    for(const k in fx){const w=RW[k];if(w&&!(t.st[k]>0))v+=typeof w==='function'?w(t):w}}   // the effect table, or the old weights without it
    if(A.triggers&&A.triggers.some(g=>g.effects&&g.effects.some(e=>(EF?/stealMeter|stripBuffs|detonateDots/:/push|pull|stealMeter|stripBuffs|detonateDots/).test(e.type))))v+=3; // a shove on open ground is worth about nothing (effect table): the ground below counts
    for(const g of A.triggers||[])for(const e of g.effects||[])if((e.type==='push'||e.type==='pull')&&e.target==='victim'){const P=pushPath(t,u,e.hexes||1,e.type);v+=(P.fall+(P.hit?LO.collisionDmg(t):0))/lvl // a push off a ledge or into a wall is worth its damage
      const end=P.steps.length?{x:P.steps[P.steps.length-1][0],y:P.steps[P.steps.length-1][1]}:null; // a shove that breaks a melee-only foe's contact costs it a move (2 AP) to come back (user, 2026-12-19)
      if(EF&&e.type==='push'&&end&&reachOf(t)<=1){const mine=alive().filter(m=>m.team===u.team&&!m.obj),before=mine.some(m=>dist(m,t)<=1),after=mine.some(m=>m!==u&&dist(m,end)<=1)||dist(u,end)<=1;
        if(before&&!after){v+=2*outOf(t)/3;if(reachOf(u)<=1&&!foes.some(f=>f!==t&&dist(f,u)<=1))v-=2*outOf(u)/3}}} // the shover pays the same if it was melee-only with no one else beside it
    if(A.drain||A.drainShield||A.drainAlly)v+=2;if(A.drainPerDebuff)v+=Math.min(u.max-u.hp,LO.base(u,A)*(A.drain+A.drainPerDebuff*LO.selfDebuffs(u)))/lvl*0.9;if(A.leap)v+=2;if(A.selfFx&&A.selfFx.feral)v+=1.5;if(A.petStrike)v+=(A.petStrike.p?A.petStrike.p/lvl:4);if(A.aiBonus)v+=A.aiBonus;if(A.randomEach)v+=4.5;if(A.banner&&u.doctrine)v+=3;if(A.orderAlly&&LO.orderTarget(u,alive(),dist,A.orderAlly))v+=3.5;if(A.pincer&&LO.pincered(u,t,alive()))v+=A.pincer.stagger/5;if(A.spendVerse&&A.spendVerse.atMax&&u.verse>=CR.verse.max)v+=4;for(const g of A.triggers||[])for(const e of g.effects||[]){if(e.type==='gainCharge'&&e.target==='self'&&u.charge<CR.charge.max)v+=2.5;if(e.type==='heal'&&e.target==='self')v+=Math.min(e.amount,u.max-u.hp)/lvl*0.8;if(e.type==='gainMana'&&e.target==='self'&&u.manaMax&&u.mana<u.manaMax*0.6)v+=Math.min(e.amount,u.manaMax-u.mana)*0.6}return v};
  // Monk: an opener is worth more when a finisher can follow it with the Flow it adds.
  const flowGain=A=>A.opener&&u.lastOpener!==A.id&&(u.flow||0)<CR.flow.max&&u.ab.some(x=>AB[x]&&AB[x].finisher&&cost(u,x)+A.c<=L&&!(u.cd[x]>0)&&!blockReason(u,x))&&near(u,3)>0;
  // Rogue, Ascetic, Shadowmage: what a hit adds besides its damage.
  const kitRider=(A,t)=>{let v=0;
    if(A.spray){const SA=LO.sprayAbility(A),pw=LO.base(u,SA);for(const [f,sh] of LO.sprayHits(A,u,t,alive().filter(f=>f.team===u.team||!hidden(f,u)),dist,inb)){const d=LO.applyPct(pw*sh,LO.mitigationPct(u,f,SA));
      if(f.team===u.team)v-=AI_OWN*(d/lvl+1.5)+(d>=f.hp&&!f.totem?50:0);else v+=d/lvl+(f===t?1:1.5)+(A.spray.freezeAt&&LO.stacks(f,'frostbite')===A.spray.freezeAt-1?7:0)}}
    if(A.allStacks&&A.allStacks.need.every(k=>t.st[k]>0))v+=5;
    {const vl=LO.vineLash(wilds,u,t,A,dist);if(vl)v+=Math.max(0,LO.elemHit(vl,t,'nature'))/lvl}
    if(flowGain(A))v+=3.5;
    if(u.coatN>0&&LO.usesWeapon(A))v+=u.coat==='poison'?(t.st.poison?1.5:3):u.coat==='sap'?(t.mana>0?2:0):t.cast?9:1.5;
    const lk=LO.linkOf(u);if(lk){const miss=lk.max-lk.hp;if(miss>0&&(A.linkShare||A.linkMend))v+=Math.min(miss,A.linkShare?LO.base(u,A)*A.linkShare:A.linkMend)/lvl*0.8;if(A.linkMove&&NEG.some(k=>lk.st[k]))v+=5}
    if(A.blinkAfter)v+=u.shivAt===t&&u.shivN>0?4:left()>=2?1.5:0;   // the second in a row buys a free Blink Strike
    if(A.drainMana)v+=Math.min(A.drainMana.cap,Math.floor((t.mana||0)*A.drainMana.pct))*(u.mana<u.manaMax*0.6?0.5:0.15);   // stolen mana: worth more to one who is running dry
    if(A.shadeGain&&(u.shade||0)<CR.shade.max)v+=2;if(A.shadePerHit&&(u.shade||0)<CR.shade.max)v+=1.5;if(A.shadeSpend)v+=LO.shadeCombo(u.shade)?2:-1.5;
    if(A.release&&u.runes)v+=LO.rune.worth(u,t,null,A);
    // class overhaul phase 4: a Warlord's mark, the Ascetic's Tether, a bolt that goes on through, a warning to a foe that must come close
    if(A.cmdMark){const m=LO.rw.mark(u);v+=m===t?0.5:(m?0.5:2)+Math.min(2,mates.filter(w=>w!==u&&dist(w,t)<=(w.mv||3)+reachOf(w)).length)*0.7}
    if(t.st.command_mark>0&&mates.some(w=>w!==u&&w.cmdTarget===t&&(w.command||0)<CR.command.max))v+=1.2;
    if(A.k==='dmg'&&LO.usesWeapon(A)&&u.ab.includes('spirit_link'))for(const f of LO.rw.onTether(u))v+=Math.min(f.hp,LO.applyPct(CR.link.tether*u.pa,LO.partPct(null,f,{stat:'magic'})))/lvl;
    if(A.behind){const b=LO.farSide(u,t),f=at(b.x,b.y);if(f&&f!==u&&!f.totem){const d=LO.applyPct(LO.base(u,A)*A.behind,LO.mitigationPct(u,f,A));v+=f.team===u.team?-AI_OWN*(d/lvl)-(d>=f.hp?50:0):d/lvl+(d>=f.hp?10:0)}}
    if(A.chainShare&&A.area==='chain')for(const f of foes.filter(f=>f!==t&&!hidden(f,u)&&dist(f,t)<=CR.areaShapes.chain.radius).sort((p,q)=>dist(p,t)-dist(q,t)).slice(0,CR.areaShapes.chain.extraTargets)){const d=LO.applyPct(LO.base(u,A)*A.chainShare,LO.mitigationPct(u,f,A));v+=Math.min(d,f.hp)/lvl*foc(f)+(d>=f.hp?10:0)}
    if(A.shoveStep&&!t.totem&&!isBlocked(t,'forcedMove'))v+=1.5+mates.filter(m=>m!==u&&dist(m,t)===1&&m.hp<m.max*0.5).length*2;
    if(A.drags&&!t.totem&&!isBlocked(t,'forcedMove')&&dist(t,u)>1)v+=1+mates.filter(m=>m!==u&&!m.totem&&dist(m,u)<=2).length*1.2;
    if(A.shatters&&LO.stacks(t,'exposed')>0)v+=(t.st.shield||0)*0.6/lvl+(t.guard?4:0)+foes.filter(f=>f!==t&&!f.totem&&dist(f,t)===1).length*1.5-LO.stacks(t,'exposed')*0.7;
    if(A.warns)v+=t.st.warned>0?-5:LO.meleeWeapon(t.wpn)&&dist(t,u)>1&&dist(t,u)<=(t.mv||3)+1?3:-1.5;
    if(A.stunIfFlank&&(amb||flank(u,t))&&!(t.st.stun>0))v+=7;
    if(A.riftEcho){const o=LO.riftEcho(rifts,u,t,A.riftEcho,dist);if(o)v+=foes.filter(f=>f!==t&&!hidden(f,u)&&dist(f,o)<=A.riftEcho).length*4}
    if(REFV){const fx=A.fx||{};   // combos the kit can cash next turn (worth what they pay, times the chance they follow)
      if(A.wild&&A.wild.kind==='thorn'){const wf=u.ab.find(x=>AB[x]&&AB[x].wildfire);if(wf)v+=foes.filter(f=>!hidden(f,u)&&dist(f,t)<=(A.radius||0)).length*(LO.base(u,AB[wf])/lvl+4)*REFV.pFollow*0.5}}   // Ranger: thorns for Wildfire
    if(A.burstMa){v+=foes.filter(f=>!hidden(f,u)&&dist(f,u)<=1&&dist(t,u)>1).length*A.burst/lvl}
    return v};
  const coatValue=(a,A)=>{if(u.coatN>0||!near(u,4))return 0;if(!u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&LO.usesWeapon(AB[x])&&cost(u,x)+A.c<=L&&!(u.cd[x]>0))&&!near(u,1))return 0;
    return A.coat==='poison'?6:A.coat==='sap'?(foes.some(f=>f.mana>=3&&spellUser(f)&&dist(f,u)<=4)?7:0.5):foes.some(f=>f.cast&&dist(f,u)<=4)?10:3};
  // Ascetic: link whoever needs it most.
  const linkNeed=t=>(1-t.hp/t.max)*10+(near(t,2)?4:1)-(t.owner?3:0);
  // Shadowmage: where a rift pays: foes beside it (Rift Pulse), more when it completes the pair.
  const riftPlan=(a,A)=>{const mine=LO.riftsOf(rifts,u);if(mine.length>=2&&mine.some(r=>foes.some(f=>dist(f,r)<=2)))return null;let best=null,bv=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!riftTileOk(u,A,x,y))continue;const p={x,y};let v=0;for(const f of foes)if(!hidden(f,u)){const d=dist(f,p);v+=d<=1?3:d<=2?0.5:0}
      if(!v)continue;if(mine.length===1){v+=2;if(dist(mine[0],p)<3)v-=2}v+=mine.some(r=>dist(r,p)<=1)?-3:0;if(v>bv){bv=v;best=p}}
    return best&&bv>=3?[Math.min(11,bv),best]:null};
  // Enchanter: an enchantment is worth most on an ally whose weapon does its work and who is close enough to swing it.
  // which enchantment suits: Frost and Storm count to three, so they gain from stacks already there, a second enchanted ally and many-hit weapons
  const enchantFit=(k,t,f0)=>{if(k==='flame_enchant')return 1.05;const st=k==='storm_enchant'?'static':'chill',many=t.ab.some(x=>AB[x]&&AB[x].shots>1);
    return(k==='storm_enchant'?1.02:1.04)+0.15*LO.stacks(f0,st)+(alive().some(m=>m!==t&&m.team===u.team&&m.st[k]>0)?0.15:0)+(many?(k==='storm_enchant'?0.25:0.1):0)};
  const enchantValue=(A,t)=>{if(t.totem||LO.enchantOf(t))return 0;const k=enchantOfCast(u,A),E=CR.statuses[k].enchant,pw=x=>effP(t,LO.resolve(t,AB[x]),x),dm=t.ab.filter(x=>AB[x]&&AB[x].k==='dmg'),top=Math.max(1,...dm.map(pw)),wp=Math.max(0,...dm.filter(x=>LO.usesWeapon(AB[x])).map(pw)),w=Math.min(1,wp/top);
    const reachW=(t.wpn&&t.wpn.r)||1,f0=foes.filter(f=>!hidden(f,u)).sort((p,q)=>dist(p,t)-dist(q,t))[0];if(!f0)return 0;const d=dist(f0,t),close=d<=t.mv+reachW?1:d<=t.mv*2+reachW?0.5:0.15;
    const res=Math.max(0,1-LO.partPct(null,f0,{stat:'magic',element:E.element})/100);return (2+u.ma/lvl*0.55)*w*w*close*res*enchantFit(k,t,f0)};
  const ally=(A,t)=>{const EFA=EF;let v=0;const fx=A.fx||{},th=near(t,3)>0;if(A.enchant)return enchantValue(A,t);
    if(A.spendVolts&&A.spendVolts.shieldPer&&th)v+=(u.volts||0)*A.spendVolts.shieldPer/lvl*0.5;
    if(A.giveManaPct&&t.manaMax)v+=Math.min(t.manaMax*A.giveManaPct,t.manaMax-t.mana)*0.4;
    if(A.giveMana&&t.manaMax&&t.mana<t.manaMax*0.7)v+=Math.min(A.giveMana,t.manaMax-t.mana)*0.5;if(!EFA&&(fx.tempo1||fx.tempo2)&&!(t.st.tempo2>0))v+=1.5;
    if(A.linkBleed&&!(t.st.bloodthirst>0))v+=near(t,3)?3:0.5;
    if(fx.shield)v+=Math.max(0,Math.min(fx.shield/lvl,12)-(t.st.shield||0)/lvl*0.6)*(th?0.7:0.25);if(!EFA){if(fx.haste&&!(t.st.haste>0))v+=th?2.5:4;if(fx.clarity&&!(t.st.clarity>0)&&t.manaMax&&t.mana<t.manaMax*0.7)v+=Math.min(8,(t.manaMax-t.mana)*0.35);if(fx.empowered&&!(t.st.empowered>0))v+=5}
    if(fx.regen&&!(t.st.regen>0)){const q=fx.regen;v+=Math.min(q[0]*q[1],t.max-t.hp+(th?q[0]*q[1]*0.4:0))/lvl*0.6}if(!EFA&&fx.deathSave&&!(t.st.deathSave>0))v+=t.hp<t.max*0.5?9:2;
    if(EFA){for(const k in fx){if(k==='shield'||k==='regen'||(k==='clarity'&&!(t.manaMax&&t.mana<t.manaMax*0.9))||(k==='fire_tonic'&&(t.st.fire_tonic>0||!near(t,Math.max(3,reachOf(t))))))continue;if(k==='deathSave'&&t.hp>=t.max*0.5){v+=0.2*stVal(k,fx[k],t,true);continue}v+=stVal(k,fx[k],t,true)}}   // the effect table, for this ally now
    else{if(fx.quick&&!(t.st.quick>0))v+=th?1.5:3;if(fx.rage&&LO.stacks(t,'rage')<CR.statuses.rage.stackable)v+=th?3.5:1.5;
    for(const k of ['zoc','thorns','intercept','steeled','unmovable','farsight','vanish','siege'])if(fx[k]&&!(t.st[k]>0))v+=th?3:1}
    if(A.cleanse)v+=5*Math.min(A.cleanse,NEG.filter(k=>t.st[k]).length);if(A.transferStatus&&NEG.some(k=>t.st[k]))v+=6;
    if(!EFA&&fx.featherfall&&!(t.st.featherfall>0))v+=ht(t.x,t.y)>=2&&near(t,2)?3:0.2;
    if(A.triggers)for(const g of A.triggers)for(const e of g.effects||[])if(e.type==='gainMeter'&&e.target==='target')v+=Math.min(e.amount||0,100-t.meter)/6;
    if(A.drawOut){const k=LO.rune.drawable(t);if(k)v+=k[0]==='burn'?Math.min(8,2+LO.dotTotal(t.st.burn)/lvl*0.8):k[0]==='chill'?2+1.5*LO.stacks(t,'chill'):1.5+1.5*LO.stacks(t,'static')} // Rune Guard
    if(A.aiBonus)v+=A.aiBonus;
    if(fx.tranquil&&!(t.st.tranquil>0))v+=foes.some(f=>dist(f,t)<=5&&f.ab.some(x=>AB[x]&&AB[x].fx&&Object.keys(AB[x].fx).some(k=>CR.statuses.tranquil.immune.includes(k))))?2.5:0.2;
    if(!Object.keys(fx).length&&!A.cleanse&&!A.transferStatus&&!A.giveMana)v+=2;return v};
  const echoV=(A,t,v)=>A.echoNet&&totems.length?LO.echoTargets(totems,u,t,mates,dist,A.k==='buff').reduce((s,m)=>s+(A.k==='buff'?v*A.echoNet*(near(m,3)?0.6:0.2):Math.min(v*A.echoNet,m.max-m.hp))/lvl,0):0;
  // Warden: ground is worth the foes it catches or fences in, and the friends it arms.
  const wildPlan=(a,A)=>{let best=null,bv=0;const kind=A.wild.kind;
    for(const c of alive()){if(!inRange(u,A,c.x,c.y))continue;const fp=aoeFootprint(u,A,c),has=k=>fp.tiles.has(k.x+','+k.y);if(wilds.some(e=>e.owner===u&&e.kind===kind&&e.turns>1&&has(e)))continue;let v=0;
      for(const f of foes)if(!hidden(f,u)){if(has(f))v+=(kind==='briar'?LO.base(u,A)/lvl+3:4.5);else if(nbrs(f.x,f.y).some(([x,y])=>fp.tiles.has(x+','+y)))v+=1}
      for(const m of mates)if(has(m)&&near(m,3))v+=m===u?2:1;
      if(v>bv){bv=v;best={x:c.x,y:c.y}}}
    return best&&bv>=3?[Math.min(14,bv),best]:null};
  // Stormcaller: a rod or a storm is worth the foes it covers now.
  const skyPlan=(a,A)=>{const list=A.k==='rod'?rods:storms;if(list.some(r=>r.owner===u))return null;const rad=A.k==='rod'?2:A.radius;let best=null,bv=0;
    for(const c of alive()){if(!inRange(u,A,c.x,c.y))continue;const near0=foes.filter(f=>!hidden(f,u)&&dist(f,c)<=rad);let v=0;
      if(A.k==='rod'){v=near0.length*3+(u.ab.some(x=>AB[x]&&(AB[x].spendVolts||AB[x].tempest))?near0.length:0)}
      else{const rod=LO.rodOf(rods,u),pw=LO.base(u,A)/lvl;v=near0.length?pw*(Math.min(3,near0.length)*1.4+(near0.some(f=>f.st.static>0)?1:0)+(rod&&dist(rod,c)<=A.radius?1:0))*(1+0.2*Math.min(3,Math.floor((u.volts||0)/2))):0}
      if(v>0)v-=alive().filter(f=>f.team===u.team&&dist(f,c)<=rad).length*(A.k==='rod'?3:AI_OWN*LO.base(u,A)/lvl);
      if(v>bv){bv=v;best={x:c.x,y:c.y}}}
    return best&&bv>=4?[Math.min(24,bv),best]:null};
  // Healing already cast at this friend and still on its way (Heal has a cast time): not to be given twice. Half counts for one who may fall before it lands.
  const healDue=t=>{let s=0;for(const m of alive()){const K=m.cast,A0=K&&m.team===u.team&&AB[K.a];if(!A0||A0.k!=='heal')continue;const A=LO.resolve(m,A0),on=A.self?m:K.tile;
    if(K.t===t||(A.area&&on&&dist(on,t)<=(A.radius||1)))s+=effP(m,A0,K.a)*LO.triageMult(A,t)}return s&&t.hp<t.max*0.35&&foes.some(f=>!hidden(f,u)&&dist(f,t)<=(f.mv||3)+reachOf(f))?s*0.5:s};
  const heal=(a,t)=>{const A=LO.resolve(u,AB[a]),P=effP(u,A,a),lk=A.linkToo&&t===u?LO.linkOf(u):null,miss=Math.max(t.max-t.hp-healDue(t),lk?lk.max-lk.hp:0);if(miss<Math.max(3*lvl,P*0.4))return 0;const v=Math.min(P*LO.triageMult(A,t),miss)/lvl*(t.hp<t.max*AI.healBelowFraction?1.6:1)*(PLAN?PLAN.heal:1)+ally(A,t);return u.bless>0&&LO.manaCost(AB[a])>0?v*1.15:v};
  // Shaman: a totem is worth what its aura adds to the allies (and takes from the foes) it newly covers, more when it joins the network.
  const totemPlan=(a,A)=>{const R=CR.totems,mine=totems.filter(t=>t.owner===u);let best=null,bv=0;
    const covered=(m,kind)=>mine.some(t=>t.totem===kind&&dist(t,m)<=R.radius&&t.turns>1);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!totemTileOk(u,A,x,y))continue;const p={x,y};let v=0;
      for(const m of mates){if(dist(p,m)>R.radius||covered(m,A.totem))continue;const hot=near(m,4)>0?1:0.35;
        if(A.totem==='ward')v+=Math.min(A.pulse/lvl*1.8,9)*hot;else if(A.totem==='flame')v+=0;else v+=m.manaMax&&m.mana<m.manaMax*0.7?Math.min(m.manaMax-m.mana,9)*0.4:0.3}
      if(A.totem==='flame')for(const f of foes)if(!hidden(f,u)&&dist(p,f)<=R.radius&&!covered(f,'flame'))v+=Math.min(f.hp,A.pulse)/lvl*2.5+1;   // its fire on each foe near it, over its turns (fading)
      if(v<=0)continue;
      if(mine.some(t=>dist(t,p)<=R.link))v+=1.5;if(near(p,1))v-=2;if(mine.length>=R.max)v-=4;
      v+=(R.radius-Math.min(R.radius,nd(x,y)))*0.1;
      if(v>bv){bv=v;best=p}}
    return best&&bv>3?[Math.min(14,bv),best]:null};
  // Cleric: ground worth hallowing holds hurt friends or foes who would burn.
  const hallowPlan=(a,A)=>{let best=null,bv=0;
    for(const c of alive()){if(!inRange(u,A,c.x,c.y))continue;const tiles=new Set(SH.footprint(A,u,c,inb).map(([x,y])=>x+','+y));let v=0;
      for(const m of alive()){const k=m.x+','+m.y;if(!tiles.has(k)||holyGround.some(g=>g.x===m.x&&g.y===m.y&&g.team===u.team))continue;
        if(m.team===u.team)v+=near(m,2)?Math.min(A.holy.regen*2,m.max-m.hp+A.holy.regen)/lvl*1.2:Math.min(A.holy.regen*2,m.max-m.hp)/lvl*0.6;else if(!hidden(m))v+=A.holy.dmg*1.6/lvl+1}
      if(v>bv){bv=v;best={x:c.x,y:c.y}}}
    return best&&bv>2.5?[bv,best]:null};
  // Spirit Recall: bring an ally out of the thick of it.
  const recallValue=(A,t)=>{if(isBlocked(t,'forcedMove'))return 0;const P=pushPath(t,u,A.recall,'pull'),end=P.steps[P.steps.length-1];if(!end)return 0;
    const to={x:end[0],y:end[1]},now=near(t,1),then=near(to,1);if(then>=now)return 0;return (now-then)*(t.hp<t.max*0.5?7:t.hp<t.max*0.75?3:0.5)-P.fall/lvl};
  // will f act, free to move, before u's cast of A lands? STAY: the chance that one who may move is still there
  const STAY=0.4,mayMove=(A,f)=>A.ct>0&&f!==u&&!f.totem&&!f.obj&&!isBlocked(f,'move')&&!(f.st.stun>0||f.st.freeze>0||f.st.mez>0)&&(CR.turn.meterThreshold-f.meter)/sp(f)<LO.castNeed(u,A)/sp(u);
  const pick=(a,all)=>{const R=LO.resolve(u,AB[a]),list=all.filter(x=>!lofBlock(u,R,u,x.x,x.y));if(u.wants&&list.includes(u.wants))return[u.wants]; // a boss set on one of them (boss.js, "The empty belly")
    const tn=list.filter(x=>x.st.taunt>0&&x.team!==u.team);return tn.length?tn:list}; // no one spends a turn on a shot the ground stops
  // Archer: an arrow is worth what it adds to the next shot, times the shots that can still follow it this turn (it costs 1 AP and lasts the turn). One nock a turn.
  const shotValue=()=>{const A=LO.resolve(u,AB[u.attackId]);let b=0,on=false;for(const t of foes){if(hidden(t))continue;const hit=canHit(u,A,u,t);const v=(est(u.attackId,t)/lvl+rider(A,t)+(est(u.attackId,t)>=t.hp?12:0))*(hit?1:0.5);if(v>b){b=v;on=hit}}return[b,on]};
  const arrowValue=(a,A)=>{if(u.arrowTurn===TURN||u.arrow===A.equip||!LO.shooter(u.wpn))return 0;const was=u.arrow,now=shotValue()[0];u.arrow=A.equip;const [then,on]=shotValue();u.arrow=was;
    const shots=on?Math.min(2,Math.floor((L-cost(u,a))/Math.max(1,cost(u,u.attackId)))):0,gain=then-now;return gain>0.5?gain*shots:0};
  // Tracker: a trap is worth what it would do to the foes likely to step on it (their walk toward us), more when it links into a chain.
  const walkOf=f=>{const goal=mates.slice().sort((p,q)=>dist(p,f)-dist(q,f))[0],o=[];let c={x:f.x,y:f.y};for(let i=0;i<f.mv&&goal&&dist(c,goal)>1;i++){const n=nbrs(c.x,c.y).filter(([x,y])=>inb(x,y)&&!rockAt(x,y)&&canStep(c.x,c.y,x,y,jumpOf(f))).sort((p,q)=>dist({x:p[0],y:p[1]},goal)-dist({x:q[0],y:q[1]},goal))[0];if(!n)break;c={x:n[0],y:n[1]};o.push(n[0]+','+n[1])}return o};
  let walks=null;
  const trapPlan=(a,A)=>{walks=walks||foes.filter(f=>!hidden(f,u)).map(f=>[f,walkOf(f)]);
    const worth=(f,m)=>{const q=u.quarry===f&&f.st.quarry>0?2:1;return LO.applyPct(LO.base(u,A)*m*q,LO.mitigationPct(u,f,A))/lvl+rider(A,f)*0.8+(LO.base(u,A)*m*q>=f.hp?8:0)};
    const mine=traps.filter(r=>r.owner===u&&AB[r.a].chain);let best=null,bv=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!trapTileOk(u,A,x,y))continue;const tile={x,y},tiles=new Set(SH.footprint(A,u,tile,inb).map(([p,q])=>p+','+q));
      const links=A.chain?Math.min(2,mine.filter(r=>dist(r,tile)<=CR.trapChain.reach).length):0,mult=LO.chainMult(links,0);let v=0;
      if(A.persist)for(const f of foes)if(!hidden(f,u)&&onTiles(f,tiles))v+=worth(f,1);
      let step=0;for(const [f,w] of walks){let p=0;for(const t of tiles){const i=w.indexOf(t);if(i>=0&&(A.persist||t===x+','+y))p=Math.max(p,0.8-0.08*i)}
        if(!p){const d=dist(tile,f);if(d<=2&&(A.persist?tiles.has(x+','+y):true))p=d===1?0.35:0.2}if(p){const v0=worth(f,mult)*p;if(v0>step)step=v0}}
      v+=step;
      if(step>0){if(A.chain){v+=links*2;for(const [f] of walks)if(dist(f,tile)<=1&&A.area&&A.radius)v+=0.5}
        if(A.oil&&(u.ab.includes('explosive_trap')))v+=1.5}
      if(A.chain&&mine.length>=CR.trapChain.max)v-=3;
      if(v>bv){bv=v;best=tile}}
    return best&&bv>1.5?[Math.min(14,bv+2),best]:null};
  // Warlord: which doctrine the fight calls for. A hurt side braces, a side in contact presses, a side still closing skirmishes.
  const hpAvg=mates.reduce((s,m)=>s+m.hp/m.max,0)/mates.length,engaged=mates.some(m=>near(m,2)),wantDoc=hpAvg<(u.doctrine==='bastion'?0.7:0.5)?'bastion':engaged||u.doctrine==='blitz'||u.doctrine==='bastion'?'blitz':'skirmish'; // once fighting, stay on Blitz: every switch costs AP
 
  // Warrior: the stance the fight calls for. Hurt and in contact: Riposte; a gap still to close: Vanguard; otherwise Breaker.
  const wantStance=()=>{const has=n=>u.ab.some(x=>AB[x]&&AB[x].stance===n);
    if(has('mantis')&&has('willow'))return near(u,2)&&u.hp>=u.max*0.5?'mantis':'willow';   // Monk: fight back in the press, slip about when far or hurt
    if(has('riposte')&&u.hp<u.max*0.45&&near(u,2))return'riposte';
    if(has('vanguard')&&!near(u,2)&&u.ab.some(x=>AB[x]&&LO.gapCloser(AB[x])))return'vanguard';
    if(has('breaker')&&u.ab.some(x=>AB[x]&&LO.weaponSkill(AB[x])))return'breaker';
    return has('riposte')?'riposte':has('vanguard')?'vanguard':null};
  // ---- class overhaul phase 4 ----
  const atkD=(w,t)=>{const A=LO.resolve(w,AB[w.attackId]);return Math.max(0,LO.applyPct(LO.base(w,A),LO.mitigationPct(w,t,A)))};   // an ordered ally's Attack
  // Command kept can become a Strike! (about half of the best ally's Attack each): a cheap order must beat that while a mark is there to feed it
  const saved=()=>{if(!u.ab.includes('strike_order'))return 0;const b=Math.max(0,...foes.filter(f=>!hidden(f,u)).slice(0,1).flatMap(f=>mates.filter(m=>m!==u&&!m.obj&&!m.totem).map(m=>atkD(m,f))));return Math.min(2.5,b/lvl*0.3)};
  const orderPlan=(a,A,C)=>{
    if(A.cmd==='fight'){const m=LO.rw.mark(u),d=LO.rw.fighters(u).reduce((s,w)=>s+atkD(w,m),0);if(d>0)C.push([d/lvl*foc(m)+(d>=m.hp?12:0),()=>act(u,a,u),a]);return}
    for(const t of targets(u,a)){
      if(A.cmd==='strike'){const f=LO.rw.strikeAim(u,t),d=f?atkD(t,f):0;if(d>0)C.push([Math.min(d,f.hp)/lvl*foc(f)+(d>=f.hp?12:0),()=>act(u,a,t),a]);continue}
      const n=near(t,3);if(!n||t.guard)continue;C.push([3+Math.min(3,n)*1.2+(1-t.hp/t.max)*6+ally(A,t)*0.5-saved(),()=>act(u,a,t),a])}};   // Hold!
  const placePlan=(a,A)=>{let best=null,bv=1.5;const E1=LO.rw,go=(v,p,al)=>{if(v>bv){bv=v;best=[v,()=>{if(al)u.orderFor=al;return summon(u,a,p[0],p[1])}]}};
    if(A.place==='advance'){const m=E1.mark(u),keep=saved();   // send whoever can reach no foe to where one is in reach; pull a shooter out of a melee
      for(const al of E1.takers(u,A)){const r=Math.max(reachOf(al),LO.resolve(al,AB[al.attackId]).r||1),on=foes.filter(f=>!hidden(f,al)),n0=Math.min(99,...on.map(f=>dist(f,al))),far=r>=AI.rangedMinRange;if(n0<=r&&!(far&&n0<=1))continue;
        const was=u.orderFor;u.orderFor=al;const ts=E1.tiles(u,A);u.orderFor=was;
        for(const p of ts){const q={x:p[0],y:p[1]},n=Math.min(99,...on.map(f=>dist(f,q)));if(hzRisk(q.x,q.y))continue;let v;if(far&&n0<=1)v=n>1?4+(n<=r?1:0):0;else v=n<=r?4+(m&&dist(m,q)<=r?2:0)-(far?0.4*Math.max(0,2-n):0):0;go(v-keep,p,al)}}
      return best}
    if(A.place==='drive'){const q=u.quarry;for(const o of E1.driven(u,A)){const st=o.P.steps.slice(0,o.n),fall=st.reduce((s,x)=>s+(x[2]>jumpOf(q)?LO.fallDmg(q,Math.floor(x[2])):0),0),slam=o.n===A.hexes?0:0;let v=(fall+slam)/lvl;
        const tr=traps.find(r=>r.x===o.x&&r.y===o.y&&r.team!==q.team);if(tr){const T=LO.resolve(tr.owner,AB[tr.a]);v+=LO.base(tr.owner,T)*2/lvl+(T.chain?3:2)}
        const soft=p=>mates.filter(m=>m!==u&&dist(m,p)<=1&&reachOf(m)>=AI.rangedMinRange).length+(reachOf(u)>=AI.rangedMinRange&&dist(u,p)<=1?1:0);if(reachOf(q)<=1)v+=2.5*(soft(q)-soft(o));if(hzRisk(o.x,o.y))v+=4;go(v,[o.x,o.y])}
      return best}
    if(A.place==='spring'){for(const p of E1.tiles(u,A)){const r=traps.find(r=>r.owner===u&&r.x===p[0]&&r.y===p[1]&&AB[r.a].chain);if(!r)continue;let v=0;
        LO.trapChain(r,traps,x=>AB[x.a],dist).forEach((c,n)=>{const T=LO.resolve(c.owner,AB[c.a]),at0={x:c.x,y:c.y},on=T.snap?foes.filter(f=>dist(f,at0)<=T.snap).sort((x,y)=>(y===u.quarry)-(x===u.quarry)||dist(x,at0)-dist(y,at0)).slice(0,1):standing().filter(f=>!f.totem&&dist(f,at0)<=(T.radius===undefined?1:T.radius));
          for(const f of on){const d=LO.applyPct(LO.base(c.owner,T)*LO.chainMult(n,0)*(u.quarry===f?2:1),LO.mitigationPct(c.owner,f,T));v+=f.team===u.team?-AI_OWN*d/lvl-(d>=f.hp?50:0):Math.min(d,f.hp)/lvl+(d>=f.hp?12:0)+(T.fx?2:0)}});
        go(v-1,p)}
      return best}
    if(A.place==='root'){const hurt=u.hp<u.max*0.45,n0=near(u,1);for(const p of E1.tiles(u,A)){const q={x:p[0],y:p[1]},n=near(q,1);go(hurt?2.5*(n0-n):n0?0:n?3+n:0,p)}return best}
    return null};
  const rainPlan=(a,A)=>{walks=walks||foes.filter(f=>!hidden(f,u)).map(f=>[f,walkOf(f)]);const S=LO.resolve(u,AB[A.zone]);let best=null,bv=3;const seen=new Set();
    for(const [f0,w0] of walks)for(const k of w0.slice(0,3).concat([f0.x+','+f0.y])){if(seen.has(k))continue;seen.add(k);const [x,y]=k.split(',').map(Number);if(!inb(x,y)||rockAt(x,y)||!inRange(u,A,x,y))continue;let v=0;
      for(const [f,w] of walks)if(w.some(q=>{const [i,j]=q.split(',').map(Number);return dist({x:i,y:j},{x,y})<=(A.radius||1)}))v+=0.65*(Math.min(f.hp,LO.applyPct(LO.base(u,S),LO.mitigationPct(u,f,S)))/lvl*foc(f)+(u.arrow?1:0));   // most foes on that path will take it
      if(v>bv){bv=v;best={x,y}}}
    return best?[bv,best]:null};
  // Powder Keg: what it does to those beside it if u sets it off; 0 for anyone else's keg
  const kegV=k=>k.owner&&k.owner!==u?0:LO.nw.kegHits(u,k).reduce((s,h)=>{if(h.t.team!==u.team&&hidden(h.t,u))return s;const d=Math.max(0,LO.applyPct(h.p,LO.mitigationPct(u,h.t,LO.resolve(u,AB.powder_keg))));return s+(h.t.team===u.team?-AI_OWN*(d/lvl+1)-(d>=h.t.hp?50:0):Math.min(d,h.t.hp)/lvl*foc(h.t)+1+(d>=h.t.hp?12:0))},0);
  const PLh=t=>LO.pv.noHeal(u,t);
  // ---- class overhaul phases 5 and 6: what each new skill (nw) is worth here ----
  const newPlan=(a,A,C)=>{const N=LO.nw,P=N.places,self=v=>{if(v>0.5)C.push([Math.min(16,v),()=>act(u,a,u),a])},onU=(t,v)=>{if(v>0.5)C.push([v,()=>act(u,a,t),a])};
    const vis=foes.filter(f=>!f.totem&&!f.obj&&!hidden(f,u)),pals=mates.filter(m=>m!==u&&!m.obj&&!m.totem),hpOf=m=>m.hp/m.max,by=(p,r,l)=>l.filter(m=>dist(m,p)<=r).length,threat=(m,r)=>vis.filter(f=>dist(f,m)<=(f.mv||3)+reachOf(f)&&(!r||reachOf(f)>=r)).length;
    const brawler=f=>LO.meleeWeapon(f.wpn);let best=null;const place=(v,p,al)=>{if(v>0.5&&(!best||v>best[0]))best=[v,p,al]},done=()=>{if(best){const [v,p,al]=best;C.push([Math.min(24,v),()=>{u.orderFor=al||null;return summon(u,a,p[0],p[1])},a])}};
    const spells=x=>AB[x]&&N.shapes(AB[x])&&!(u.cd[x]>0)&&manaCost(u,x)<=u.mana&&cost(u,x)+A.c<=L&&!blockReason(u,x),reachFoe=x=>{const S=LO.resolve(u,AB[x]);return S.self?near(u,(S.radius||1))>0:vis.some(f=>canHit(u,S,u,f))};
    if(A.place){const ts=()=>LO.rw.tiles(u,A),with1=(o,f)=>{const k=u.orderFor;u.orderFor=o;try{return f()}finally{u.orderFor=k}};
      if(A.place==='plant'){if(N.standing(u))return;const sh=vis.filter(f=>reachOf(f)>=AI.rangedMinRange);if(!sh.length)return;
        for(const p of ts()){const d=N.facing(u,{x:p[0],y:p[1]});let v=0;for(const m of pals)if(N.behind(u,d,m)){const n=sh.filter(f=>dist(f,m)<=(f.mv||3)+reachOf(f)&&(g=>g[0]*d[0]+g[1]*d[1]>0)(N.facing(u,f)));v+=n.reduce((s,f)=>s+outOf(f)*0.35,0)}place(v,p)}}
      else if(A.place==='rites'){const rise=mates.some(m=>(m.ab||[]).some(x=>AB[x]&&AB[x].revive));for(const p of ts()){const c=corpses.find(c=>c.x===p[0]&&c.y===p[1]);place(mates.filter(m=>!m.totem&&!m.obj&&dist(m,c)<=2&&near(m,3)).length*A.ritesShield/lvl*0.6+(rise&&c.until-ROUND()<=1?5:0),p)}}
      else if(A.place==='totem'){const R=CR.totems.radius;for(const t of LO.rw.firsts(u,A)){const val=q=>t.totem==='flame'?by(q,R,vis)*2.2:mates.filter(m=>!m.totem&&!m.obj&&dist(m,q)<=R&&(near(m,4)||m.hp<m.max)).length*1.6,v0=val(t);with1(t,()=>{for(const p of ts()){const q={x:p[0],y:p[1]};place(val(q)-v0-(near(q,1)?1:0),p,t)}})}}
      else if(A.place==='puppet'){for(const w of LO.rw.firsts(u,A))for(const t of P.puppet.marks(u,w)){const d=atkD(w,t);place(Math.min(d,t.hp)/lvl*foc(t)+(d>=t.hp?12:0),[t.x,t.y],w)}}
      else if(A.place==='keg'){if(N.kegOf(u))return;const later=u.ab.concat(u.attackId).some(x=>AB[x]&&AB[x].k==='dmg'&&!AB[x].area&&!(u.cd[x]>0)&&cost(u,x)+A.c<=L);for(const p of ts())place(kegV({x:p[0],y:p[1]})*(later?0.8:0.3),p)}
      else if(A.place==='trade'){const melee=brawler,val=(m,q)=>{const n0=by(m,1,vis),n1=by(q,1,vis);return m.team===u.team?(melee(m)&&hpOf(m)>0.5?(n1-n0)*1.5:(n0-n1)*(hpOf(m)<0.5?4:2)):(by(q,1,pals.filter(melee))-by(m,1,pals.filter(melee)))*(melee(m)?1:2.5)};
        for(const t of LO.rw.firsts(u,A))for(const o of P.trade.others(u,t))place(val(t,o)+val(o,t),[o.x,o.y],t)}
      else if(A.place==='star'){for(const p of ts()){const q={x:p[0],y:p[1]};let v=0;for(const t of P.star.hits(u,A,q)){const d=est(a,t);v+=Math.min(d,t.hp)/lvl*foc(t)+(d>=t.hp?12:0)}if(v>0)place(v-near(q,1)*3-hzRisk(q.x,q.y),p)}}
      else if(A.place==='eye'){const s=storms.find(s=>s.owner===u),w0=by(s,s.radius,vis);for(const p of ts()){const q={x:p[0],y:p[1]},n=by(q,s.radius,vis);place((n-w0)*3+(n?1+0.5*n:0)-(by(q,s.radius,pals)-by(s,s.radius,pals))*3,p)}}
      else if(A.place==='waymark'){const now=near(u,1);if(!now&&!(u.hp<u.max*0.4&&near(u,3)))return;for(const p of ts()){const q={x:p[0],y:p[1]},n=near(q,1),shot=LO.resolve(u,AB[u.attackId]);place((now-n)*3+(u.hp<u.max*0.4?2*(near(u,3)-near(q,3)):0)+Math.min(2,ht(q.x,q.y)-ht(u.x,u.y))+(vis.some(f=>dist(f,q)<=shot.r)?1.5:0)-hzRisk(q.x,q.y),p)}}
      else if(A.place==='reposition'){const cl=q=>Math.min(9,...vis.map(f=>dist(f,q))),val=q=>{const c=cl(q);return c>=1&&c<=3?4-c:0};for(const r of LO.rw.firsts(u,A))with1(r,()=>{const v0=val(r);for(const p of ts())place((val({x:p[0],y:p[1]})-v0)*1.2,p,r)})}
      else if(A.place==='shatterTotem'){for(const p of ts()){const t=totems.find(t=>t.x===p[0]&&t.y===p[1]),h=P.shatterTotem.hits(t).filter(m=>!hidden(m,u)),left=t.turns*0.8;place((t.totem==='ward'?h.filter(m=>threat(m)).length*t.pulse*3/lvl*0.5:t.totem==='flame'?h.reduce((s,f)=>{const d=Math.max(0,LO.elemHit(t.pulse*3,f,'fire'));return s+Math.min(d,f.hp)/lvl*foc(f)+(d>=f.hp?12:0)},0):h.filter(m=>m.manaMax&&m.mana<m.manaMax*0.5).length*2)-left,p)}}
      else if(A.place==='toll'){const h=LO.base(u,A),m=LO.rw.firsts(u,A).sort((a,b)=>hpOf(a)-hpOf(b))[0];if(m)with1(m,()=>{for(const p of ts()){const t=at(p[0],p[1]);if(!t)continue;place((Math.min(h,t.max-t.hp)*0.8+(threat(t)?A.graveShield*0.5:0))/lvl*(1.4-hpOf(t))-3-hpOf(m)*4,p,m)}})}
      else if(A.place==='fate'){const f=P.fate.of(u,A).filter(t=>!(t.st.shared_fate>0)).sort((a,b)=>(hpOf(a)-hpOf(b))||a.x-b.x||a.y-b.y);if(f.length>1){const [a,b]=f;place(5+(pals.length?2:0)+Math.min(3,(near(a,2)+near(b,2))*0.5),[b.x,b.y],a)}}
      else if(A.place==='double'){const [id,S]=P.double.strike(u,A);for(const t of LO.rw.firsts(u,A))with1(t,()=>{const d=est(id,t);for(const p of ts()){const q={x:p[0],y:p[1]};place(4+Math.min(d,t.hp)/lvl*foc(t)+(d>=t.hp?12:0)+near(q,1)*1.5+(1-hpOf(u))*4-hzRisk(q.x,q.y)*0.3,p,t)}})}
      else if(A.place==='hang'){if(E.LO.pv.env.rains().some(r=>r.kind==='arrow'&&r.owner===u))return;for(const p of ts()){const q={x:p[0],y:p[1]};let v=0;for(const f of vis){const d=dist(f,q);if(d>=1&&d<=2&&mates.some(m=>dist(m,q)<dist(m,f)))v+=4/d}place(Math.min(8,v),p)}}
      else if(A.place==='ride'){const now=near(u,1),low=hpOf(u)<0.5;for(const p of ts()){const q={x:p[0],y:p[1]},n=near(q,1);place((now-n)*(low?3:1.2)+(low?0:vis.some(f=>dist(f,q)<=3)&&!vis.some(f=>dist(f,u)<=3)?4:0)+(ht(q.x,q.y)-ht(u.x,u.y))*0.5-hzRisk(q.x,q.y),p)}}
      done();return}
    const spot=(list,val)=>{let b=null;for(const m of list){if(m.obj||m.totem||hidden(m,u)||!inRange(u,A,m.x,m.y))continue;const v=val(m);if(v>1.5&&(!b||v>b[0]))b=[v,m]}if(b)C.push([Math.min(14,b[0]),()=>act(u,a,null,{x:b[1].x,y:b[1].y}),a])};
    if(A.tree){if(E.LO.pv.env.rains().some(r=>r.kind==='tree'&&r.owner===u))return;return spot(alive(),m=>{let v=0;for(const o of alive())if(!o.obj&&!o.totem&&dist(o,m)<=2)v+=(o.team===u.team?0.8:-0.5)*Math.min(A.treeRegen*6,o.max-o.hp+(o.team===u.team&&near(o,3)?A.treeRegen*3:0))/lvl;return v})}
    if(A.nullify)return spot(alive(),m=>{let v=0;for(const o of alive())if(!o.obj&&!o.totem&&dist(o,m)<=1)v+=o.team!==u.team?(spellUser(o)?6:0):spellUser(o)?-4:0;return v});
    if(A.livingWall){if(walls.some(w=>w.live&&w.owner===u))return;let b=null;const soft=pals.filter(m=>threat(m));for(const f of vis){for(const [x,y] of nbrs(f.x,f.y)){if(!inb(x,y)||at(x,y)||!inRange(u,A,x,y))continue;const q={x,y},tl=E.LO.pv.env.tiles(A,u,q).filter(([a1,b1])=>!at(a1,b1)),v=tl.length*0.9+vis.filter(o=>tl.some(([a1,b1])=>dist(o,{x:a1,y:b1})<=3)).length*1.1+(soft.some(m=>dist(m,q)<dist(m,f))?2:0);if(tl.length>1&&(!b||v>b[0]))b=[v,q]}}if(b)C.push([Math.min(9,b[0]),()=>act(u,a,null,b[1]),a]);return}
    if(A.orderAll){const m=mates.filter(m=>!m.totem&&!m.obj&&!m.follows&&dist(m,u)<=A.orderAll);return self(m.some(o=>near(o,5))?m.length*1.7:0)}
    if(A.wayOut)return self(!u.wayOut&&!near(u,1)&&vis.some(f=>{const d=dist(f,u);return d>1&&d<=(u.mv||3)+2})?2.5:0);
    if(A.layHands){for(const t of targets(u,a)){const h=Math.min(u.max*A.layHands,t.max-t.hp);if(hpOf(t)<0.5&&hpOf(u)>0.45&&!PLh(t))onU(t,h/lvl*(1.3-hpOf(t))*0.8-(1-hpOf(u))*5)}return}
    if(A.swapWounds){for(const t of pick(a,targets(u,a))){const s=N.woundShare(u,t,A);onU(t,s<0.08?0:(s*t.max+s*u.max)/lvl*0.7*foc(t))}return}
    if(A.howl){const pt=petOf(u);return self(pt?vis.filter(f=>dist(f,pt)<=A.howl&&!(f.st.fear>0)).length*2.4:0)}
    if(A.severs){const l=LO.linkOf(u);if(!l)return;const p=LO.base(u,A)*(1+A.severs*(u.karma||0));return self(N.severHits(u,l).reduce((s,f)=>{const d=Math.max(0,LO.applyPct(p,LO.mitigationPct(u,f,A)));return s+Math.min(d,f.hp)/lvl*foc(f)+(d>=f.hp?12:0)},0)-2.5)}
    if(A.smoke){let b=null;for(const m of mates){if(m.totem||m.obj||!inRange(u,A,m.x,m.y))continue;const v=mates.filter(o=>!o.obj&&!o.totem&&dist(o,m)<=1&&threat(o,AI.rangedMinRange)).reduce((s,o)=>s+(1.6+(1-hpOf(o))*3)*Math.min(2,threat(o,AI.rangedMinRange)),0)-by(m,1,vis)*2;if(v>2.5&&(!b||v>b[0]))b=[v,m]}
      if(b)C.push([Math.min(12,b[0]),()=>act(u,a,null,{x:b[1].x,y:b[1].y}),a]);return}
    if(A.seed){if(E.LO.pv.env.rains().some(r=>r.kind==='seed'&&r.owner===u))return;const P1=LO.base(u,A);let b=null;for(const m of alive()){if(m.obj||m.totem||hidden(m,u)||!inRange(u,A,m.x,m.y))continue;let v=0;for(const o of alive())if(!o.obj&&!o.totem&&dist(o,m)<=1)v+=o.team===u.team?Math.min(P1,o.max-o.hp+(near(o,3)?P1*0.3:0))/lvl*0.45:hidden(o,u)?0:1.2;if(v>1.5&&(!b||v>b[0]))b=[v,m]}
      if(b)C.push([Math.min(12,b[0]),()=>act(u,a,null,{x:b[1].x,y:b[1].y}),a]);return}
    const fx=A.fx||{},n3=near(u,3);
    if(A.coverShield){for(const t of targets(u,a)){const nt=near(t,1);if(nt&&!(near(u,1)>nt)&&hpOf(t)<0.6&&hpOf(u)>hpOf(t)+0.2&&reachOf(t)>=reachOf(u)-1)onU(t,3+2*nt+A.coverShield/lvl*0.4+(0.6-hpOf(t))*6)}return}
    if(A.scan)return self(foes.filter(f=>f.st.vanish>0&&dist(f,u)<=A.scan).length*5);
    if(fx.vigil){const h=LO.base(u,A)/lvl;for(const t of targets(u,a))if(!(t.st.vigil>0)&&hpOf(t)>1/3&&threat(t))onU(t,Math.min(9,h*0.75*(1.15-hpOf(t))+(hpOf(t)<0.75?1:0)));return}
    if(fx.no_pass){const n=vis.filter(f=>brawler(f)&&dist(f,u)>1&&dist(f,u)<=(f.mv||3)+1).length;return self(n&&pals.some(m=>dist(m,u)<=4)?1.5+1.3*n:0)}
    if(A.steals||A.confess){for(const t of pick(a,targets(u,a))){const k=N.best(t);let v;if(k)v=k==='shield'?t.st.shield/lvl*0.7*(A.steals?1.6:1):(A.steals?6:4.5);else{if(A.steals)continue;const d=Math.max(0,LO.elemHit(A.wound,t,'holy'));v=Math.min(d,t.hp)/lvl*foc(t)+(d>=t.hp?12:0)}onU(t,v)}return}
    if(fx.counter){const n=vis.filter(f=>brawler(f)&&dist(f,u)<=(f.mv||3)+1).length;return self((u.flow||0)>0&&n?1.5+Math.min(u.flow,n)*2.2:0)}
    if(fx.roused)return self(n3&&hpOf(u)>0.45?2+n3*1.3+(pals.some(m=>near(m,2)&&hpOf(m)<hpOf(u))?2:0):0);
    if(fx.not_yet)return self(n3&&hpOf(u)<0.6&&!(u.st.not_yet>0)?9:0);
    if(fx.undying){for(const t of targets(u,a)){const n=threat(t);if(n&&hpOf(t)<0.55&&!(t.st.undying>0))onU(t,3+n*2+(0.55-hpOf(t))*14)}return}
    if(A.playOn)return self(!u.playing&&vis.some(f=>dist(f,u)<=7)?4:0);
    if(fx.dread_chain){for(const t of pick(a,targets(u,a)))if(!(t.st.dread_chain>0)&&!isBlocked(t,'forcedMove'))onU(t,2+(reachOf(t)>=AI.rangedMinRange?3.5:0)+(1-hpOf(t)));return}
    if(fx.soul_claim){if(LO.minionRoom(units,u)<1)return;for(const t of pick(a,targets(u,a)))if(!(t.st.soul_claim>0))onU(t,1.5+(1-hpOf(t))*7);return}
    if(fx.trial){for(const t of targets(u,a))if(!(t.st.trial>0)&&dist(t,u)<=(u.mv||3)+1)onU(t,3+outOf(u)*0.35);return}
    if(fx.blood_price){if(hpOf(u)<0.5)return;for(const t of targets(u,a))if(!(t.st.blood_price>0)&&threat(t)&&hpOf(t)<0.6)onU(t,2.5+threat(t)+(0.6-hpOf(t))*9);return}
    if(fx.poisoned_cup){for(const t of pick(a,targets(u,a)))if(!(t.st.poisoned_cup>0)){const d=Math.max(0,LO.elemHit(A.wound,t,'poison'));onU(t,Math.min(d,t.hp)/lvl*0.65*foc(t))}return}
    if(fx.weak_point){for(const t of pick(a,targets(u,a)))if(!(t.st.weak_point>0))onU(t,1+(t.guard?4:0)+Math.max(0,LO.armorPct(u,t,true))*0.09+Math.min(2,by(t,2,pals)))
      return}
    if(fx.called){if((u.verse||0)>=5)return;for(const t of targets(u,a))if(!(t.st.called>0)&&(t.ab||[]).length>1)onU(t,2.4+(near(t,4)?0.5:0));return}
    if(fx.mantle){const n=vis.filter(f=>brawler(f)&&dist(f,u)<=(f.mv||3)+1).length;return self(n?1+n*A.mantleDot*3/lvl*0.4:0)}
    if(fx.aloft)return self(u.ab.some(x=>AB[x]&&(AB[x].vantage||AB[x].place==='star')&&!(u.cd[x]>0)&&cost(u,x)+A.c<=L&&manaCost(u,x)<=u.mana)&&near(u,4)?4:0);
    if(fx.reap){for(const t of pick(a,targets(u,a)))if(!(t.st.reap>0))onU(t,2+outOf(t)*0.5);return}
    if(A.merges){const pt=petOf(u);return self(pt&&near(u,2)?3+pt.hp/lvl*0.3:0)}
    if(fx.spellbreak){const c=vis.filter(f=>spellUser(f)&&f.mana>=2&&dist(f,u)<=A.r+1).length;return self(c?3+1.5*c:0)}
    if(A.verseWide){const s=u.songs[u.songs.length-1],S=LO.encoreOf(AB[s.a],u),bad=S.k==='dmg'||S.k==='debuff',on=bad?vis:mates.filter(m=>!m.totem&&!m.obj),at=S.self?u:s.t||s,r=S.radius||1;return s.wide?0:self((by(at,r+A.verseWide,on)-by(at,r,on))*(bad?2.2:1.6))}
    if(A.finale)return self(u.songs.reduce((s,x)=>{const S=LO.encoreOf(AB[x.a],u),bad=S.k==='dmg'||S.k==='debuff',n=by(S.self?u:x,S.radius||1,bad?vis:mates.filter(m=>near(m,4)));return s+n*(bad?1.8:1.2)},0))};
  // every action worth taking from where the unit stands now: [value, how(), ability]. The planner (phase 3) also calls it with the unit set on another tile.
  const CLS=typeof GAME_DATA!=='undefined'?GAME_DATA.classes:{};
  const ENTRY={squire:'tank',scout:'ranged',acolyte:'healer',apprentice:'caster'},roleOf=m=>{const id=m.owner?m.job:m.root||m.job,c=CLS[id]||{};return c.role==='entry'?ENTRY[id]||'melee':c.role||'melee'};   // a summon is its own kind (the simulator's root is its caller, for the stats)
  const mc=a=>(typeof manaCost==='function'?manaCost(u,a):0)||0;
  // The side's plan (team_tactics.js): drawn once a battle for each side the AI plays
  if(EF&&!mad&&typeof window!=='undefined'&&window.GAME_TACTICS)PLAN=window.GAME_TACTICS.plan(u,{AB,H,W,ht,dist,mates,foes,reachOf,roleOf,hidden:f=>hidden(f,u),rock:(x,y)=>rockAt(x,y),round:ROUND(),rand:()=>Math.random(),mayWait:E.mayWait!==false,creature:m=>!!(INS&&INS.OF[m.job]&&INS.OF[m.job].kind)});
  // A revive (user, 2026-12-24): the turns the fallen one still has in it, and the health it comes back with; less where foes stand over the body.
  const riseV=(A,c)=>{const w=c.who,n=foes.filter(f=>!hidden(f,u)&&dist(f,c)<=(f.mv||3)+reachOf(f)).length;return(outOf(w)*REFV.turnsLeft*0.5+w.max*(A.revive.hp||0.3)/lvl*0.3)*(w.leader?1.2:1)*(n>=3?0.7:1)*(PLAN?PLAN.heal:1)};
  // The bodies this unit could still call back: it saves the mana for it and walks to where it can.
  const riseA=(u.ab||[]).filter(a=>AB[a]&&AB[a].revive&&!(u.cd[a]>0)),riseCost=riseA.length?Math.min(...riseA.map(mc)):0,fallen=riseA.length&&!u.cast?corpses.filter(c=>c.who&&c.who.team===u.team&&!c.who.owner&&c.who.hp<=0&&c.until-ROUND()>=1):[];
  const riseSoon=fallen.length>0&&u.mana+(u.manaRegen||0)>=riseCost,riseR=riseSoon?Math.max(...riseA.map(a=>LO.resolve(u,AB[a]).r||1)):0;
  const regenM=u.manaRegen||0,riseSave=riseA.length>0&&(fallen.length?fallen.some(c=>u.mana+regenM*(c.until-ROUND())>=riseCost):u.mana>=riseCost&&foes.length>0&&mates.some(m=>m!==u&&!m.owner&&!m.obj&&!m.totem&&m.hp<m.max*0.4));   // a body to call back, or a friend about to fall: keep the mana for it
  const riseTile=(x,y)=>riseSoon?Math.max(...fallen.map(c=>{const d=dist(c,{x,y});return d===0?-6:d<=riseR?6:6-1.5*(d-riseR)}),-6):0;
  // Before the lines are near (no foe in sight within 6 of anyone on this side) a buff that would be gone or do nothing by the time they meet is mana
  // thrown away (2026-12-24): one of 2 turns or fewer, Regen on the unhurt, Clarity on the rested. Shields, runes, enchants, traps and summons are good setup and stay.
  const farOff=EF&&!mad&&foes.length>0&&!foes.some(f=>!hidden(f,u)&&!f.totem&&mates.some(m=>!m.obj&&!m.totem&&dist(f,m)<=6));   // 6: a move and a blow away for most
  const fresh=mates.filter(m=>!m.obj&&!m.totem),turnsOf=v=>Array.isArray(v)?v[0]:v;
  const thrifty=a=>{const A=AB[a];if(!farOff||!A||A.k!=='buff'||A.enchant||!(mc(a)>0))return true;const fx=A.fx||{},ks=Object.keys(fx);if(!ks.length||fx.shield)return true;
    return ks.some(k=>k==='regen'?fresh.some(m=>m.hp<m.max*0.9):k==='clarity'?fresh.some(m=>m.manaMax&&m.mana<m.manaMax*0.8):typeof turnsOf(fx[k])==='number'&&turnsOf(fx[k])>2)};
  let atObj=false;
  // Set-ups (2026-12-26): a metamagic, Quick Cast or an Alchemist's modifier does nothing by itself and ends with the turn. So it is scored together with the
  // skill it serves, from this tile, at the AP of both: [value of the boosted skill, cast the set-up, set-up, kill, AP of both, the skill]. Scored apart, the skill
  // (worth more) went first and the set-up was thrown away.
  const SETUPS=['widen','reach','twin','linger','skyfall','quickcast','mx_strong','mx_wide','mx_fumes'];
  const serves=(k,x)=>{const X=AB[x];if(!X||X.isAttack||SETUPS.some(z=>X.fx&&X.fx[z]))return false;if(k.startsWith('mx_'))return !!X.mix;if(!LO.isSpell(X)||X.k==='self'||X.k==='summon')return false;
    return k==='quickcast'?X.c>=2:X.k!=='dmg'?false:k==='widen'?!!(X.widen||X.widenSplash):k==='twin'?!!X.twin:k==='skyfall'?LO.nw.skies(X):k==='linger'?LO.nw.shapes(X):true};
  const top=C=>C.reduce((b,c)=>c[0]>(b?b[0]:0)?c:b,null);
  const PLAINLY=new Set(['linger','quickcast','mx_fumes']);   // these don't change what the skill scores, so its plain score serves
  const setupPlan=(k,a,A,C,plain)=>{const plainOf=x=>{if(!plain.has(x))plain.set(x,top(build([x])));return plain.get(x)};if(u.st[k]>0||(k==='mx_strong'&&u.st.mx_wide>0)||(k==='mx_wide'&&u.st.mx_strong>0))return;const pay=cost(u,a),had=u.st[k];
    for(const x of LO.rw.expand(u.ab,u)){if(!serves(k,x)||u.cd[x]>0||(AB[x].ct>0&&u.cast)||mc(a)+mc(x)>u.mana||blockReason(u,x))continue;
      let b=null,cx=0;u.st[k]=1;try{cx=cost(u,x);if(pay+cx<=L&&!PLAINLY.has(k))b=top(build([x]))}finally{if(had===undefined)delete u.st[k];else u.st[k]=had}
      if(PLAINLY.has(k)&&pay+cx<=L)b=plainOf(x);
      if(!b)continue;let v=b[0];
      if(k==='linger')v+=1+Math.max(0,...foes.filter(f=>!hidden(f,u)).map(f=>near(f,1)))*(A.lingerPer||0)/lvl*1.1;
      if(k==='mx_fumes')v*=1.12;
      if(k==='quickcast')v+=0.2;else{const b0=plainOf(x);if(v-(b0?b0[0]:0)<1)continue}
      C.push([v,()=>act(u,a,u),a,b[3],pay+cx,x])}};
  // Metamagic already on this unit: what it adds to a spell on these foes (the splash of Widen, Twin's second cast or chains)
  const metaV=(a,A,ts)=>{const wd=u.st.widen>0&&A.widenSplash,tw=u.st.twin>0&&A.twin;if(!(wd||tw)||A.k!=='dmg'||!LO.isSpell(A))return 0;const M=CR.metamagic;let v=0;
    for(const t of ts){if(wd)for(const f of alive()){if(f===t||f.obj||f.totem||dist(f,t)>M.splashRadius||(f.team!==u.team&&hidden(f,u)))continue;const d=est(a,f)*M.splashFraction,w=d/lvl+rider(A,f);v+=f.team===u.team?-AI_OWN*w:w*foc(f)+(d>=f.hp?12:0)}
      if(tw&&A.twin==='repeat'){const d=est(a,t);if(d<t.hp)v+=d*M.twinFraction/lvl*foc(t)+rider(A,t)+(d*(1+M.twinFraction)>=t.hp?12:0);else if(foes.some(f=>f!==t&&!hidden(f,u)&&!f.totem&&canHit(u,A,u,f)))v+=d*M.twinFraction/lvl*0.8}
      if(tw&&A.twin==='chain'){const f=foes.filter(f=>f!==t&&!hidden(f,u)&&!f.totem&&dist(f,t)<=M.chainRange).sort((p,q)=>dist(p,t)-dist(q,t))[0];if(f)v+=est(a,f)*M.chainFraction/lvl*foc(f)}
      if(tw&&A.twin==='pull2')v+=2}
    return v};
  // Judge, then a skill that hits a Judged foe harder (Smite Evil): scored as one action too (2026-12-27). Apart, Judge looked worthless and Smite went first.
  const judgePlan=(a,A,C,plain)=>{const plainOf=x=>{if(!plain.has(x))plain.set(x,top(build([x])));return plain.get(x)},pay=cost(u,a);
    for(const x of u.ab){const X=AB[x];if(x===a||!X||!X.consumeStatus||X.consumeStatus!=='judged'||u.cd[x]>0||(X.ct>0&&u.cast)||mc(a)+mc(x)>u.mana||blockReason(u,x)||pay+cost(u,x)>L)continue;
      for(const t of foes){if(t.obj||t.totem||t.st.judged>0||hidden(t,u)||!canHit(u,A,u,t)||!canHit(u,LO.resolve(u,X),u,t))continue;const d=est(a,t);if(d>=t.hp)continue;
        let b=null;const had=t.st.judged;t.st.judged=1;try{b=top(build([x]))}finally{if(had===undefined)delete t.st.judged;else t.st.judged=had}
        const b0=plainOf(x);if(!b||b[0]-(b0?b0[0]:0)<1)continue;C.push([b[0]+d/lvl*foc(t),()=>act(u,a,t),a,b[3],pay+cost(u,x),x])}}};
  const build=only=>{const C=[],plain=new Map();
  for(const a of only||ok){if(!thrifty(a))continue;const A=LO.resolve(u,AB[a]);
    const su=A.k==='self'&&A.fx&&SETUPS.find(k=>A.fx[k]);if(su){if(!only)setupPlan(su,a,A,C,plain);continue}
    if(!only&&A.k==='dmg'&&((A.fx&&A.fx.judged)||(A.fxUnless&&A.fxUnless.judged)))judgePlan(a,A,C,plain);
    if(A.nw){newPlan(a,A,C);continue}
    if(A.place){const p=placePlan(a,A);if(p)C.push([p[0],p[1],a]);continue}
    if(A.k==='zone'){const p=rainPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.cmd){orderPlan(a,A,C);continue}
    if(A.needsLink){const l=LO.linkOf(u);if(!l||u.st.vessel>0||u.hp<u.max*0.5)continue;const n=near(l,3);if(n&&l.hp<l.max*0.6)C.push([Math.min(20,(1-l.hp/l.max)*14+n*2.5),()=>act(u,a,u),a]);continue}   // Empty Vessel
    if(A.stance){const cur=LO.stanceOf(u);if(u.stanceTurn!==TURN&&A.stance===wantStance()&&cur!==A.stance&&near(u,7))C.push([cur?4:6,()=>{u.stanceTurn=TURN;act(u,a,u)},a]);continue}
    if(A.rune||A.retrace||A.undertow||(A.fx&&A.fx.grounding)){const v=LO.rune.ai(u,A,L);if(v>0)C.push([Math.min(14,v),()=>act(u,a,u),a]);continue} // Rune Guard
    if(A.rageGain){const cap=LO.rageCap(u),n=LO.stacks(u,'rage');if(n<cap&&near(u,3)&&u.hp>u.max*0.3)C.push([3+Math.min(2,cap-n),()=>act(u,a,u),a]);continue}
    if(A.spendVerse&&(u.verse||0)<3)continue; // Crescendo waits for verses
    if(A.order){const pt=petOf(u);if(!pt||pt.hp<=0)continue;const cur=u.order||'hunt',want=u.hp<u.max*0.5&&near(u,2)?'guard':foes.some(f=>f.hp<f.max*0.5)?'flank':'hunt',WR=CR.warder;   // orders (free, one a turn): the act now, and the stance after
      let v=A.order===want&&cur!==want?3:A.order!==want&&cur===want?-2:0;
      if(A.order==='hunt'){const vis=foes.filter(f=>!hidden(f,pt)),t0=u.lastHit&&vis.includes(u.lastHit)?u.lastHit:vis.sort((p,q)=>dist(p,pt)-dist(q,pt))[0];
        if(t0&&dist(t0,pt)-1<=(pt.mv||4)){const d=LO.base(pt,LO.resolve(pt,AB.spirit_bite))*WR.huntBite;v+=Math.min(t0.hp,d)/lvl*foc(t0)+(d>=t0.hp?6:0)}}
      if(A.order==='guard'){const add=Math.max(0,Math.round(pt.max*WR.guardShield)-(pt.st.shield||0));v+=add/lvl*(near(pt,3)||near(u,3)?0.7:0.2)}
      if(A.order==='flank')v+=0.5;
      if(v>0)C.push([v,()=>act(u,a,u),a]);continue}
    if(A.emplace){const shots=u.ab.filter(x=>AB[x]&&AB[x].k==='dmg').map(x=>LO.resolve(u,AB[x])).filter(S=>S.r>2),dug=LO.emplaced(u),from=dug?u:{x:u.x,y:u.y,st:Object.assign({},u.st,{emplaced:1})},on=foes.some(f=>!hidden(f,u)&&shots.some(S=>canHit(u,S,from,f)&&!(S.minR&&dist(u,f)<S.minR)));if(dug?!on:on&&!near(u,1))C.push([6,()=>act(u,a,u),a]);continue}
    if(A.wildfire){const due=LO.thornsNear(wilds,u,A.igniteR,dist);let v=0;for(const f of foes){if(due.some(e=>covers(f,e.x,e.y)))v+=LO.base(u,A)/lvl+4;else if(due.some(e=>dist(e,f)===1))v+=1}if(v>2)C.push([v,()=>act(u,a,u),a]);continue}
    if(A.strangle){const n=LO.stacks(u,'thorns'),fs=LO.strangleFoes(wilds,u,alive());if(n&&fs.length)C.push([fs.reduce((s,f)=>s+Math.min(f.hp,LO.base(u,A)*n)/lvl+(LO.base(u,A)*n>=f.hp?10:0),0),()=>act(u,a,u),a]);continue}
    if(A.k==='terrain'){const p=wildPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.equip){const v=arrowValue(a,A);if(v>0)C.push([v,()=>{u.arrowTurn=TURN;act(u,a,u)},a]);continue}
    if(A.aim){if((u.aim||0)<CR.aim.max&&!near(u,1)){const shot=LO.resolve(u,AB[u.attackId]),on=foes.some(f=>!hidden(f,u)&&canHit(u,shot,u,f)),soon=foes.some(f=>!hidden(f,u)&&dist(f,u)<=shot.r+(u.aim||0)+2);
        // no shot from here and a move still to make: moving loses Aim, so the move comes first (0.4: only if no tile is better); once moved, or while the side waits, Aim is a fine use of what is left
        const step=!on&&!u.hasMovedThisTurn&&L>=moveCost(u)&&!isBlocked(u,'move')&&!(PLAN&&PLAN.waiting),v=on?4+((u.aim||0)===CR.aim.max-1?2:0):soon?(step?0.4:3.5):0;if(v>0)C.push([v,()=>act(u,a,u),a])}continue}
    if(A.markQuarry&&u.quarry&&u.quarry.hp>0&&u.quarry.st.quarry>0)continue; // one Quarry at a time: keep the one in hand
    if(A.shots){const pool=pick(a,targets(u,a));if(pool.length){const rem=new Map(pool.map(t=>[t,t.hp])),list=[];let v=0;
        for(let i=0;i<A.shots;i++){let bt=null,bv=-1;for(const t of pool){const r=rem.get(t);if(r<=0)continue;const d=est(a,t),first=!list.includes(t),w=t.totem&&!LO.nw.fooled(t)?Math.min(d,r)/lvl*0.5+(d>=r?5:0):Math.min(d,r)/lvl+(first?rider(A,t)+(1-t.hp/t.max)*1.5:(A.stagger||0)/7)+(d>=r?12:0);if(w>bv){bv=w;bt=t}}
          if(!bt)break;list.push(bt);rem.set(bt,rem.get(bt)-est(a,bt));v+=bv}
        if(list.length)C.push([v,()=>{u.shotList=list;return act(u,a,list[0])},a])}continue}
    if(A.doctrine){if(A.doctrine===wantDoc&&u.doctrine!==wantDoc)C.push([(u.doctrine?4:9)+mates.length,()=>act(u,a,u),a]);continue}
    if(A.fx&&A.fx.lockdown){if(!(u.st.lockdown>0)&&LO.zoneWeapon(u,true)&&near(u,Math.max(3,u.wpn.r||1)))C.push([5+2*Math.min(3,near(u,Math.max(3,u.wpn.r||1))),()=>act(u,a,u),a]);continue}
    if(A.wall){for(const t of targets(u,a).filter(t=>t.team===u.team)){const g=areaUnits(u,A,{x:t.x,y:t.y});const v=g.reduce((s,m)=>s+ally(A,m),0)+(!walls.some(w=>w.owner===u)&&near(t,3)?6:0);if(v>0)C.push([v,()=>act(u,a,null,{x:t.x,y:t.y}),a])}continue}
    if(A.cart){const c=LO.cartOf(u),mates=alive().filter(m=>m.team===u.team&&m!==u&&!m.obj&&!m.totem);if(c&&mates.some(m=>dist(m,c)<=2))continue; // the Carter: bring the cart where her people are
      let best=null,bv=0;for(const k of summonTiles(u,a)){const [x,y]=k.split(',').map(Number),v=(c?2:5)+mates.filter(m=>dist(m,{x,y})===1).length*2+(foes.some(f=>dist(f,{x,y})<=4)?1:0);if(v>bv){bv=v;best=[x,y]}}
      if(best)C.push([bv,()=>summon(u,a,best[0],best[1]),a]);continue}
    if(A.pickup||A.putdown)continue;
    if(A.revive){for(const c of reviveSpots(u,a)){const w=c.who,v=riseV(A,c);C.push([v,()=>summon(u,a,c.x,c.y),a])}continue}
    if(A.k==='summon'){const pets=units.filter(s=>s.owner===u&&s.hp>0),room=A.minion?LO.minionRoom(units,u)>=A.minion||(A.minion>1&&pets.every(s=>s.minion<2)&&pets.some(s=>s.hp<s.max*0.5)):!pets.length;if(room){const back=A.spot==='back',ts=summonTiles(u,a).map(k=>k.split(',').map(Number)).sort((x,y)=>back?nd(...y)-nd(...x):nd(...x)-nd(...y)),sid=A.summonId||'skeleton',d0=nd(u.x,u.y),sv=sid==='bone_golem'?(d0<=3?26:19):sid==='skeleton_archer'?(d0>6?24:d0>3?22:17):(d0>3&&d0<=6?24:d0<=3?21:20) /* pick the pet that fits: close fight golem, mid skeleton, far archer */*(pets.length?0.8:1);if(ts.length)C.push([sv,()=>summon(u,a,...ts[0]),a])}continue}
    if(A.coat){const v=coatValue(a,A);if(v>0)C.push([v,()=>act(u,a,u),a]);continue}
    if(A.k==='rift'){const p=riftPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.linkAlly){const cur=LO.linkOf(u),now=cur?linkNeed(cur):0;for(const t of targets(u,a)){const v=cur?linkNeed(t)-now-3:linkNeed(t)+3;if(v>1)C.push([Math.min(14,v),()=>act(u,a,t),a])}continue}
    if(A.contract){if(u.contract&&u.contract.hp>0&&u.contract.st.contract>0||amb&&!A.keepsVanish)continue;for(const t of pick(a,targets(u,a)))if(!t.totem&&dist(t,u)<=u.mv+3)C.push([6+(1-t.hp/t.max)*5+(t.max<=u.max*1.2?2:0),()=>act(u,a,t),a]);continue}
    if(A.freeLeap){const shot=u.ab.filter(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>=AI.rangedMinRange).map(x=>LO.resolve(u,AB[x]));
      if(shot.length&&!(u.st.quick>0&&!near(u,1))){const worth=(x,y)=>{let b=0;for(const f of foes)if(!hidden(f,u)&&shot.some(S=>canHit(u,S,{x,y,st:u.st,size:u.size},f)))b=Math.max(b,2+Math.min(3,Math.max(0,ht(x,y)-ht(f.x,f.y)))*2.5);return b-foes.filter(f=>dist(f,{x,y})===1).length*4};
        let best=null,bv=worth(u.x,u.y)+2;for(const k of slipMap(u,a).keys()){const [x,y]=k.split(',').map(Number),v=worth(x,y)-hzRisk(x,y);if(v>bv){bv=v;best=[x,y]}}
        if(best){C.push([Math.min(12,bv),()=>seq(moveTo(u,best[0],best[1],cost(u,a),A.mv,false,A.climbBonus||0,a),()=>noteAbility(u,a)),a])}continue}}
    if(A.k==='rod'||A.k==='storm'){const p=skyPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.k==='totem'){const p=totemPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.hallow){const p=hallowPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
    if(A.recall){for(const t of targets(u,a).filter(t=>t.team===u.team)){const v=recallValue(A,t);if(v>0)C.push([v,()=>act(u,a,t),a])}continue}
    if(A.k==='dmg'||A.k==='debuff'){
      if(groundTargeted(A)){let aims=A.self?[{x:u.x,y:u.y}]:pick(a,foes.filter(f=>!hidden(f,u)||A.revealsHidden)).map(f=>({x:f.x,y:f.y}));
        if(A.riftAim)aims=LO.riftsOf(rifts,u).map(r=>({x:r.x,y:r.y}));
        if(A.corpse)aims=corpseAims(u,A).map(c=>({x:c.x,y:c.y}));
        if(A.well){const seen=new Set(aims.map(p=>p.x+','+p.y));for(const p of aims.slice())for(const [x,y] of nbrs(p.x,p.y))if(inb(x,y)&&!rockAt(x,y)&&!seen.has(x+','+y)){seen.add(x+','+y);aims.push({x,y})}}
        // A cast lands later. Left on a hex, it keeps those who won't act before it lands (or are held) and loses most of the rest; following a foe, it is sure of that one,
        // and of the others only if nobody moves. The better of the two is taken. Empty hexes between foes count too, for a cast left on the ground.
        const late=LO.castAims(A)==='area';
        if(late&&A.area==='splash'){const seen=new Set(aims.map(p=>p.x+','+p.y));for(const p of aims.slice())for(const [x,y] of nbrs(p.x,p.y))if(inb(x,y)&&!rockAt(x,y)&&!seen.has(x+','+y)){seen.add(x+','+y);if(foes.filter(f=>!hidden(f,u)&&dist(f,{x,y})<=(A.radius||1)).length>1)aims.push({x,y})}}
        const plans=[];for(const aim of aims){plans.push([aim,null]);if(late){const c=foes.find(f=>covers(f,aim.x,aim.y));if(c&&!hidden(c,u)&&LO.castFollows(u,A,c)&&mayMove(A,c))plans.push([aim,c])}}
        for(const [aim,led] of plans){const fp=aoeFootprint(u,A,aim);if(!fp.hit.size||fp.blocked||(!A.self&&!inRange(u,aimSpec(A),aim.x,aim.y)))continue;let v=0;
          const sure=f=>!(A.ct>0)||f===led?1:led||mayMove(A,f)?STAY:1;
          for(const f of foes)if(onTiles(f,fp.hit)){const d=A.k==='dmg'?est(a,f)*shareAt(fp,A,f,aim):0;v+=(d/lvl*foc(f)+rider(A,f)+(d>=f.hp?12:0)+bias(A,f))*sure(f)}
          if(LO.friendly(A)){let ko=false;for(const f of standing())if(f.team===u.team&&!f.gate&&fp.hit.has(f.x+','+f.y)){const d=est(a,f)*shareAt(fp,A,f,aim);if(f.totem)v-=Math.min(d,f.hp)/lvl*0.5;else{ko=ko||d>=f.hp;v-=AI_OWN*(d/lvl+rider(A,f))*sure(f)}}if(ko)continue;
            if(led&&reachOf(led)<=1){const m=mates.filter(m=>m!==u&&!fp.hit.has(m.x+','+m.y)&&dist(m,led)<=(led.mv||3)+1).length;if(m)v-=0.35*AI_OWN*Math.max(1,LO.base(u,A)/lvl*0.7)}}   // it would carry the cast in among friends
          if(A.k==='dmg')for(const f of totems)if(f.totem==='keg'){if(f.owner===u&&fp.hit.has(f.x+','+f.y))v+=kegV(f)}else if(f.team!==u.team&&fp.hit.has(f.x+','+f.y)){const d=est(a,f)*shareAt(fp,A,f,aim);v+=LO.nw.fooled(f)?d/lvl+1.5:Math.min(d,f.hp)/lvl*0.5+(d>=f.hp?5:0)}
          if(v>0&&!A.widenSplash)v+=metaV(a,A,foes.filter(f=>onTiles(f,fp.hit)&&!f.totem))*(late?STAY:1);
          if(A.wild&&v>0)v+=foes.filter(f=>onTiles(f,fp.tiles)).length*1.5;
          if(A.well&&v>0){const mine=wells.find(w=>w.owner===u),n=[...fp.hit].length;v+=n*2.5+(n>1?3:0);if(mine&&foes.some(f=>dist(f,mine)<=mine.radius))v*=0.5} // the well lingers and sets up other spells
          if(A.corpse&&v>0&&u.ab.some(x=>AB[x]&&AB[x].corpseRaise)&&LO.minionRoom(units,u)>0&&corpses.length<2)v-=4; // keep the last body for a raise
          if(A.dashLine&&v>0){const c=dashCells(u,A,aim);let end=null;for(const p of c)if(!at(p.x,p.y)&&!noStop(p.x,p.y))end=p;if(!end)v=0;else{const n=near(end,1);if(u.hp<u.max*0.5)v-=n*3}}
          if(v>0)C.push([v,()=>act(u,a,led,aim,late?(led?'follow':'spot'):undefined),a])}}
      else for(const t of pick(a,targets(u,a))){if(LO.nw.rushFails(u,a,t))continue;const d=A.k==='dmg'?est(a,t):0,v=t.totem==='keg'?kegV(t):t.totem&&!LO.nw.fooled(t)?Math.min(d,t.hp)/lvl*0.5+(d>=t.hp?5:0):d/lvl*foc(t)+rider(A,t)+(A.k==='debuff'?1:0)+(d>=t.hp?12:0)+(1-t.hp/t.max)*3+(A.law?LO.lawAI(u,A,t):0)+(A.lien||A.compound?LO.ledgerAI(u,A,t):0)+bias(A,t)+(t.totem?0:metaV(a,A,[t]));if(v>0)C.push([v,()=>act(u,a,t),a,A.k==='dmg'&&d>=t.hp&&!t.totem?t:null])}   // the 4th: a foe it kills
      continue}
    if(A.k==='heal'){if(groundTargeted(A)){for(const t of alive().filter(f=>f.team===u.team&&f.hp<f.max)){const g=areaUnits(u,A,{x:t.x,y:t.y});const v=g.reduce((s,m)=>s+(m.team===u.team?heal(a,m):-(m.hp<m.max?AI_OWN*Math.min(effP(u,A,a),m.max-m.hp)/lvl*(m.hp<m.max*AI.healBelowFraction?1.6:1)+2:0)),0)+echoV(A,t,effP(u,A,a));if(v>0)C.push([v,()=>act(u,a,null,{x:t.x,y:t.y}),a])}}
      else{const paid=A.hpCostPct?u.hp*A.hpCostPct/lvl*(u.hp<u.max*0.5?1.5:1):0;   // a heal bought with the healer's own HP (Blood Offering) has to be worth clearly more than it costs
        for(const t of targets(u,a)){const h0=heal(a,t),v=h0?h0+echoV(A,t,effP(u,A,a))-paid:0;if(v>(paid?3:0))C.push([v,()=>act(u,a,t),a])}}continue}
    if(A.k==='buff'){if(A.swap){const lk=A.linkReach&&LO.linkOf(u);if(lk&&targets(u,a).includes(lk)&&lk.hp<lk.max*0.45&&near(lk,1)>near(u,1)&&u.hp/u.max>lk.hp/lk.max+0.25)C.push([5+2*(near(lk,1)-near(u,1)),()=>act(u,a,lk),a]);continue}const pool=targets(u,a).filter(t=>t.team===u.team);
      if(groundTargeted(A)){for(const t of pool){const v=areaUnits(u,A,{x:t.x,y:t.y}).reduce((s,m)=>s+ally(A,m),0)+(A.selfFx&&A.self?ally({fx:A.selfFx},u):0);if(v>0)C.push([v,()=>act(u,a,t,{x:t.x,y:t.y},'follow'),a])}}   // a cast blessing goes with the friend it is centred on
      else for(const t of pool){const a0=ally(A,t),v=a0+(a0>0?echoV(A,t,(A.fx&&A.fx.shield)||0):0)+(A.triggers&&t!==u?(Object.values(t.cd||{}).filter(n=>n>0).length):0)+(A.loan||A.forgive?LO.ledgerAI(u,A,t):0)+(A.brace&&t===LO.cartOf(u)&&!(t.st.braced>0)&&foes.some(f=>dist(f,t)<=2)?3:0);if(v>0)C.push([v,()=>act(u,a,t),a])}continue}
    if(A.k==='self'){let v=0;const fx=A.fx||{},th=near(u,2);
      if(A.charge)v+=u.charge<CR.charge.max?4:0;
      if(fx.shield)v+=(A.shieldCap?Math.min(fx.shield/lvl,12,Math.max(0,A.shieldCap-(u.st.shield||0))/lvl):Math.max(0,Math.min(fx.shield/lvl,12)-(u.st.shield||0)/lvl*0.6))*(th?0.7:(A.shieldCap&&near(u,5)?0.5:0.15));
      if(fx.vanish&&!amb)v+=near(u,5)?(u.ab.some(x=>AB[x]&&(AB[x].flank||AB[x].bonusIfVanished||AB[x].shadeSpend))?10:4):0;
      if(fx.taunt)v+=alive().some(m=>m.team===u.team&&m!==u&&near(m,2))&&u.hp>u.max*0.5?5:0;
      if(A.law||fx.kings_writ)v+=LO.lawAI(u,A); // Crier
      if(fx.lantern){const c=LO.cartOf(u);v+=c?alive().filter(m=>m.team===u.team&&!m.obj&&m.hp<m.max*0.8&&dist(m,c)<=2).length*2:0} // the Carter
      if(fx.break_word){const c=foes.filter(f=>!hidden(f,u)&&spellUser(f)&&f.mana>=2&&dist(f,u)<=4).length;v+=c?4+c:0} // Witch-hunter
      if(fx.unbent){const c=foes.filter(f=>!hidden(f,u)&&spellUser(f)&&dist(f,u)<=6).length;v+=c?2+c*1.5:0}
      if(fx.running_fire){const seen=foes.filter(f=>!hidden(f,u));if(seen.length&&!seen.some(f=>u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&canHit(u,LO.resolve(u,AB[x]),u,f))))v+=4} // Outrider: nothing to shoot from here
      if(fx.last_rider&&u.longOdds){const n0=LO.longOddsN(u,alive()),k0=u.st.last_rider;u.st.last_rider=1;const n1=LO.longOddsN(u,alive());u.st.last_rider=k0;v+=(n1-n0)*2.5}
      for(const k of ['steeled','thorns','zoc','holdline','unmovable','standfast'])if(fx[k]&&!(u.st[k]>0))v+=th?4:0.5;
      if(fx.parry&&!(u.st.parry>0))v+=near(u,1)?5:near(u,3)?3:0;
      if(fx.siege&&!(u.st.siege>0))v+=u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>2)&&nd(u.x,u.y)<=5?4:0;
      if(fx.farsight&&!(u.st.farsight>0))v+=3;if(fx.haste&&!(u.st.haste>0))v+=4;
      if(fx.reckless&&!(u.st.reckless>0))v+=near(u,3)?6+(u.painPower||0)/lvl:0; // Berserker: take the risk when a fight is close
      if(u.painPower)for(const k of ['exposed','winded','dazed'])if(fx[k]&&!(u.st[k]>0))v+=near(u,3)?2+u.painPower/lvl:0;
      if(fx.evasion&&!(u.st.evasion>0))v+=near(u,2)?4:0;
      if(flowGain(A))v+=3;if(A.shadeGain&&(u.shade||0)<CR.shade.max&&near(u,5))v+=2;
      if(fx.regen&&!(u.st.regen>0))v+=Math.min(fx.regen[0]*fx.regen[1],u.max-u.hp)/lvl*0.5;
      if(A.triggers&&A.triggers.some(g=>g.effects&&g.effects.some(e=>e.type==='armInterrupt')))v+=near(u,2)?6:1;
      if(A.refundAP)v+=u.hp>u.max*0.6&&L<=2?5:0;
      if(A.spendCharge&&A.spendCharge.shieldPer)v+=(u.charge||0)*A.spendCharge.shieldPer/lvl*(th?0.7:0.2);
      if(EF)for(const k in fx)if(!SELF_HAND.has(k))v+=stVal(k,fx[k],u,true)*(near(u,4)?1:0.3);   // any other self status: the effect table (a buff with no fight near is mostly wasted)
      if(A.hpCostPct)v-=EF?u.hp*A.hpCostPct/lvl*(u.hp<u.max*0.5?1.5:1):u.hp<u.max*0.5?6:1;   // HP paid, priced as damage taken (more when low)   // HP paid: worth less while healthy, more when low
      if(fx.deathSave&&!(u.st.deathSave>0))v+=near(u,3)&&u.hp>u.max*0.3?9:0;
      if(A.aiBonus)v+=A.aiBonus;
      for(const g of A.triggers||[])for(const e of g.effects||[]){
        if(e.type==='teleport'&&e.anchor==='nearestEnemy'){const f0=foes.filter(f=>!hidden(f,u)).sort((p,q)=>dist(p,u)-dist(q,u))[0];if(f0&&dist(f0,u)<=1&&u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>2)){const all=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)all.push({x,y});const hx=TR.pickTeleportHex(e.mode,u,f0,e.hexes,{dist,all:()=>all,free:(x,y)=>!rockAt(x,y)&&!at(x,y)&&!noStop(x,y)});if(hx&&dist(hx,f0)>dist(u,f0)+1)v+=6+(u.hp<u.max*0.5?5:0)}}
        if(e.type==='reduceCooldown'&&e.target==='self')v+=Object.values(u.cd).filter(n=>n>0).length*3;
        if(e.type==='heal'&&e.target==='self')v+=Math.min(e.amount,u.max-u.hp)/lvl*0.8;
        if(e.type==='gainMana'&&e.target==='self'&&u.manaMax&&u.mana<u.manaMax*0.6)v+=Math.min(e.amount,u.manaMax-u.mana)*0.6;
        if(e.type==='heal'&&e.target==='pet'){const pt=petOf(u);if(pt)v+=Math.min(e.amount,pt.max-pt.hp)/lvl*0.8}}
      if(v>0)C.push([v,()=>act(u,a,u),a]);continue}
    if(A.cartDrive){let best=null,bv=0;for(const [k,path] of slipMap(u,a)){const v=path.reduce((s,[x,y])=>{const o=at(x,y);return s+(o&&o.team!==u.team&&!o.obj&&!hidden(o,u)?3+Math.min(o.hp,LO.base(u,A))/lvl*0.5:0)},0);if(v>bv){bv=v;best=k.split(',').map(Number)}}
      if(best)C.push([bv,()=>seq(moveTo(u,best[0],best[1],cost(u,a),A.mv,false,0,a),()=>noteAbility(u,a)),a]);continue}
    if(A.k==='move'&&A.beside==='hurt'){if(u.hp<=u.max*0.5)continue; // Ride Back: to a hurt ally with foes on them, to take the blows
      let best=null,bv=0;for(const [k] of slipMap(u,a)){const [x,y]=k.split(',').map(Number);for(const m of alive().filter(m=>m.team===u.team&&m!==u&&m.hp<=m.max/2&&dist(m,{x,y})===1)){const on=foes.filter(f=>dist(f,m)===1&&!hidden(f,u)).length;const v=on?4+on*2+(1-m.hp/m.max)*3:0;if(v>bv){bv=v;best=[x,y]}}}
      if(best)C.push([bv,()=>seq(moveTo(u,best[0],best[1],cost(u,a),A.mv,false,A.climbBonus||0,a),()=>noteAbility(u,a)),a]);continue}
    if(A.keepAim){const now=near(u,1);if(!now)continue; // Relocate: step out of reach and keep the Aim
      let best=null,bv=now;for(const [k] of slipMap(u,a)){const [x,y]=k.split(',').map(Number),n=near({x,y},1)+(hzRisk(x,y)?9:0);if(n<bv){bv=n;best=[x,y]}}
      if(best)C.push([3+2*(now-bv)+(u.aim||0),()=>seq(moveTo(u,best[0],best[1],cost(u,a),A.mv,false,0,a),()=>noteAbility(u,a)),a]);continue}
    if(A.k==='move'){if(atObj&&!flowGain(A))continue;const melee=u.ab.filter(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r<=1&&x!==a);
      if(!melee.length||(foes.some(f=>dist(f,u)===1&&!hidden(f,u))&&!flowGain(A)))continue;
      let best=null,bv=0;for(const [k] of slipMap(u,a)){const [x,y]=k.split(',').map(Number);if(A.climbBonus&&ht(x,y)<=ht(u.x,u.y))continue;const adj=foes.filter(f=>dist(f,{x,y})===1&&!hidden(f,u));
        for(const f of adj){const v=6+Math.max(...melee.map(m=>est(m,f)))/lvl*0.5+(1-f.hp/f.max)*3;if(v>bv){bv=v;best=[x,y]}}}
      if(best){const tb=(A.triggers?3:0)+(flowGain(A)?3:0);C.push([bv+tb,()=>seq(moveTo(u,best[0],best[1],cost(u,a),A.mv,false,A.climbBonus||0,a),()=>noteAbility(u,a)),a])}continue}
    if(A.k==='trap'){if(A.persist&&traps.some(r=>r.owner===u&&r.a===a))continue;const p=trapPlan(a,A);if(p)C.push([p[0],()=>act(u,a,null,p[1]),a]);continue}
  }
  if(ins.kind)for(const c of C)c[0]*=INS.selfMult(ins,u,AB[c[2]],ictx);
  return bluff(C)};
  // Shadow Double: never the same thing every time (user, 2026-12-23). One roll as its turn starts decides whether it cloaks at all and whether it then lies low;
  // the turn it begins unseen, another picks: send the double, strike for real, or stay hidden.
  const ruse=u.ab.includes('shadow_double')?(u.ruse&&u.ruse.turn===TURN?u.ruse:(u.ruse={turn:TURN,came:u.st.vanish>0,cloak:Math.random()<AI.ruse.cloak,low:Math.random()<(u.cd.shadow_double>1?AI.ruse.lowBluff:AI.ruse.low),kind:null})):null;
  const isDbl=a=>AB[a]&&AB[a].place==='double',harms=a=>isDbl(a)||AB[a]&&(AB[a].k==='dmg'||AB[a].k==='debuff');
  function bluff(C){if(!ruse)return C;if(!(u.st.vanish>0))return ruse.came||ruse.cloak?C:C.filter(c=>!(AB[c[2]].fx&&AB[c[2]].fx.vanish));
    if(!ruse.came)return ruse.low?C.filter(c=>!harms(c[2])):C;
    return ruse.kind==='double'?C.filter(c=>isDbl(c[2])):ruse.kind==='real'?C.filter(c=>!isDbl(c[2])):ruse.kind==='hide'?C.filter(c=>!harms(c[2])):C}
  let C=build();
  if(ruse&&ruse.came&&u.st.vanish>0&&!ruse.kind){const can=C.some(c=>isDbl(c[2])),kill=C.some(c=>c[3]&&!isDbl(c[2])),crowd=foes.some(f=>!f.totem&&!hidden(f,u)&&foes.filter(g=>g!==f&&!g.totem&&dist(f,g)<=2).length>1);
    const w=(kill?AI.ruse.kill:u.hp<u.max*0.4?AI.ruse.hurt:crowd?AI.ruse.crowd:AI.ruse.even).slice();if(!can)w[0]=0;
    let r=Math.random()*(w[0]+w[1]+w[2]);ruse.kind=(r-=w[0])<0?'double':(r-=w[1])<0?'real':'hide';C=bluff(C)}
  const fin=C.map(([v,go,a,,both])=>{let s=v/(0.6+0.4*Math.max(1,both||cost(u,a)));if(u.usedAb&&u.usedAb.has(a)&&a!==u.attackId)s*=0.85;if(mc(a)>0&&u.manaMax&&u.mana<u.manaMax*0.25)s*=0.8;return [s,go,a]}).sort((x,y)=>y[0]-x[0]);
  const canMove=L>=moveCost(u)&&!isBlocked(u,'move')&&!(CR.movement.standardMoveOncePerTurn&&u.hasMovedThisTurn);
  const idle=!fin.length||fin[0][0]<3; // nothing worth much from here: close in first, then act
  if(under(u)&&canMove){ // under water it cannot act: make for the shore
    const S=shoreSteps(jumpOf(u)),far=k=>S.has(k)?S.get(k):99;let best=null,bs=far(u.x+','+u.y)*100+nd(u.x,u.y);
    for(const k of reach(u).keys()){const [x,y]=k.split(',').map(Number),s=far(k)*100+nd(x,y);if(s<bs){bs=s;best=[x,y]}}
    if(best){u.aiWhy=whyIdle(fin,true);return seq(moveTo(u,best[0],best[1]),()=>true)}
  }
  // a hit-and-run creature breaks away after striking: a free step, once a turn (a melee one bites all it can first)
  if(ins.hitRun&&u.hitRunTurn!==TURN&&near(u,1)&&!isBlocked(u,'move')&&[...(u.usedAb||[])].some(x=>AB[x]&&AB[x].k==='dmg')
    &&(u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&AB[x].r>=AI.rangedMinRange)||!u.ab.some(x=>AB[x]&&AB[x].k==='dmg'&&cost(u,x)<=L&&!(u.cd[x]>0)))){
    const blows=LO.zoneStrikers(u,{x:u.x,y:u.y},alive(),dist,walls,ROUND()).length*35,safe=(x,y)=>Math.min(9,ndHex(x,y))*2-near({x,y},1)*6-hzRisk(x,y);
    let to=null,bs=safe(u.x,u.y);for(const k of reach(u,INS.step).keys()){const [x,y]=k.split(',').map(Number);if(wet(x,y)===3)continue;const s=safe(x,y)-blows;if(s>bs){bs=s;to=[x,y]}}
    if(to){u.hitRunTurn=TURN;return seq(moveTo(u,to[0],to[1],0,INS.step,false),()=>true)}
  }
  // Phase 3, turn planning (design/ai_tactics.md): the turn is worth the best set of actions its AP can buy, here or after a move.
  // A plan's first action is taken; the next step plans again from where that leaves the unit.
  // Getting out (user, 2026-12-19: a unit that can reliably get out may dive, as a Rogue flanks and picks off the weak): a skill with its own leap or step,
  // or a ready escape (a dash, a blink, Vanish) the AP can still pay for after the hits.
  const builtOut=A=>!!(A.leap||A.shotBlink||A.stepAfter||A.flickerBlink),isEscape=A=>!!A&&(A.k==='move'||(A.fx&&A.fx.vanish)||(A.selfFx&&A.selfFx.vanish)||(A.triggers||[]).some(g=>(g.effects||[]).some(e=>(e.type==='teleport'&&e.target==='self')||(e.type==='applyStatus'&&e.target==='self'&&e.status==='vanish'))));
  const escapes=ok.filter(a=>isEscape(AB[a])),canEscape=escapes.length>0||u.ab.some(a=>AB[a]&&builtOut(AB[a])&&!(u.cd[a]>0));
  const adj=(v,a)=>v*(u.usedAb&&u.usedAb.has(a)&&a!==u.attackId?0.85:1)*(mc(a)>0&&u.manaMax&&u.mana<u.manaMax*0.25?0.8:1)*(riseSave&&mc(a)>0&&!AB[a].revive&&u.mana-mc(a)+regenM<riseCost?0.5:1);
  const bundle=(C0,budget)=>{const by=new Map();for(const [v,go,a,kill,both,x] of C0){const w=adj(v,x||a),k=x?a+'>'+x:a;if(w>0.5&&(!by.has(k)||by.get(k)[0]<w))by.set(k,[w,go,a,kill||null,both,x])}
    const it=[...by.values()].sort((x,y)=>y[0]-x[0]).slice(0,8),c=x=>x[4]||cost(u,x[2]),sp=x=>x[5]||x[2],clash=(p,q)=>p!==q&&(p[5]||q[5])&&(p[2]===q[2]||(sp(p)===sp(q)&&AB[sp(p)].cd>0));let best={v:0,first:null};   // clash: one set-up twice, or a skill with a cooldown both boosted and plain
    const tryS=set=>{const v=set.reduce((s,x)=>s+x[0],0);if(v>best.v){const spent=set.reduce((s,x)=>s+c(x),0);best={v,first:set[0],kills:set.map(x=>x[3]).filter(Boolean),esc:set.some(x=>AB[x[2]]&&builtOut(AB[x[2]]))||escapes.some(a=>!set.some(x=>x[2]===a)&&cost(u,a)<=budget-spent)}}}; // the most valuable action of the set goes first (set-ups first lost: 47%); esc: it can get out after
    for(let i=0;i<it.length;i++){if(c(it[i])>budget)continue;tryS([it[i]]);for(let j=i;j<it.length;j++){const twice=i===j;if((twice&&it[i][2]!==u.attackId)||clash(it[i],it[j]))continue;const c2=c(it[i])+c(it[j]);if(c2>budget)continue;tryS([it[i],it[j]]);
      for(let k=j;k<it.length;k++){if((k===j&&it[k][2]!==u.attackId)||(k===i&&it[k][2]!==u.attackId)||clash(it[i],it[k])||clash(it[j],it[k]))continue;if(c2+c(it[k])<=budget)tryS([it[i],it[j],it[k]])}}}
    return best};
  // Phase 4, position (design/ai_tactics.md): a tile costs the damage the foes could put on the unit there next round (the danger map),
  // shared out among the other targets in their reach. Tanks mind it less, the badly hurt more, and a tile where it could die costs its future turns too.
  // what an HP is worth to this unit, beside its side's: output per HP left. A glass cannon minds danger more, a full tank less, so the blows land where they cost least.
  const frag=m=>outOf(m)/Math.max(1,m.hp/(m.factor||1)),fragAvg=mates.reduce((a,m)=>a+frag(m),0)/Math.max(1,mates.length);
  const LAMBDA=mad?0:0.5*Math.min(3,frag(u)/Math.max(1e-6,fragAvg))*(PLAN?PLAN.nerve:1);   // tai_vs against phase 3: 0.4 to 0.7 best (3v3 about 51%, 5v5 about 54%); 1.2 loses, 3 loses badly
  // Casts in the air (2026-12-22): a hex a harmful cast is set to land on is worth leaving. One that follows this unit can't be dodged, but it can be
  // carried away from friends; one that follows someone else may have moved on by the time it lands.
  const inAir=[];for(const c of alive()){const K=c.cast;if(!K||K.boss||c===u||!K.tile)continue;const A=LO.resolve(c,AB[K.a]);if(A.k!=='dmg'&&A.k!=='debuff')continue;if(c.team===u.team&&!LO.friendly(A)&&A.area)continue;
    const on=A.self?{x:c.x,y:c.y}:K.tile,rel=new Set((A.area?[...aoeFootprint(c,A,on).tiles]:[on.x+','+on.y]));
    inAir.push({mine:K.t===u,area:!!A.area,rad:A.radius||1,rel,v:(A.k==='dmg'?LO.applyPct(LO.base(c,A),LO.mitigationPct(c,u,A))/lvl:3)*(K.t&&K.t!==u?0.6:1)})}
  const castDanger=(x,y)=>{let s=0;for(const c of inAir){if(c.mine){if(c.area)s+=c.v*mates.filter(m=>m!==u&&dist(m,{x,y})<=c.rad).length}else if(c.rel.has(x+','+y))s+=c.v}return s*2}; // twice: it is sure to land, where a foe's own turn is only a threat
  const dangerAt=(x,y,gone)=>{if(!EF)return 0;let s=0;const p={x,y};for(const f of foes){if(f.obj||(gone&&gone.includes(f))||f.hp<=0||hidden(f,u)||f.st.stun>0||f.st.freeze>0)continue;const r=reachOf(f),mv=f.mv||3,d=dist(f,p);if(d>mv+r)continue;
      const others=mates.filter(m=>m!==u&&dist(f,m)<=mv+r).length;s+=outOf(f)*(d<=r?1:0.8)/(1+0.7*others)*(LO.fears(f,u)?0.2:1)}
    s+=castDanger(x,y);
    return s+(s*lvl>=u.hp?outOf(u)*REFV.turnsLeft*0.5:0)};
  // a foe the plan kills threatens nothing (user, 2026-12-19: a unit may dive if it kills what threatens it)
  const dCache=new Map(),D=(x,y,gone)=>{if(gone&&gone.length)return dangerAt(x,y,gone);const k=x+','+y;if(!dCache.has(k))dCache.set(k,dangerAt(x,y));return dCache.get(k)};
  // Phase 5, roles and the group (design/ai_tactics.md). A tile's place in the side's shape, in HP: the role comes from the class's role tag.
  const myRole=roleOf(u),others=mates.filter(m=>m!==u&&!m.obj&&!m.totem&&!m.owner);
  const fragM=m=>outOf(m)/Math.max(1,m.hp/(m.factor||1)),fragAll=others.concat([u]).reduce((a,m)=>a+fragM(m),0)/Math.max(1,others.length+1);
  const inReachOf=(p,f)=>dist(f,p)<=(f.mv||3)+reachOf(f);
  const inFight=foes.some(f=>!hidden(f,u)&&(inReachOf(u,f)||others.some(m=>inReachOf(m,f))));   // the fight has begun for this side
  const planV=(x,y)=>(PLAN?PLAN.tile(x,y):0)+riseTile(x,y);
  const cx=others.length?others.reduce((a,m)=>a+m.x,0)/others.length:u.x,cy=others.length?others.reduce((a,m)=>a+m.y,0)/others.length:u.y;
  const posV=(x,y,gone)=>(ins.kind?INS.planBias(ins,u,{x,y},ictx):0)+LO.pv.aiTile(u,x,y)+(mad?0:shapeV(x,y,gone)+planV(x,y));   // a mindless creature keeps no shape
  const shapeV=(x,y,gone)=>{if(!EF||!others.length)return 0;const p={x,y};let v=0;
    if(!inFight)v-=0.5*Math.max(0,Math.hypot(x-cx,(y-cy)*0.87)-2);   // still closing: keep with the side, don't race ahead
    {
      if(myRole==='tank'){const nf=q=>Math.min(99,...foes.filter(f=>!hidden(f,u)).map(f=>dist(f,q)));for(const m of others)if(fragM(m)>fragAll&&dist(m,p)<=2&&nf(p)<nf(m))v+=1.5}   // a tank stands between the foes and the soft or hurt
      if(myRole==='melee'&&!canEscape&&foes.filter(f=>dist(f,p)<=1&&!(gone&&gone.includes(f))).length>=2&&!others.some(m=>dist(m,p)<=2))v-=3;   // no diving alone into two or more, unless it can get out
      if(myRole==='healer'||myRole==='support')v+=2*others.filter(m=>dist(m,p)<=3).length/others.length;   // near the ones it must reach
      if(myRole==='ranged'||myRole==='caster'){const nf=Math.min(99,...foes.map(f=>dist(f,p)));if(others.some(m=>dist(m,p)<=2&&Math.min(99,...foes.map(f=>dist(f,m)))<nf))v+=1}}   // a friend between it and the foes
    return v};
  {const gratis=a=>AB[a]&&(AB[a].free||LO.stanceFree(u,AB[a])),FREE=C.filter(c=>gratis(c[2])&&c[0]>0).sort((p,q)=>q[0]-p[0]);   // free actions (Beastlord orders): not part of the AP plan; a Hunt waits for the last blow, the others go at once
    if(FREE.length){for(let i=C.length-1;i>=0;i--)if(gratis(C[i][2]))C.splice(i,1);
      const f0=FREE[0],paid=C.some(c=>c[0]>=3);if(AB[f0[2]].order!=='hunt'||!paid){if(E.trace)E.trace(u,ok,FREE,{first:f0});return seq(f0[1](),()=>true)}}}
  const shotOn=()=>{const S=LO.resolve(u,AB[u.attackId]);return foes.some(f=>!hidden(f,u)&&canHit(u,S,u,f))};   // Aim holds a Marksman still only while he has a shot
  const here=bundle(C,L);let there=null,back=null,hereR=null;
  if(E.trace)E.trace(u,ok,C,here,a=>cost(u,a)>L?'ap':AB[a].ct>0&&u.cast?'casting':blockReason(u,a)||'other');   // the skill diagnostic (tools/ai_skill_trace.js): what was usable, what got a value, what was taken
  if(canMove&&!u.hasMovedThisTurn&&L-moveCost(u)>=0&&EF){const left=L-moveCost(u),x0=u.x,y0=u.y,keep=[u.movedAny,u.hasMovedThisTurn,u.aim];   // left 0: a move alone, to a safer tile
    const tiles=[];for(const [k,path] of mad?reach(u):reachSafe(u)){const [x,y]=k.split(',').map(Number);if(wet(x,y)===3||(x===x0&&y===y0))continue;tiles.push({x,y,d:nd(x,y)})}
    tiles.sort((p,q)=>p.d-q.d);   // the nearest to the foes, then the safest
    const pickT=tiles.slice(0,6).concat(tiles.slice(6).sort((p,q)=>D(p.x,p.y)-D(q.x,q.y)).slice(0,4));
    atObj=foes.some(f=>f.obj&&dist(f,u)===1)&&!foes.some(f=>!f.obj&&!hidden(f,u)&&dist(f,u)===1);   // already at a gate (user, 2026-12-25): no stepping back only to dash in again
    try{for(const t of pickT){u.x=t.x;u.y=t.y;u.movedAny=true;u.hasMovedThisTurn=true;u.aim=0;const b=left>0?bundle(build(),left):{v:0},s=b.v-LAMBDA*D(t.x,t.y,b.kills)*(b.esc?0.3:1)+posV(t.x,t.y,b.kills);if(!there||s>there.s)there={v:b.v,s,x:t.x,y:t.y}}}
    finally{atObj=false;u.x=x0;u.y=y0;[u.movedAny,u.hasMovedThisTurn,u.aim]=keep}
    for(const t of tiles){const s=-LAMBDA*D(t.x,t.y)+posV(t.x,t.y);if(!back||s>back.s)back={s,x:t.x,y:t.y}}   // the safest tile in reach: where to step back to after acting
    hereR=left>0?bundle(C,left):null}
  const sH=here.v-LAMBDA*D(u.x,u.y,here.kills)*(here.esc?0.3:1)+posV(u.x,u.y,here.kills),sR=hereR&&back?hereR.v+back.s:-1e9;
  if(there&&there.s>Math.max(sH,sR)+1&&!(u.aim>0&&here.v>0.5&&shotOn())){u.aiWhy='closing in';return seq(moveTo(u,there.x,there.y),()=>true)}   // a better turn after a move, or a safer tile (Aim is lost by moving)
  if(hereR&&sR>sH&&hereR.first&&hereR.v>=1){return seq(hereR.first[1](),()=>true)}   // strike, then step back with the AP kept for it (the next step plans the move)
  if(here.first&&here.v>=3){return seq(here.first[1](),()=>true)}
  if(fin.length&&fin[0][0]>0.5&&!(idle&&canMove&&nd(u.x,u.y)>2)){return seq(fin[0][1](),()=>true)}
  if(L>=moveCost(u)&&!isBlocked(u,'move')&&!(CR.movement.standardMoveOncePerTurn&&u.hasMovedThisTurn)){
    const effs=u.ab.filter(a=>AB[a].k==='dmg'&&!AB[a].corpse).map(a=>[a,effP(u,AB[a],a)]),topP=Math.max(0,...effs.map(e=>e[1])),dmgA=effs.filter(e=>e[1]>0&&e[1]>=topP*0.5).map(e=>LO.resolve(u,AB[e[0]])); // positioning counts only skills at least half as strong as the best one: a weak ranged poke must not pin a melee unit at range 3
    // ranged units (best damage skill reaches rangedMinRange or more) seek high ground (map pass 3, AI pass): a tile they can shoot from scores extra for each level
    // it stands above the foe it can hit from highest up (capped), so archers and casters climb to perches, towers and cliff tops that give them reach and keep melee off
    const topE=effs.find(e=>e[1]===topP),ranged=!!topE&&LO.resolve(u,AB[topE[0]]).r>=AI.rangedMinRange;
    const upOver=(x,y)=>{if(!ranged)return 0;let b=0;for(const f of bold)if(dmgA.some(A=>canHit(u,A,{x,y,st:u.st,size:u.size},f)))b=Math.max(b,ht(x,y)-ht(f.x,f.y));return Math.min(AI.rangedHeightCap,Math.max(0,b))*AI.rangedHeightPerLevel};
    const score0=(x,y)=>{const hit=bold.some(f=>dmgA.some(A=>canHit(u,A,{x,y,st:u.st,size:u.size},f)));return(hit?AI.canHitScoreBonus+nd(x,y)+upOver(x,y):-nd(x,y))+(ins.kind||ins.hitRun?INS.tileBias(ins,u,{x,y},hit,ictx):0)+ht(x,y)*AI.heightScorePerLevel-(mad?0:hzRisk(x,y))-(holyGround.length&&holyGround.some(g=>g.x===x&&g.y===y&&g.team!==u.team)?8:0)-(wilds.length&&wilds.some(g=>g.x===x&&g.y===y&&(g.team!==u.baseTeam||g.kind==='thorn'||g.kind==='burn'))?8:0)};
    const score=(x,y)=>PLAN&&PLAN.waiting?planV(x,y)-LAMBDA*D(x,y)+ht(x,y)*AI.heightScorePerLevel-hzRisk(x,y):score0(x,y)+(mad?0:planV(x,y))-(EF&&!mad&&!inFight&&others.length?Math.max(0,Math.hypot(x-cx,(y-cy)*0.87)-2):0);   // closing in: keep with the side (phase 5)
    const zRisk=path=>{if(LO.pv.warps(u))return 0;let at0={x:u.x,y:u.y},n=0;for(const [px,py] of path){n+=LO.zoneStrikers(u,at0,alive(),dist,walls,ROUND()).length;at0={x:px,y:py}}return mad?0:n*35}; // walking out of a zone costs a blow
    if(u.aim>0&&bold.some(f=>!hidden(f,u)&&dmgA.some(A=>canHit(u,A,u,f)))){if(fin.length&&fin[0][0]>0.5){return seq(fin[0][1](),()=>true)}return false} // Aim is worth more than a better tile while a shot is on
    let best=null,bs=score(u.x,u.y);
    for(const [k,path] of mad?reach(u):reachSafe(u)){const [x,y]=k.split(',').map(Number);if(wet(x,y)===3)continue;const s=score(x,y)-zRisk(path);if(s>bs){bs=s;best=[x,y]}}
    if(!best&&HZ)for(const k of reach(u).keys()){const [x,y]=k.split(',').map(Number),s=score(x,y);if(s>bs){bs=s;best=[x,y]}} // every safe way is blocked: take one hit crossing a hazard rather than stand off forever
    if(best){u.aiWhy=whyIdle(fin,true);return seq(moveTo(u,best[0],best[1]),()=>true)}
  }
  if(fin.length&&(fin[0][0]>0.5||AB[fin[0][2]].aim)){return seq(fin[0][1](),()=>true)} // no better tile: use the best skill rather than standing idle
  u.aiWhy=whyIdle(fin);return false;
}
const api={ step };
if(typeof window!=='undefined')window.GAME_AI=api;else if(typeof self!=='undefined')self.GAME_AI=api;
if(typeof module!=='undefined')module.exports=api;
})();
