// Class overhaul phase 4 (design/build_spec_2026-12-22.md): Warlord, Ascetic, Archer, Marksman, Tracker and the Warden's Root Walk: each new rule in the game
// engine, the choice menus and the two-step Advance!, the JP refund, and an AI fight. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))errs.push(m.text())});
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{let rnd=0.99;Math.random=()=>rnd;window.ai=async()=>{};const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const D=GAME_DATA,AB=D.abilities,LO=GAME_LOADOUT,RW=LO.rw,CR=D.combatRules,S=GAME_SAVE,C=D.classes;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
start();over=false;window.FX=undefined;document.getElementById('shell').classList.remove('on');
let u,a,f,g;
const make=(cls,team,x,y,n)=>{const m=mk(toBuild(cls),team,x,y);m.pas=new Set();m.trig={};m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=100;m.pa=50;m.ma=50;m.armor=m.res=0;m.elemRes={};m.crit=0;m.wpn=Object.assign({},m.wpn,{crit:0});m.meter=0;m.rangedReduce=0;units.push(m);return m};
const setup=(cls,x=3,y=3)=>{over=false;busy=false;mode=null;menu=null;preview=null;SUB=null;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses,holyGround,oils,banners,rains])l.length=0;units.length=0;LOFM={heights:HT};LO.pv.reset(PVENV);
  u=make(cls,'P',x,y,'Hero');u.ab=[...C[cls].ab,u.attackId];a=make('squire','P',2,5,'Friend');f=make('squire','E',4,3,'Foe');g=make('squire','E',8,8,'Far');active=u;spent=0;bonus=30;TURN=5;CUR=null;u.st.vanish=0};
