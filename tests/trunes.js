// Class overhaul phase 3 (design/rune_guard.md): the Rune Guard (class id `sentinel`): drawing runes, what they guard, the release by element and stack,
// the other skills, the passives, the unlock changes, an old Sentinel save, and AI fights. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))errs.push(m.text())});
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{let rnd=0.99;Math.random=()=>rnd;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const D=GAME_DATA,AB=D.abilities,LO=GAME_LOADOUT,RN=LO.rune,PV=LO.pv,CR=D.combatRules,S=GAME_SAVE,C=D.classes;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
start();over=false;window.FX=undefined;
let u,a,f,g;
const Q=CR.runes,hit1=Math.round(Q.power*50); // every number below follows combatRules.runes; Magic is 50
const setup=(pas=[])=>{over=false;busy=false;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses,holyGround,oils])l.length=0;units.length=0;LOFM={heights:HT};PV.reset(PVENV);
  const make=(team,x,y,n,cls='squire')=>{const m=mk(toBuild(cls),team,x,y);m.pas=new Set();m.trig={};m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=100;m.pa=4;m.ma=50;m.armor=m.res=0;m.elemRes={};m.crit=0;m.meter=0;units.push(m);return m};
  u=make('P',3,3,'Guard','sentinel');u.ab=[...C.sentinel.ab,u.attackId];a=make('P',2,3,'Friend');f=make('E',4,3,'Foe');g=make('E',7,7,'Far');u.pas=new Set(pas);active=u;spent=0;bonus=0;TURN=5;CUR=null;u.cd={}};
