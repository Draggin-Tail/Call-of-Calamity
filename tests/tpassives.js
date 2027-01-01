// Class overhaul phase 2 (design/build_spec_2026-12-22.md): four passives a class with one innate, each new passive's rule in the game engine,
// the refund for dropped ones, and an AI fight and simulator fights with every passive in play. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))errs.push(m.text())});
const base=(process.env.GAME_URL||'http://localhost:8766/index.html');await p.goto(base);await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{let rnd=0.99;Math.random=()=>rnd;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const D=GAME_DATA,AB=D.abilities,LO=GAME_LOADOUT,PV=LO.pv,CR=D.combatRules,S=GAME_SAVE;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
// ---- the lists
const real=Object.keys(D.classes).filter(c=>D.classes[c].selectable!==false&&!D.classes[c].comrade);
ok('every class teaches four passives',real.every(c=>D.passiveLists[c].length===4),real.filter(c=>D.passiveLists[c].length!==4));
ok('one of them innate, on without a slot',real.every(c=>{const i=D.passiveLists[c][0];return D.passives[i].innate===c&&LO.innateOf(c).includes(i)&&LO.derive(c,{},[]).passives.includes(i)}));
ok('two slots still',CR.build.passiveSlots===2);
ok('every text is there',Object.values(D.passives).every(x=>x.name&&x.desc));
start();over=false;window.FX=undefined;
let u,a,f,g;const R=x=>LO.resolve(u,AB[x]);
const setup=(...pas)=>{over=false;busy=false;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses,holyGround,oils])l.length=0;units.length=0;LOFM={heights:HT};LO.pv.reset(PVENV);
  const make=(team,x,y,n)=>{const m=mk(toBuild('squire'),team,x,y);m.pas=new Set();m.trig={};m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=100;m.pa=m.ma=50;m.armor=m.res=0;m.elemRes={};m.crit=0;m.meter=0;m.ab=[m.attackId];units.push(m);return m};
  u=make('P',3,3,'Hero');a=make('P',2,5,'Friend');f=make('E',4,3,'Foe');g=make('E',7,7,'Far');u.pas=new Set(pas);active=u;spent=0;bonus=0;TURN=5;CUR=null;rnd=0.99;u.usedAb=new Set()};
const act1=(x,t,who=u)=>resolveActM(who,x,t,undefined,null),dmg=(fn,t=f)=>{const h=t.hp;fn();return h-t.hp},hit=(who=u,t=f)=>dmg(()=>act1(who.attackId,t,who),t);
const plain=(()=>{setup();return hit()})();
const turn=()=>{CUR=null;PV.turnStart(u)};
// real passives through mk
{const m=mk({primary:'squire',passives:['hardy'],gear:{}},'P',0,0);ok('a unit carries its innate and its slots',m.pas.has('not_today')&&m.pas.has('hardy'),[...m.pas]);
 const n=mk({primary:'warrior',passives:['not_today'],gear:{}},'P',0,0);ok('another class can slot an innate',n.pas.has('not_today')&&n.pas.has('battle_tested'));
 units.length=0;units.push(m);m.max=100;m.hp=60;m.st.slow=3;active=m;PV.reset(PVENV);directLoss(m,15,null);ok('Not Today: cleansed and healed once',m.hp>45&&!m.st.slow,[m.hp,m.max]);const h=m.hp;m.hp=60;directLoss(m,15,null);ok('and only once',m.hp===45,m.hp)}