const go=async(x,t,aim,who=u)=>{who.cd={};await act(who,x,t||(AB[x].k==='self'?who:null),aim)},lost=async(m,fn)=>{const h=m.hp;await fn();return h-m.hp},P=(m,x,y)=>{m.x=x;m.y=y};
const strike=(w,t)=>{LO.pv.before(w,AB[w.attackId],t);resolveAct(w,w.attackId,t,undefined)};
ok('every class lists real skills; nothing dropped is left',['warlord','ascetic','archer','marksman','tracker','warden'].every(c=>C[c].ab.length===10&&C[c].ab.every(x=>AB[x]))&&!['pincer','spirit_tithe','snap_shot','cripple_shot','deadeye','flash_trap'].some(x=>AB[x]));
ok('every choice names its skill',Object.keys(AB).filter(x=>AB[x].choose).every(x=>AB[x].choose.every(v=>AB[v]&&(AB[v].of===x||(AB[v].mix||[]).some(i=>x==='mix_'+i)))));
// ---- Warlord
setup('warlord');ok('he starts a fight with 1 Command',u.command===1);u.command=0;ok('an order needs Command',/Needs 1 Command/.test(blockReason(u,'hold_order')));
await go('command_strike',f);ok('Command Strike marks one foe',f.st.command_mark>0&&RW.mark(u)===f);
P(a,5,3);strike(a,f);ok('an ally striking the mark gives 1 Command',u.command===1,u.command);strike(u,f);ok('his own strikes give none',u.command===1);
g.x=3;g.y=4;await go('command_strike',g);ok('one mark at a time',!(f.st.command_mark>0)&&RW.mark(u)===g);
setup('warlord');u.command=3;await go('hold_order',a);ok('Hold!: Guard and a shield, 1 Command',a.guard===true&&a.st.shield===30&&u.command===2,[a.guard,a.st.shield,u.command]);
ok('one order an ally each round',!targets(u,'strike_order').includes(a));
setup('warlord');u.command=2;ok('Strike! needs a foe in the ally\'s reach',!targets(u,'strike_order').includes(a));P(a,5,3);{const h=await lost(f,()=>go('strike_order',a));ok('Strike!: the ally attacks now, 2 Command',h>0&&u.command===0,[h,u.command])}
setup('warlord');u.command=3;const a2=make('squire','P',4,4,'Second');P(a,5,3);ok('Fight as One needs a mark',!!blockReason(u,'fight_as_one'));u.cmdTarget=f;f.st.command_mark=2;{const one=(()=>{const h=f.hp;strike(a,f);const n=h-f.hp;f.hp=1000;u.command=3;return n})();const h=await lost(f,()=>go('fight_as_one'));ok('Fight as One: two allies hit the mark; ordered strikes give no Command',h===2*one&&u.command===0,[h,one,u.command])}
setup('warlord');u.command=1;P(a,9,9);ok('out of reach of orders',!RW.takers(u,AB.advance).includes(a));banners.push({x:9,y:8,team:'P',owner:u,turns:3});ok('beside the banner, orders reach',RW.takers(u,AB.advance).includes(a));
P(a,2,5);u.orderFor=a;const to=summonTiles(u,'advance').map(k=>k.split(',').map(Number)).sort((p,q)=>dist({x:q[0],y:q[1]},a)-dist({x:p[0],y:p[1]},a))[0];const s0=spent;await summon(u,'advance',to[0],to[1]);ok('Advance!: the ally walks up to 3 now',a.x===to[0]&&a.y===to[1]&&u.command===0&&spent===s0+1&&dist({x:2,y:5},a)===3,[a.x,a.y,to,spent-s0]);
setup('warlord');{const s1=spent;await go('blitz');ok('Doctrine is free, and once a turn',spent===s1&&u.doctrine==='blitz'&&/Once/.test(blockReason(u,'bastion'))&&/Once/.test(blockReason(u,'doctrine')));TURN++;ok('free again next turn',!blockReason(u,'bastion'))}
// ---- Ascetic
setup('ascetic',2,3);P(a,6,3);u.link=a;P(f,4,3);P(g,3,4);ok('the Tether runs between them',RW.tether(u).length===3&&RW.onTether(u).join()===[f].join());
P(g,2,4);{const n=await lost(f,()=>go('soul_palm',g));ok('a strike burns every foe on the Tether',n===Math.round(CR.link.tether*50),n)}
f.st.stun=0;hurt(f,a,40,{k:'dmg',parts:[{stat:'physical',k:1}],tags:[]},null);ok('pain shared through the link builds Karma',u.karma===1&&u.hp===990,[u.karma,u.hp]);for(let i=0;i<4;i++)hurt(f,a,40,{},null);ok('up to 3',u.karma===3);
{g.hp=1000;const w=await lost(g,()=>go('dragon_palm',g));u.karma=0;g.hp=1000;const n=await lost(g,()=>go('dragon_palm',g));ok('Dragon Palm spends Karma: +15% each',Math.abs(w/n-1.45)<0.03&&u.karma===0,[w,n])}
a.st.slow=3;g.st.slow=2;f.st.slow=0;await go('transference',g);ok('Transference: past a foe that has it, to one on the Tether',!(a.st.slow>0)&&f.st.slow>0);
ok('Spirit Swap and Shared Breath: the linked ally only',targets(u,'spirit_swap').join()===[a].join()&&targets(u,'shared_breath').length===1);a.mana=10;await go('shared_breath',a);ok('Shared Breath: 1 AP next turn and a fifth of their mana',LO.apMod(a)===1&&a.mana===30,[LO.apMod(a),a.mana]);
await go('empty_vessel');{a.hp=u.hp=1000;const k=hurt(f,a,40,{},null);CUR={u:f,a:null};applyFx(a,{slow:2,haste:2});CUR=null;ok('Empty Vessel: blow and debuff strike him, a boon stays',a.hp===1000&&u.hp===960&&!(a.st.slow>0)&&u.st.slow>0&&a.st.haste>0,[a.hp,u.hp,a.st.slow,u.st.slow])}
u.link=null;ok('no link, no vessel',/no linked ally/.test(blockReason(u,'empty_vessel')));
// ---- Archer
setup('archer',2,3);u.wpn=Object.assign({},LO.weaponOf('longbow'),{crit:0});P(f,5,3);{const s1=spent;await go('barbed_arrows');ok('Quiver: 1 AP, once a turn',spent===s1+1&&u.arrow==='barbed'&&/Once/.test(blockReason(u,'pinning_arrows')))}
LO.stanceTurnStart(u);ok('Quiver: the arrows are gone when his next turn starts',!u.arrow);
u.arrow='pinning';f.st.slow=0;await lost(f,()=>go('arcing_shot',f));ok('Pinning: Slow for 1 turn',f.st.slow===1,f.st.slow);f.st.slow=0;
TURN++;u.arrow=null;{const n=await lost(f,()=>go('arcing_shot',f));u.arrow='broadhead';const m=await lost(f,()=>go('arcing_shot',f));ok('Broadhead: +30%',Math.abs(m/n-1.3)<0.03,[n,m]);u.arrow=null}
{ROCKS.push('3,3','4,3');for(const [x,y] of [[3,3],[4,3]])HT[y][x]=9;ok('Arcing Shot passes a wall of rock',targets(u,'arcing_shot').includes(f)&&!lofBlock(u,LO.resolve(u,AB.arcing_shot),u,f.x,f.y)&&!!lofBlock(u,LO.resolve(u,AB.parting_shot),u,f.x,f.y));ROCKS.length=0;HT[3][3]=HT[3][4]=0}
P(g,6,3);g.hp=f.hp=1000;await go('ricochet',f);ok('Ricochet: the next foe takes 60%',Math.abs((1000-g.hp)/(1000-f.hp)-0.6)<0.04,[f.hp,g.hp]);
await go('parting_shot',f);ok('Fading Shot leaves a free hop of 2',u.freeStep&&u.freeStep.leap===2);
P(f,8,3);P(g,9,9);f.hp=1000;await go('rain_mark',null,{x:6,y:3});ok('Rain Mark covers 7 hexes',rains.length===1&&rains[0].tiles.size===7);active=f;{const n=await lost(f,()=>moveTo(f,7,3,0,3,false));const m=await lost(f,()=>moveTo(f,6,3,0,3,false));ok('a foe that enters is shot, once',n>0&&m===0&&f.x===6,[n,m])}active=u;
P(a,8,3);{const n=await lost(a,()=>moveTo(a,7,3,0,3,false));ok('friends walk free',n===0)}LO.fieldTick(rains,u);ok('gone at his next turn',!rains.length);
// ---- Marksman
setup('marksman',2,3);u.wpn=Object.assign({},LO.weaponOf('longbow'),{crit:0});P(f,6,3);await go('warning_shot',f);ok('Warning Shot marks the foe',f.st.warned>0&&f.warnedBy===u);active=f;{const n=await lost(f,()=>moveTo(f,4,3,0,3,false));ok('it is stopped before its first step closer, and shot',f.x===6&&n>0&&!(f.st.warned>0),[f.x,n])}{const n=await lost(f,()=>moveTo(f,5,3,0,3,false));ok('once',n===0&&f.x===5)}active=u;
P(f,4,3);P(g,5,3);f.hp=g.hp=1000;await go('exit_wound',f);ok('Exit Wound: half to whoever stands behind',Math.abs((1000-g.hp)/(1000-f.hp)-0.5)<0.04,[f.hp,g.hp]);
u.aim=2;await moveTo(u,1,3,1,2,false,0,'relocate');ok('Relocate keeps Aim',u.x===1&&u.aim===2);await moveTo(u,2,3,1,2,false);ok('other moves lose it',u.aim===0);
P(f,6,3);const sn=async v=>{f.hp=1000;f.st.pin=f.st.disarm=0;resolveAct(u,v,f,undefined);return[1000-f.hp,f.st.pin>0,f.st.disarm>0]};const L1=await sn('snipe_legs'),H1=await sn('snipe_hands'),K1=await sn('snipe_head');ok('Snipe: legs Pin, hands Disarm, head hurts most',L1[1]&&!L1[2]&&H1[2]&&!H1[1]&&K1[0]>L1[0]&&!K1[1]&&!K1[2],[L1,H1,K1]);
f.st.silence=0;await go('silencing_bolt',f);ok('Silencing Bolt silences',f.st.silence>0);{const w=LO.resolve(u,AB.explosive).fx.burn[1];u.ma=1;ok('Explosive Bolt burns from Physical',LO.resolve(u,AB.explosive).fx.burn[1]===w&&w===Math.round(AB.explosive.fx.burn[1].x*50),w);u.ma=50}
// ---- Tracker
setup('tracker',2,3);P(f,5,3);ok('traps cost 1 AP',['caltrops','bear_trap','explosive_trap','oil_trap'].every(x=>AB[x].c===1));ok('Drive the Prey needs a Quarry',/No Quarry/.test(blockReason(u,'drive_prey')));
u.quarry=f;f.st.quarry=3;const dt=summonTiles(u,'drive_prey');ok('any of the six ways, 1 or 2 hexes',dt.length===12,dt.length);traps.push({x:7,y:3,team:'P',owner:u,a:'explosive_trap'});{const n=await lost(f,()=>summon(u,'drive_prey',7,3));ok('driven onto a trap, which goes off',f.x===7&&n>0&&!traps.length,[f.x,n])}
u.cd={};traps.length=0;P(f,6,4);traps.push({x:5,y:4,team:'P',owner:u,a:'explosive_trap'});ok('Spring aims at his own traps',summonTiles(u,'spring_trap').join()==='5,4');{const n=await lost(f,()=>summon(u,'spring_trap',5,4));ok('Spring sets it off on those beside it',n>0&&!traps.length,n)}
traps.length=0;for(const [x,y] of [[1,1],[2,1],[3,1],[4,1]]){u.cd={};placeTrap(u,'oil_trap',{x,y})}ok('three traps on the field',traps.length===3);u.cd={};placeTrap(u,'caltrops',{x:4,y:6});ok('caltrops count as one of them',new Set(traps.map(t=>t.a==='caltrops'?'c':t.x+','+t.y)).size===3,traps.map(t=>t.a));
{const w=LO.resolve(u,AB.viper).fx.poison[1];u.ma=1;ok('Viper Strike poisons from Physical',LO.resolve(u,AB.viper).fx.poison[1]===w&&w===Math.round(0.15*50),w)}
// ---- Warden
setup('warden',2,3);wilds.push({x:7,y:7,owner:u,team:'P',kind:'vine',turns:3},{x:4,y:3,owner:u,team:'P',kind:'vine',turns:3});ok('Root Walk needs his own ground underfoot',!!blockReason(u,'root_walk'));wilds.push({x:2,y:3,owner:u,team:'P',kind:'vine',turns:3});ok('and a free hex of it to rise on',summonTiles(u,'root_walk').join()==='7,7');await summon(u,'root_walk',7,7);ok('he rises there',u.x===7&&u.y===7);
// ---- the menus
setup('marksman',2,3);u.wpn=LO.weaponOf('longbow');P(f,6,3);bonus=0;toggleMenu('p');pick('snipe');const list=[...document.querySelectorAll('#acts [data-sk]')].map(e=>e.dataset.sk);ok('Snipe opens its three choices',list.join()==='snipe_legs,snipe_hands,snipe_head',list);subBack();ok('and back',document.querySelectorAll('#acts [data-sk]').length>=9);pick('snipe');pick('snipe_legs');await tap(f.x,f.y);ok('a choice is aimed like any skill',mode==='snipe_legs'&&preview&&preview.unit===f);cancelAct();
setup('warlord');u.command=1;bonus=0;pick('advance');render();ok('Advance! asks for the ally first',/Tap the ally/.test(document.getElementById('hint').textContent)&&LAST[2].includes('2,5'),document.getElementById('hint').textContent);await tap(2,5);ok('then for the hex',u.orderFor===a&&/where Friend should go/.test(document.getElementById('hint').textContent));const q=LAST[2].map(k=>k.split(',').map(Number)).find(([x,y])=>dist({x,y},a)===2);await tap(q[0],q[1]);await confirmAct();ok('and the ally goes',a.x===q[0]&&a.y===q[1]&&u.command===0,[a.x,a.y,q]);
// ---- the AI aims them: an ally that can reach no foe is sent to one; the Quarry goes onto the trap
setup('warlord',1,3);u.command=3;P(a,2,3);P(f,7,3);P(g,9,9);u.ab=['advance',u.attackId];u.hasMovedThisTurn=true;u.movedAny=true;await aiStep(u);ok('AI: Advance! sends an ally to a foe',a.x>2&&u.command===2,[a.x,a.y,u.command]);
setup('tracker',2,3);P(f,5,3);u.quarry=f;f.st.quarry=3;traps.push({x:7,y:3,team:'P',owner:u,a:'explosive_trap'});u.ab=['drive_prey'];u.hasMovedThisTurn=true;await aiStep(u);ok('AI: Drive the Prey puts it on the trap',!traps.length&&f.hp<1000,[f.x,f.y]);
// ---- an old save
{const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'Old',primary:'warlord',learned:{warlord:['pincer','blitz','bastion','skirmish','overrun'],archer:['barbed_arrows','volley']},jp:{warlord:5},gear:{},passives:[],unlocked:['warlord']}],party:['u1']};
 const x=S.repair(st).state.roster[0];ok('JP for dropped skills comes back',x.jp.warlord===5+130+265+305+350&&x.jp.archer===70&&x.learned.warlord.join()==='overrun'&&x.learned.archer.join()==='volley',[x.jp,x.learned])}