const go=(x,t,who=u)=>{who.cd={};resolveActM(who,x,t||who,undefined,null)},lost=(m,fn)=>{const h=m.hp;fn();return h-m.hp};
const spell=el=>({k:'dmg',parts:[{stat:'magic',k:1,element:el}],tags:['damage','ranged','spell','magic',el],r:4});
// ---- the class
ok('Rune Guard, from Squire and Apprentice',C.sentinel.name==='Rune Guard'&&C.sentinel.requires.join()==='squire,apprentice'&&C.sentinel.ab.length===10&&C.sentinel.ab.every(x=>AB[x]));
ok('Songweaver, Alchemist, Warlord, Paladin and Shadowknight unlock as agreed',C.bard.requires.join()==='alchemist,enchanter'&&C.alchemist.requires.join()==='acolyte,apprentice'&&C.shaman.requires.join()==='squire,acolyte'&&C.warlord.requires.join()==='warrior,archer'&&C.paladin.requires.join()==='sentinel,cleric'&&C.shadowknight.requires.join()==='warrior,necro'&&C.blood_knight.requires.join()==='berserker,sentinel'&&C.assassin.requires.join()==='rogue,alchemist'&&Object.keys(C).filter(c=>C[c].tier===2&&C[c].selectable!==false&&!C[c].comrade).every(t=>Object.values(C).filter(x=>x.tier===3&&x.selectable!==false&&!x.comrade&&x.requires.includes(t)).length===2));
ok('Rune Catcher is the innate of four passives',D.passiveLists.sentinel.join()==='rune_catcher,runeforged,cover,spellward'&&LO.innateOf('sentinel').includes('rune_catcher'));
{const bare=LO.derive('sentinel',{},[]),rf=LO.derive('sentinel',{},['runeforged']);ok('Runeforged adds half of Physical to Magic, and keeps it',Math.abs(rf.ma-bare.ma-bare.pa/2)<0.01&&rf.pa===bare.pa,[bare.ma,rf.ma,bare.pa])}
// ---- drawing and holding
setup();go('fire_rune');ok('a rune is drawn and goes on cooldown',RN.held(u,'fire')===1&&AB.fire_rune.cd===2);
const res=el=>LO.partPct(null,u,{stat:'magic',element:el});ok('1 stack: 25% of its own element only',res('fire')===25&&res('cold')===0,res('fire'));
go('fire_rune');ok('2 stacks: 50%',res('fire')===50);go('fire_rune');ok('3 stacks: absorbed',res('fire')===200);u.hp=500;hurt(f,u,40,spell('fire'),null);ok('a fire spell heals him',u.hp===540,u.hp);
ok('a full rune cannot be drawn again',/3 of that rune/.test(blockReason(u,'fire_rune'))&&!blockReason(u,'frost_rune'));
setup();ok('Retrace needs a rune',!!blockReason(u,'retrace'));go('fire_rune');go('frost_rune');go('frost_rune');go('retrace');ok('Retrace: +1 to every held rune',RN.held(u,'fire')===2&&RN.held(u,'cold')===3&&!RN.held(u,'electric'));
ok('Frost: 5% armor a stack',PV.guardArmor(u)===15);
setup();go('ward_rune');ok('Ward gives a small shield',u.st.shield===Math.round(AB.ward_rune.fx.shield.x*50)&&RN.held(u,'arcane')===1,u.st.shield);
setup();go('fire_rune');go('storm_rune');go('storm_rune');u.st.shield=0;f.meter=50;ok('Fire burns a melee attacker, Storm sets him back',lost(f,()=>hurt(f,u,30,AB[f.attackId],f.attackId))===Math.round(Q.burnBack*50)&&f.meter===50-2*Q.shockBack,[f.hp,f.meter]);
f.x=6;f.meter=50;ok('from range only Storm answers',lost(f,()=>hurt(f,u,30,Object.assign({},AB[f.attackId],{r:4,parts:[{stat:'magic',k:1}],tags:['ranged']}),null))===0&&f.meter===50-2*Q.shockBack,f.meter);
// ---- the release
const strike=(R,t=f)=>{u.runes=Object.assign({},R);go('rune_strike',t)};
setup();const bare=lost(f,()=>strike({}));
setup();ok('1 stack: damage, no status',lost(f,()=>strike({fire:1}))===bare+hit1&&!f.st.burn&&!u.runes,[bare,1000-f.hp]);
setup();f.st.burn=null;strike({fire:2});ok('Fire 2: Burn',!!f.st.burn);
setup();strike({fire:3});ok('Fire 3: the Burn detonates',!f.st.burn&&1000-f.hp>bare+3*hit1,1000-f.hp);
setup();strike({cold:2});ok('Frost 2: Chill',LO.stacks(f,'chill')===1&&!f.st.fatigue);
setup();strike({cold:3});ok('Frost 3: 1 AP less next turn',f.st.fatigue>0&&!(f.st.freeze>0));
setup();strike({electric:2});ok('Storm 2: Static',LO.stacks(f,'static')===1);
setup();g.x=5;g.y=2;{const line=RN.caught(u,'electric',3,f).foes.includes(g);if(line){g.y=4}const g0=g.hp;strike({electric:3});ok('Storm 3: chains to a foe off the lines',!RN.caught(u,'electric',3,f).foes.includes(g)&&g0-g.hp===Math.round(3*hit1*Q.chain.share),g0-g.hp)}
setup();strike({arcane:2});ok('Ward 2: Unraveled',LO.stacks(f,'unraveled')===1);
setup();f.st.haste=3;a.st.shield=0;strike({arcane:3});ok('Ward 3: strips a buff and shields allies',!(f.st.haste>0)&&a.st.shield===Math.round(Q.wardShield*50),[f.st.haste,a.st.shield]);
setup();strike({fire:2,cold:1});ok('one element a strike: the fullest goes, the rest stay',!RN.held(u,'fire')&&RN.held(u,'cold')===1,u.runes);
setup();u.runes={fire:2,cold:1};ok('holding two, he chooses',LO.rw.choices(u,'rune_strike').join()==='rune_fire,rune_frost'&&/no Storm/.test(blockReason(u,'rune_storm')));go('rune_frost',f);ok('and the chosen one goes',RN.held(u,'fire')===2&&!RN.held(u,'cold'),u.runes);u.runes={fire:1};ok('holding one, he just strikes',!LO.rw.choices(u,'rune_strike'));
setup();u.st.silence=2;ok('Silence stops the runes, not the strike',/Silenced/.test(blockReason(u,'fire_rune'))&&!blockReason(u,'rune_strike'));
setup();a.hp=900;strike({fire:2});ok('an ally caught is unharmed and resists by half',a.hp===900&&a.st.runeward>0&&LO.partPct(null,a,{stat:'magic',element:'fire'})===25&&LO.partPct(null,a,{stat:'magic',element:'cold'})===0,[a.runeRes]);
a.st.runeward=0;ok('and only while Rune Ward lasts',LO.partPct(null,a,{stat:'magic',element:'fire'})===0);
setup();ok('shapes grow by element',['fire','cold','electric','arcane'].every(el=>RN.tiles(Object.assign(u,{runes:{[el]:3}}),f).size>RN.tiles(Object.assign(u,{runes:{[el]:1}}),f).size));
u.runes={cold:2};g.x=2;g.y=3;a.x=9;ok('the cone opens toward the foe struck',RN.caught(u,'cold',2,f).foes.length===1&&RN.caught(u,'cold',2,f).foes[0]===f);
setup();u.runes={fire:1};f.st.evasion=1;go('rune_strike',f);ok('an evaded strike still releases',!u.runes&&f.hp<1000);
// ---- the rest of the kit
setup();f.x=5;go('undertow');ok('Undertow pulls a foe 1 hex in',dist(f,u)===1&&g.x===7);
setup();go('challenge_glyph');ok('Challenge Glyph taunts',u.st.taunt>0);
setup();go('grounding');{const h=a.hp,k=u.hp;hurt(f,a,40,spell('fire'),null);ok('Grounding: half of the spell goes to him',h-a.hp===20&&k-u.hp===20,[h-a.hp,k-u.hp]);const h2=a.hp;hurt(f,a,40,AB[f.attackId],f.attackId);ok('not of a weapon blow',h2-a.hp===40);u.runes={fire:3};u.hp=500;hurt(f,a,40,spell('fire'),null);ok('and a full rune drinks his half',u.hp===520,u.hp)}
setup();ok('Draw Out needs a Burn, Chill or Static',!targets(u,'draw_out').length);applyFx(a,{burn:[3,5]});ok('and picks that ally',targets(u,'draw_out').join()===[a].join()&&targets(u,'draw_out').length===1);go('draw_out',a);ok('Draw Out: the Burn becomes a Fire rune',!a.st.burn&&RN.held(u,'fire')===1);
applyFx(a,{chill:2});applyFx(a,{chill:2});go('draw_out',a);ok('Chill becomes Frost',!(a.st.chill>0)&&RN.held(u,'cold')===1);
// ---- passives
setup(['rune_catcher']);hurt(f,u,10,spell('cold'),null);hurt(f,u,10,spell('cold'),null);ok('Rune Catcher: once per foe a turn',RN.held(u,'cold')===1);hurt(g,u,10,spell('cold'),null);TURN++;hurt(f,u,10,spell('electric'),null);ok('another foe, another turn',RN.held(u,'cold')===2&&RN.held(u,'electric')===1);
hurt(f,u,10,AB[f.attackId],f.attackId);hurt(a,u,10,spell('fire'),null);ok('not from weapons or friends',!RN.held(u,'fire'));
setup(['spellward']);hurt(f,u,10,spell('dark'),null);{const n=lost(f,()=>go(u.attackId,f)),m=lost(f,()=>go(u.attackId,f));ok('Spellward: the next weapon hit carries the element, once',n===m+20,[n,m])}
// ---- the AI's sense of it
setup();u.runes={fire:3};ok('AI: a release on a foe is worth more with more caught',(()=>{const one=RN.worth(u,f);g.x=5;g.y=3;return RN.worth(u,f)>one})());
setup();ok('AI: no Retrace with nothing to gain, a rune is worth drawing',RN.ai(u,AB.retrace,5)===0&&RN.ai(u,LO.resolve(u,AB.fire_rune),5)>0&&RN.ai(u,AB.undertow,5)===0);
// ---- an old Sentinel save
{const st={v:S.VERSION,inventory:{gold:0,items:{}},roster:[{id:'u1',name:'Old',primary:'sentinel',learned:{sentinel:['aegis','sanctuary','ward_burst']},jp:{sentinel:10},gear:{MainHand:'wand_fire'},passives:['steady_guard','cover'],passivesKnown:['steady_guard','cover','stalwart'],unlocked:['sentinel','warlord','paladin']}],party:['u1']};
 const x=(S.repair(st).st||S.repair(st).state||st).roster[0];ok('an old Sentinel gets the JP back, keeps Cover and the classes it unlocked',x.jp.sentinel===10+70+210+280+500&&x.passives.join()==='cover'&&x.passivesKnown.join()==='cover'&&['sentinel','warlord','paladin'].every(c=>x.unlocked.includes(c))&&S.knownSkills(x,'sentinel').join()==='rune_strike',[x.jp,x.passives,x.unlocked,S.knownSkills(x,'sentinel')])}