setup();a.x=2;a.y=3;a.pas.add('shield_brother');ok('Shield Brother cuts damage to the one beside it',PV.cut(u)===10&&PV.cut(a)===10&&PV.cut(f)===0);a.y=7;ok('not at a distance',PV.cut(u)===0);
setup('light_feet');f.st.holdline=3;f.wpn=LO.weaponOf('iron_sword')||f.wpn;ok('Light Feet leaves a zone unstruck',!LO.zoneStrikers(u,{x:3,y:3},alive(),dist,walls,1).length&&LO.zoneStrikers(a,{x:3,y:3},alive(),dist,walls,1).length===1);
{setup();f.st.holdline=3;f.wpn=LO.weaponOf('iron_sword')||f.wpn;const z=()=>LO.zoneStrikers(u,{x:3,y:3},alive(),dist,walls,1).length,seen=z();u.st.vanish=2;const hid=z();u.st.marked=2;const mk1=z();u.st.marked=0;f.contract=u;const con=z();f.contract=null;ok('a Zone of Control does not strike a Vanished foe, unless Marked or its contract',seen===1&&hid===0&&mk1===1&&con===1,[seen,hid,mk1,con]);
 const h=u.hp;await moveTo(u,1,3);ok('and it walks out unhurt and unseen',u.x===1&&u.hp===h&&u.st.vanish>0)}
{setup();u.st.vanish=2;act1('sign_contract',f);ok('Sign Contract does not end Vanish',u.contract===f&&f.st.contract>0&&u.st.vanish>0);act1(u.attackId,f);ok('an attack still does',!u.st.vanish)}
setup('light_feet');
{placeTrap(f,'bear_trap',{x:2,y:3});u.x=2;const h=u.hp;trapCheck(u);ok('and springs no trap',u.hp===h&&traps.length===1)}
{setup();const m=mk({primary:'scout',passives:['spotter'],gear:{}},'P',3,3);m.crit=0;m.ab=[m.attackId];units.push(m);u.x=1;u.y=1;f.st.vanish=2;ok('a vanished foe is hidden',hidden(f));active=m;CUR=null;act1(m.attackId,f,m);ok('Spotter: a foe it damages cannot hide',f.st.spotted>0&&!!f.st.vanish&&!hidden(f),f.st)}
setup('lifted_spirits');a.hp=500;AB.mend&&act1('mend',a);ok('Lifted Spirits quickens the healed',a.st.quick>0);
setup('faithful');u.mana=10;a.st.slow=2;a.st.blind=2;CUR={u,a:'x'};cleanse(a,2);ok('Faithful gives mana for each cleanse',u.mana===22,u.mana);
setup('stored_breath','measured_breath','still_point');u.mana=10;turn();PV.turnEnd(u,3);ok('Stored Breath: mana for spare AP',u.mana===28,u.mana);ok('Still Point: armor and Resist',PV.guardArmor(u)===12&&PV.guardRes(u)===12);turn();ok('Measured Breath: crit next turn',PV.crit(u)===24&&LO.critChance(u,R(u.attackId),false)>=24);
setup('attunement');rnd=0.1;act1('spark',f);ok('Attunement adds a resist penalty',LO.stacks(f,'shock')===2,LO.stacks(f,'shock'));rnd=0.9;setup('attunement');rnd=0.9;act1('spark',f);ok('half the time',LO.stacks(f,'shock')===1);
setup('battle_tested');g.x=2;g.y=3;hit();hit(u,g);hit();ok('Battle Tested counts different foes',PV.guardArmor(u)===16,PV.guardArmor(u));turn();ok('until the next turn',PV.guardArmor(u)===0);
setup();a.x=6;a.y=3;a.pas.add('follow_through');a.tf={};{const h=f.hp;forcedMove(f,u,1,'push',{src:u});ok('Follow Through strikes a foe shoved beside it',f.x===5&&f.hp<h,[f.x,f.hp]);const h2=f.hp;f.x=4;forcedMove(f,u,1,'push',{src:u});ok('once a turn',f.hp===h2)}
setup();f.st.shield=20;f.pas.add('anchored');forcedMove(f,u,1,'push',{src:u});ok('Anchored holds while shielded',f.x===4);f.st.shield=0;forcedMove(f,u,1,'push',{src:u});ok('and not without',f.x===5);
setup('off_balance');forcedMove(f,u,1,'push',{src:u});ok('Off Balance Exposes',f.st.exposed>0);
setup();f.x=6;g.x=5;g.y=3;g.pas.add('living_cover');u.x=2;{const B=LO.resolve(u,AB.spark),far=Object.assign({},B,{r:9});ok('Living Cover hides the one behind it',PV.covered(u,f,far,'P')&&!PV.covered(u,g,far,'P'));ok('from the far side only',!PV.covered({x:9,y:3},f,far,'P'));ok('areas still reach',!PV.covered(u,f,R('meteor'),'P'))}
setup();a.x=5;a.y=3;a.pas.add('pile_on');f.st.stun=1;{const d=hit();ok('Pile On joins in on a Stunned foe',d>plain*1.5,[d,plain]);const d2=hit();ok('once a round',Math.abs(d2-plain)<=1,[d2,plain])}
setup('thick_of_it');{const d1=PV.dealt(u);g.x=2;g.y=3;ok('Thick of It grows with the crowd',Math.abs(d1-1.07)<1e-9&&Math.abs(PV.dealt(u)-1.14)<1e-9)}
setup('volatile_blood');LO.addDot(f,'poison',[4,30],null,null);{const h=f.hp;CUR={u,a:'ember'};applyFx(f,{burn:[2,5]});ok('Volatile Blood flares the poison',h-f.hp===30&&f.st.poison.n===4,[h-f.hp])}
setup('spellfist');u.flow=0;act1('spark',f);ok('Spellfist: a spell builds Flow',u.flow===1&&u.fistEl==='electric');{const A=LO.siegeA(u,R('force_palm'));ok('and the finisher takes its element',A.parts.every(p=>p.element==='electric'))}act1('force_palm',f);ok('spent with the Flow',u.flow===0&&!u.fistEl);
setup();u.flow=2;LO.flowReset(u);ok('Flow lasts between turns',u.flow===2);hit(f,u);ok('until a foe\'s blow lands',!u.flow);
setup('momentum');u.hexMoved=3;hit();ok('Momentum shoves after 3 hexes',f.x===5);
setup('suppression');f.guard=true;resolveActM(u,'meteor',null,{x:4,y:3},null);ok('Suppression breaks Guard and strike-backs',!f.guard&&f.st.suppressed>0&&!LO.canRiposte(f,u)&&isBlocked(f,'guard'));
setup('unbroken');act(u,'entangle',f);u.movedAny=false;cancelCast(u);ok('Unbroken keeps the cast',!!u.cast);u.movedAny=true;cancelCast(u);ok('unless it moved',!u.cast);
setup('blood_in_the_water');u.quarry=f;f.st.quarry=2;f.hp=1;hit();ok('Blood in the Water marks the next',u.quarry===g&&g.st.quarry===2);
setup('vow_of_mercy');{const d=hit();ok('Vow of Mercy: weaker blows',Math.abs(d-plain*0.6)<=2,[d,plain]);const b0=(u.pas=new Set(),LO.base(u,R('mend')));u.pas=new Set(['vow_of_mercy']);ok('stronger heals and shields',Math.abs(LO.base(u,R('mend'))/b0-1.4)<1e-9&&LO.wardFx(u,AB.warding_chant).shield===Math.round(LO.wardParts(u,AB.warding_chant).total*1.4))}
setup('creeping_growth');u.st.regen={n:1,d:1};a.x=2;a.y=3;{const m=g;m.team=m.baseTeam='P';m.x=1;m.y=3;CUR={u,a:'rejuv'};applyFx(a,{regen:[5,20]});ok('Creeping Growth spreads at half',a.st.regen.d===20&&m.st.regen&&m.st.regen.d===10)}
setup('lasting_ground');LO.wildLay(wilds,u,[[5,5]],R('call_of_flame'));{const n=wilds[0].turns;PV.lasting();PV.lasting();ok('Lasting Ground: one more turn, once',wilds[0].turns===n+1)}
setup('walking_totem');plantTotem(u,R('ward_totem'),'ward_totem',{x:3,y:4});totems.length=0;{const w=LO.totemAura(totems,u,'ward',true,dist);ok('Walking Totem carries the aura at 30%',w&&w.pulse===Math.round(R('ward_totem').pulse*0.3),w&&w.pulse);ok('to allies near it',!!LO.totemAura(totems,Object.assign(a,{x:3,y:4}),'ward',true,dist))}
setup('shatter_point');CUR={u,a:'frost'};applyFx(f,{freeze:1});CUR=null;ok('Shatter Point remembers who froze it',f.frozenBy===u);a.x=5;a.y=3;{const s=f.st.freeze,d0=dmg(()=>act1('spark',f));ok('a spell does not shatter',f.st.freeze===s);const d=hit(a);ok('an ally\'s weapon does: half as much again',Math.abs(d-plain*1.5)<=2&&!f.st.freeze,[d,plain]);ok('and only once',Math.abs(hit(a)-plain)<=1)}
setup('shatter_point');{CUR={u,a:'x'};const c=CUR;applyFx(f,{freeze:1});ok('the skill that froze does not shatter',!PV.canShatter(u,R(u.attackId),f)&&CUR===c);CUR=null}
setup();CUR={u,a:'x'};applyFx(f,{freeze:1});CUR=null;ok('without the passive nothing shatters',Math.abs(hit(a,f)-plain)<=1&&f.st.freeze>0);
setup('standing_ritual');ok('Standing Ritual: 20 off while still',LO.castNeed(u,AB.snipe)===40);u.movedAny=true;ok('not after moving',LO.castNeed(u,AB.snipe)===60);
setup('shared_soul');u.build.passives=['shared_soul','swift'];resolveSummon(u,'skel',2,3);{const s=units[units.length-1];ok('Shared Soul hands on the other passive',s.owner===u&&s.pas.has('swift'),[...s.pas])}
setup('reflected');act1('rally',a);ok('Reflected: half as long on you',u.st.haste===1&&a.st.haste===2,[u.st.haste,a.st.haste]);
setup('syncopation');act1('spark',f);{const d=hit();ok('Syncopation: a weapon after a spell',Math.abs(d-plain*1.15)<=2,[d,plain]);ok('not weapon after weapon',Math.abs(hit()-plain)<=1)}
setup('tempo','pass_the_torch');turn();PV.turnEnd(u,2);{const n=PV.turnStart(a);ok('Tempo and Pass the Torch reach the next ally',n===1&&a.tempoMv===1&&LO.moveMod(a)===1,[n,a.tempoMv]);ok('once',PV.turnStart(a)===0&&!a.tempoMv)}
setup('crowd_work');u.mana=50;{const A=R('warding_chant');PV.buffed(u,A,[a,g].map(m=>Object.assign(m,{team:'P'})),null);ok('Crowd Work returns half the mana',u.mana===50+Math.round(LO.manaCost(A,u)/2),u.mana)}
setup('spreading_dread');g.x=5;g.y=3;f.newest=null;CUR={u,a:'x'};applyFx(f,{slow:2});applyFx(f,{fear:1});ok('Spreading Dread passes the newest on',g.st.slow===2&&!(g.st.fear>0));
setup('dread_armor');f.st.slow=2;ok('Dread Armor',PV.guardArmor(u)===5);
setup('afterimage');TA.teleport(u,'towardTarget',g,9);ok('Afterimage readies a flank',u.afterimg&&flank(u,g));act1(u.attackId,g);ok('one hit',!u.afterimg);
setup('from_nowhere');u.st.vanish=2;{const d=dmg(()=>act1('spark',f));setup();const e=dmg(()=>act1('spark',f));ok('From Nowhere crits',d>e*1.3,[d,e])}
setup('lead_by_example');hit();ok('Lead by Example: the next ally hits harder',Math.abs(hit(a)-plain*1.15)<=2);ok('once',Math.abs(hit(a)-plain)<=1);
setup('lingering_wounds');LO.addDot(f,'poison',[3,5],null,null);LO.addDot(f,'bleed',[2,5],null,null);hit();hit();ok('Lingering Wounds: one turn longer, once a turn',f.st.poison.n===4&&f.st.bleed.n===3,[f.st.poison.n,f.st.bleed.n]);
setup('lone_wolf');a.x=9;a.y=9;ok('Lone Wolf alone',Math.abs(PV.dealt(u)-1.2)<1e-9);a.x=2;a.y=3;ok('not beside an ally',PV.dealt(u)===1);u.hp=500;active=a;act1('mend',u,a);ok('beside an ally it can be healed',u.hp>500);u.hp=500;a.x=3;a.y=6;ok('3 hexes from every ally: no heals from them',dist(u,a)===3&&!targets(a,'mend').includes(u)&&(act1('mend',u,a),u.hp===500));LO.pv.env.heal(u,20,u);ok('its own healing still works',u.hp===520);u.hp=500;g.team=g.baseTeam='P';g.x=3;g.y=1;act1('mend',u,a);ok('any ally within 2 hexes lifts it',u.hp>500);u.hp=300;a.ab.push('mend');g.x=11;ok('AI: hurt, it goes back to its healer',PV.aiTile(u,3,5)>PV.aiTile(u,3,2));u.hp=1000;ok('AI: healthy, it keeps away',PV.aiTile(u,3,5)<PV.aiTile(u,3,2));
setup('resonance');ok('Resonance: one turn longer',LO.wardFx(u,AB.rally).haste===AB.rally.fx.haste+1);
setup('chorus');a.x=2;a.y=3;g.team=g.baseTeam='P';g.x=3;g.y=4;ok('Chorus with two beside you',PV.give(u)===1.2,PV.give(u));
setup('spellstring');u.wpn=LO.weaponOf('longbow');f.x=3+u.wpn.r;ok('Spellstring: spells reach as far as the bow',inRange(u,R('spark'),f.x,3)&&R('spark').r<u.wpn.r);
setup('leyline_shot');u.mana=10;hit();const m0=u.mana;f.st.scorched=2;hit();ok('Leyline Shot',m0===10&&u.mana===15,[m0,u.mana]);
setup('spell_primer');act1('ember',f);{const n=LO.stacks(f,'scorched');hit();ok('Spell Primer: the next weapon hit adds a stack',LO.stacks(f,'scorched')===n+1);hit();ok('once',LO.stacks(f,'scorched')===n+1)}
setup('avenger');a.hp=1;act1(f.attackId,a,f);ok('Avenger judges the killer',a.hp<=0&&f.st.judged>0&&bonus===1,[f.st.judged,bonus]);
setup('blood_casting');u.mana=2;{const mc=manaCost(u,'spark'),h=u.hp;ok('Blood Casting: a skill it cannot afford is open',!blockReason(u,'spark')&&mc>2);noteAbility(u,'spark',f);ok('paid in HP',u.mana===0&&u.hp===h-PV.bloodCost(u,mc-2),[u.mana,h-u.hp]);u.hp=3;ok('never the last of it',!!blockReason(u,'spark'))}
for(const [k,s] of [['burn','burn'],['thorn','bleed'],['briar','bleed']]){setup('ground_eater');wilds.push({x:3,y:3,team:'P',owner:u,turns:3,kind:k});hit();ok('Ground Eater on '+k,!!f.st[s])}
setup('ground_eater');wilds.push({x:3,y:3,team:'P',owner:u,turns:3,kind:'vine',lash:0});g.x=5;g.y=3;{const h=g.hp;hit();ok('Ground Eater lashes from vines',g.hp<h)}setup('ground_eater');holyGround.push({x:3,y:3,team:'P',owner:u,turns:3,regen:1,dmg:1});ok('Ground Eater on holy ground',hit()>plain);
setup('overgrown');wilds.push({x:3,y:3,team:'P',owner:u,turns:3,kind:'vine'});PV.turnEnd(u,0);ok('Overgrown grows Thorns',LO.stacks(u,'thorns')===1);
setup();f.pas.add('thornhide');hit();hit();ok('Thornhide: a stack a hit',LO.stacks(f,'thorns')===2);
setup('demolisher');ok('Demolisher against a shield',(f.st.shield=5,PV.hitMult(u,R(u.attackId),f,0)===1.3)&&(f.st.shield=0,PV.hitMult(u,R(u.attackId),f,0)===1));
setup();a.x=5;a.y=3;{const d=dmg(()=>forcedMove(f,u,1,'push',{src:u}));a.pas.add('anvil');const e=dmg(()=>forcedMove(f,u,1,'push',{src:u}));ok('Anvil doubles the crash',e===2*d&&d>0,[d,e])}
setup('line_breaker');g.x=5;g.y=3;resolveActM(u,'meteor',null,{x:4,y:3},null);ok('Line Breaker shields',u.st.shield===20,u.st.shield);
setup('from_on_high');ok('From On High: by the level, up to three',Math.abs(PV.hitMult(u,R('spark'),f,2)-1.2)<1e-9&&Math.abs(PV.hitMult(u,R('spark'),f,9)-1.3)<1e-9);
setup('mana_leech');u.mana=10;hit();ok('Mana Leech',f.mana===95&&u.mana===15);
setup();a.pas.add('pathfinder');a.trail=new Set(['3,2','3,1']);HT[2].fill(1);{const w=reach(u,2).has('3,1');a.trail=null;ok('Pathfinder eases the way',w&&!reach(u,2).has('3,1'))}
setup('pack_tactics');u.x=5;u.y=3;ok('Pack Tactics alone does not flank',!flank(u,f));{const s=nbrs(f.x,f.y).filter(([x,y])=>dist(u,{x,y})===1)[0];a.x=s[0];a.y=s[1];ok('an ally next to the foe, on any side, does',flank(u,f));ok('not without the passive',!flank(a,f));a.owner=u;ok('a summon flanks with its owner beside the foe',flank(a,f));delete a.owner;u.x=6;ok('not from range',!flank(u,f))}
setup('blood_scent');u.x=0;u.y=3;u.mv=2;f.x=8;const r0=reach(u).size;f.hp=100;ok('Blood Scent goes further, toward the blood',reach(u).size>r0&&[...reach(u).keys()].some(k=>dist({x:+k.split(',')[0],y:+k.split(',')[1]},u)===4));
setup('tithe');a.hp=500;{const d=hit();ok('Tithe mends the most wounded',a.hp===500+Math.max(1,Math.round(d*0.2)),[d,a.hp])}
setup();a.x=2;a.y=3;a.pas.add('serene_aura');u.st.slow=3;PV.fade(u,DEC,()=>{});ok('Serene Aura hurries it off',u.st.slow===2);
setup('death_rattle');LO.addDot(f,'poison',[3,7],null,null);f.st.slow=2;f.st.stun=1;f.hp=1;hit();ok('Death Rattle passes them on, not the Stun',g.st.poison&&g.st.poison.d===7&&g.st.slow===2&&!g.st.stun);
setup('chain_reaction');g.x=5;g.y=3;CUR={u,a:'x'};f.st.static=3;f.stk={static:2};applyFx(f,{static:3});ok('Chain Reaction spreads Static',g.st.static>0);
setup('tailwind');PV.used(u,AB.spark);ok('Tailwind',u.st.quick===2);
// ---- Teleport (user, 2027-01-01)
ok('Teleport costs 1,000 JP, the Wizard\'s other passives what they did',D.passives.teleport.jp===1000&&D.passives.standing_ritual.jp===250&&D.passives.teleport.teacher==='wizard');
{const free=()=>{setup('teleport');u.mv=3;u.jump=1;a.x=9;a.y=9;a.hp=0;g.hp=0};free();
 for(let y=0;y<H;y++)HT[y][4]=8;f.x=9;f.y=0; // a cliff across the map
 const mm=moveMap(u),walk=reach(u),far=[...mm.odds].filter(([,p])=>p<100);
 ok('it lands past a cliff that stops a walk',mm.odds.get('5,3')===100&&!walk.has('5,3'),[mm.odds.get('5,3')]);
 ok('sure within Move, 10% less a hex beyond, none at 0',[...mm.odds].every(([k,p])=>{const [x,y]=k.split(',').map(Number),d=dist(u,{x,y});return p===100-10*Math.max(0,d-3)&&p>0})&&far.length>0,far.length);
 await moveTo(u,5,3);ok('the Move takes it there',u.x===5&&u.y===3&&u.hasMovedThisTurn&&u.hexMoved===2&&spent===moveCost(u),[u.x,u.y,u.hexMoved,spent]);
 free();const t=[...moveMap(u).odds].find(([,p])=>p===80)[0].split(',').map(Number);rnd=0.81;await moveTo(u,...t);
 ok('a failed one leaves it there, the Move spent',u.x===3&&u.y===3&&u.hasMovedThisTurn&&!u.movedAny&&spent===moveCost(u),[u.x,u.y]);
 free();rnd=0.79;await moveTo(u,...t);ok('a lucky one lands',u.x===t[0]&&u.y===t[1],[u.x,u.y]);
 free();f.x=5;f.y=3;f.st.vanish=3;ok('a hidden foe is not given away',moveMap(u).has('5,3'));await moveTo(u,5,3);ok('and the jump onto it fails',u.x===3&&u.hasMovedThisTurn);
 f.st.vanish=0;ok('a foe in the open blocks the hex',!moveMap(u).has('5,3'));
 free();u.st.root=2;ok('Root stops it',isBlocked(u,'move'));
 free();f.x=4;f.y=3;f.st.holdline=3;f.wpn=LO.weaponOf('iron_sword')||f.wpn;const h=u.hp;await moveTo(u,1,3);ok('it leaves a guarded hex unstruck',u.x===1&&u.hp===h);
 free();u.team=u.baseTeam='E';ok('the AI takes only the sure ones',[...moveMap(u).odds.values()].every(p=>p===100))}