return o}).catch(e=>['FAIL threw '+String(e.stack||e).slice(0,700)]);
console.log(r.join('\n'));let bad=r.filter(x=>x.startsWith('FAIL')).length;
// ---- AI fights
const want=['warlord','ascetic','archer','marksman','tracker','warden'],used=new Set();let turns=0;
for(const [P,E] of [[['warlord','ascetic','archer','warrior','tracker'],['marksman','tracker','warden','warlord','archer']],[['warlord','warrior','archer','ascetic','marksman'],['tracker','warden','ascetic','rogue','warlord']]]){
 await p.evaluate(()=>{location.reload()});await p.waitForTimeout(2300);
 await p.evaluate(([P,E])=>{const CR=GAME_DATA.combatRules;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;const mk=id=>toBuild(id);Battle.start({playerBuilds:P.map(mk),enemyBuilds:E.map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});window.FX=undefined;
  setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)},[P,E]);
 for(let i=0;i<60&&!await p.evaluate(()=>over);i++)await p.waitForTimeout(1000);
 const w=await p.evaluate(()=>({t:TURN,u:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))]}));turns+=w.t;w.u.forEach(x=>used.add(x))}
const all=await p.evaluate(w=>w.flatMap(c=>GAME_LOADOUT.rw.expand(GAME_DATA.classes[c].ab)),want);console.log('AI used: '+all.filter(x=>used.has(x)).join(' '));console.log('AI did not use: '+all.filter(x=>!used.has(x)).join(' '));
{const c=turns>20;console.log((c?'PASS':'FAIL')+' AI fights run ('+turns+' turns)');if(!c)bad++}
console.log(errs.length?'FAIL page errors '+[...new Set(errs)].slice(0,4).join(' | '):'PASS no page errors');if(errs.length)bad++;console.log(bad?bad+' FAILED':'ALL PASS');await b.close();process.exit(bad?1:0)})();