return o});
console.log(r.join('\n'));let bad=r.filter(x=>x.startsWith('FAIL')).length;
// ---- AI fights: it draws, strikes and releases
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(2500);
await p.evaluate(()=>{const CR=GAME_DATA.combatRules,LO=GAME_LOADOUT,R0=LO.rune.release;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;window.__r={rel:0,st:0};LO.rune.release=(u,aim,A)=>{const n=LO.rune.total(u);if(n){__r.rel++;__r.st+=n}return R0(u,aim,A)};
 const mk=id=>toBuild(id);Battle.start({playerBuilds:['sentinel','wizard','cleric','sentinel'].map(mk),enemyBuilds:['sentinel','wizard','warrior','sentinel'].map(mk),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});window.FX=undefined;
 setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
for(let i=0;i<60&&!await p.evaluate(()=>over);i++)await p.waitForTimeout(1000);
const w=await p.evaluate(()=>({...__r,over,turns:TURN,used:[...new Set(LOG.filter(e=>e.ab).map(e=>e.ab))].filter(a=>GAME_DATA.classes.sentinel.ab.includes(a))}));
console.log('AI use',JSON.stringify(w));
{const c=w.rel>0&&w.turns>10;console.log((c?'PASS':'FAIL')+' the AI draws runes and releases them');if(!c)bad++}
console.log(errs.length?'FAIL page errors '+errs.slice(0,3).join(' | '):'PASS no page errors');if(errs.length)bad++;console.log(bad?bad+' FAILED':'ALL PASS');await b.close();process.exit(bad?1:0)})();