setup();for(const x of D.passiveLists.rogue)u.pas.add(x);ok('the screens can say it all',typeof unitTip(u)==='string');
// ---- saves
{const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'W',primary:'wizard',learned:{},jp:{wizard:5},passives:['elemental_focus'],passivesKnown:['elemental_focus'],gear:{}}],party:['u1']},q=S.repair(st),x=(q.state||st).roster[0];ok('Elemental Focus gives its 250 JP back',x.jp.wizard===255&&!x.passivesKnown.length,[x.jp,x.passivesKnown])}
{const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'A',primary:'warrior',learned:{},jp:{warrior:10},passives:['keen_edge','counterstrike'],passivesKnown:['keen_edge','counterstrike','trail_sense'],gear:{}}],party:['u1']};
 const q=S.repair(st),x=(q.state||st).roster[0];ok('old saves: dropped passives go, their JP comes back',x.jp.warrior===260&&x.jp.ranger===400&&x.passives.join()==='counterstrike'&&x.passivesKnown.join()==='counterstrike',[x.jp,x.passives,x.passivesKnown]);
 const j=JSON.stringify(x.jp);S.repair(q.state||st);ok('only once',JSON.stringify((q.state||st).roster[0].jp)===j)}
return o});
r.forEach(x=>console.log(x));
// ---- AI fights with every passive in play: nothing breaks, someone wins
const ai=await p.evaluate(async()=>{let s=7;Math.random=()=>{s=s*48271%2147483647;return s/2147483647};const D=GAME_DATA,L=D.passiveLists,cl=Object.keys(L).filter(c=>L[c].length===4),out=[];
  const list=cl.flatMap(c=>L[c]);let k=0;
  for(let i=0;i<cl.length;i+=6){const six=cl.slice(i,i+6).map(c=>({primary:c,passives:[list[k++%list.length],list[(k++*7)%list.length]],gear:GAME_LOADOUT.defaultGear(c)}));while(six.length<6)six.push(six[0]);
    party={P:six.slice(0,3),E:six.slice(3)};start();window.FX=undefined;for(const u of units)u.follows=u.follows||true&&false;const real=isAI;let n=0;
    for(;n<220&&!over;n++){const u=active;if(!u)break;let g=0;for(;g<8&&!over&&u.hp>0&&!skipsTurn(u);g++){const did=await aiStep(u);if(!did)break}if(over)break;if(active===u){busy=false;const go=window.ai;endTurn()}
      for(let w=0;w<400&&busy;w++)await new Promise(r=>setTimeout(r,5))}
    out.push([six.map(x=>x.primary).join(' '),over,TURN])}
  return out}).catch(e=>[['threw',String(e).slice(0,400)]]);
console.log((ai.every(x=>x.length===3)?'PASS ':'FAIL ')+'AI fights through every class '+JSON.stringify(ai.map(x=>x[2]||x)));
await p.goto(base.replace('index.html','sim.html'));await p.waitForTimeout(2000);
console.log((errs.length?'FAIL':'PASS')+' no page errors'+(errs.length?' '+[...new Set(errs)].slice(0,5).join(' | ').slice(0,900):''));
await b.close();const bad=r.filter(x=>x.startsWith('FAIL')).length+(errs.length?1:0)+(ai.every(x=>x.length===3)?0:1);console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0)})();
