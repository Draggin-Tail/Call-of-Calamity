// The Alchemist (design/alchemist_kit.md): the ingredient menu, the 15 mixtures, vials, Concentrate, Double Batch, Lingering Fumes, Revival Salts,
// his passives, the class swap in old saves, and AI fights. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))errs.push(m.text())});
const url=process.env.GAME_URL||'http://localhost:8766/index.html';await p.goto(url);await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{let rnd=0.99;Math.random=()=>rnd;window.ai=async()=>{};const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const D=GAME_DATA,AB=D.abilities,LO=GAME_LOADOUT,NW=LO.nw,CR=D.combatRules,S=GAME_SAVE,C=D.classes;CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
start();over=false;window.FX=undefined;document.getElementById('shell').classList.remove('on');
let u,a,f,g;const make=(cls,team,x,y,n)=>{const m=mk(toBuild(cls),team,x,y);m.pas=new Set();m.trig={};m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=100;m.pa=50;m.ma=50;m.armor=m.res=0;m.elemRes={};m.crit=0;m.wpn=Object.assign({},m.wpn,{crit:0});m.meter=0;m.rangedReduce=0;m.guard=false;units.push(m);return m};
const P=(m,x,y)=>{m.x=x;m.y=y},setup=()=>{over=false;busy=false;mode=null;menu=null;preview=null;SUB=null;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses,holyGround,oils,banners,rains])l.length=0;units.length=0;LOFM={heights:HT};LO.pv.reset(PVENV);
 u=make('alchemist','P',3,3,'Hero');u.ab=[...C.alchemist.ab,u.attackId];a=make('squire','P',3,5,'Friend');f=make('squire','E',6,3,'Foe');g=make('squire','E',9,9,'Far');active=u;spent=0;bonus=90;TURN=5;CUR=null;FOLLOW=null;u.lastMix=null};
const go=async(x,t,aim)=>{u.cd={};await act(u,x,t||(AB[x].k==='self'?u:null),aim)},near=(x,y)=>Math.abs(x-y)<=2;
// ---- the menu
setup();const ING=['bloom','salt','ember','quicksilver','nightshade'],MX=Object.keys(AB).filter(k=>AB[k].mix);
ok('15 mixtures, one for each pair',MX.length===15&&new Set(MX.map(k=>AB[k].mix.slice().sort().join())).size===15);
ok('each costs 2 AP and both its ingredients, one hex, no spell',MX.every(k=>AB[k].c===2&&AB[k].m===AB['mix_'+AB[k].mix[0]].m+AB['mix_'+AB[k].mix[1]].m&&!AB[k].area&&!LO.isSpell(AB[k])));
ok('an ingredient lists its five',ING.every(i=>LO.rw.choices(u,'mix_'+i).length===5&&LO.rw.choices(u,'mix_'+i).every(k=>AB[k].mix.includes(i))));
u.ab=['mix_bloom','mix_ember','quick_vial'];ok('only with ingredients he knows',LO.rw.choices(u,'mix_bloom').join()==='healing_draught,fire_tonic'&&LO.rw.choices(u,'quick_vial').join()==='vial_bloom,vial_ember'&&LO.rw.expand(u.ab,u).length===5,LO.rw.expand(u.ab,u));
setup();menu='p';pick('mix_ember');render();{const t=document.getElementById('acts').textContent;ok('the second list names each result',SUB==='mix_ember'&&/\+ Salt: Flash Powder/.test(t)&&/\+ Ember: Firebomb/.test(t),t.slice(0,200))}
subBack();ok('and back',SUB===null);
// ---- what each does
const hurtBy=async(k,m=f)=>{const h=m.hp;await go(k,m);return h-m.hp};
setup();let n=await hurtBy('firebomb');ok('Firebomb: 95% and Burn',near(n,48)&&!!f.st.burn,n);
setup();n=await hurtBy('acid_flask');const st2=LO.stacks(f,'exposed');setup();f.st.shield=20;const h0=f.hp;await go('acid_flask',f);ok('Acid Flask: two Exposed stacks, twice as much into a shield',near(n,38)&&st2===2&&near(h0-f.hp,n*2-20),[n,st2,h0-f.hp]);
setup();n=await hurtBy('thunderclap_flask');ok('Thunderclap: damage and 1 hex back',near(n,48)&&dist(u,f)===4,[n,f.x,f.y]);
setup();f.cast={a:'fire',t:u,tile:{x:3,y:3},meter:0,need:60};await go('flash_powder',f);ok('Flash Powder: Blind, and the cast is broken',f.st.blind>0&&!f.cast);
setup();await go('binding_resin',f);ok('Binding Resin: Root',f.st.root>0);setup();await go('choking_dust',f);ok('Choking Dust: Silence',f.st.silence>0);
setup();await go('venom_flask',f);ok('Venom Flask: Poison',!!f.st.poison&&f.hp===1000);setup();await go('numbing_mist',f);ok('Numbing Mist: Slow and Wither',f.st.slow===2&&f.st.wither===2);
setup();f.meter=50;await go('sleeping_draught',f);ok('Sleeping Draught: 40 off the turn meter',f.meter===10,f.meter);
setup();a.hp=500;await go('healing_draught',a);ok('Healing Draught: 120%',near(a.hp,560),a.hp);setup();await go('stoneskin',a);ok('Stoneskin: 90% shield',near(a.st.shield,45),a.st.shield);
setup();a.st.slow=3;ok('Smelling Salts can be given to the unhurt with a status',targets(u,'smelling_salts').includes(a));await go('smelling_salts',a);ok('and clears it',!(a.st.slow>0));
setup();await go('quickening',a);ok('Quickening: Haste and Quick',a.st.haste===2&&a.st.quick===2);
setup();await go('fire_tonic',a);P(a,5,3);const pl=a.attackId;const h1=f.hp;active=a;await act(a,pl,f);const d1=h1-f.hp;f.hp=1000;await act(a,pl,f);const d2=1000-f.hp;ok('Fire Tonic: 70% on one hit only',near(d1-d2,35),[d1,d2]);
setup();a.mana=10;await go('bright_draught',a);ok('Bright Draught: 7 mana, to another',a.mana===17&&!targets(u,'bright_draught').includes(u),a.mana);
// ---- over cover, past friends, through Silence
setup();P(a,5,3);HT[3][4]=6;ok('thrown over cover and friends',targets(u,'firebomb').includes(f));u.st.silence=2;ok('Silence does not stop him',!blockReason(u,'firebomb'),blockReason(u,'firebomb'));
// ---- vials
setup();n=await hurtBy('vial_ember');ok('Quick Vial: 1 AP, 40%, its own mana',near(n,19)&&AB.vial_ember.c===1&&AB.vial_ember.m===4,n);
// ---- Concentrate and Double Batch
setup();await go('concentrate');n=await hurtBy('firebomb');ok('Concentrate: 60% stronger, then gone',near(n,76)&&!(u.st.mx_strong>0),n);n=await hurtBy('firebomb');ok('the next is plain',near(n,48),n);
setup();await go('concentrate');await go('numbing_mist',f);ok('statuses last a turn longer',f.st.slow===3&&f.st.wither===3);setup();await go('concentrate');await go('stoneskin',a);ok('a shield too',near(a.st.shield,72),a.st.shield);
setup();P(g,7,3);P(a,6,4);await go('double_batch');ok('Double Batch: 7 hexes',aoeFootprint(u,LO.resolve(u,AB.firebomb),{x:6,y:3}).tiles.size===7);await go('firebomb',null,{x:6,y:3});{const e=[f,g,a].map(m=>1000-m.hp);ok('the center in full, the rest 60%, friends too',near(e[0],48)&&near(e[1],29)&&near(e[2],29)&&!(u.st.mx_wide>0),e)}
setup();P(a,3,4);const a2=make('squire','P',4,4,'Third');a.hp=a2.hp=500;await go('double_batch');await go('healing_draught',null,{x:3,y:4});ok('a wide heal: full and 60%',near(a.hp,560)&&near(a2.hp,536),[a.hp,a2.hp]);
setup();P(a,3,4);{const m=make('squire','P',4,4,'Third');await go('double_batch');await go('stoneskin',null,{x:3,y:4});ok('a wide shield: full and 60%',near(a.st.shield,45)&&near(m.st.shield,27),[a.st.shield,m.st.shield])}
setup();P(f,5,3);P(g,6,3);await go('double_batch');await go('thunderclap_flask',null,{x:5,y:3});ok('a wide Thunderclap throws outward',dist(g,{x:5,y:3})===2,[g.x,g.y]);
setup();await go('concentrate');await go('double_batch');ok('one replaces the other',!(u.st.mx_strong>0)&&u.st.mx_wide>0);await go('concentrate');ok('either way',u.st.mx_strong>0&&!(u.st.mx_wide>0));
setup();await go('concentrate');await go('vial_ember',f);ok('a vial does not use them up',u.st.mx_strong>0&&near(1000-f.hp,19));
// ---- Lingering Fumes
setup();await go('lingering_fumes');await go('firebomb',f);ok('Fumes: a cloud on the hex',rains.length===1&&rains[0].kind==='fumes'&&rains[0].tiles.has('6,3'));{const h=f.hp;NW.ground(f);ok('25% to who starts there',near(h-f.hp,12),h-f.hp);P(a,6,3);const k=a.hp;NW.ground(a);ok('friends too when it harms',k>a.hp)}
setup();await go('lingering_fumes');await go('binding_resin',f);f.st.root=0;NW.ground(f);const r1=f.st.root;f.st.root=0;NW.ground(f);ok('its status only once',r1===1&&!(f.st.root>0),[r1,f.st.root]);
setup();a.hp=500;await go('lingering_fumes');await go('healing_draught',a);{const h=a.hp;NW.ground(a);P(f,3,5);f.hp=500;NW.ground(f);ok('a mending cloud: allies only',near(a.hp-h,15)&&f.hp===500,[a.hp-h,f.hp])}
LO.fieldTick(rains,u);LO.fieldTick(rains,u);ok('gone after 2 turns',!rains.length,rains.length);
// ---- Revival Salts, the innate, Iron Stomach
setup();P(a,4,3);a.hp=0;onDeath(a,f);await summon(u,'revival_salts',4,3);ok('Revival Salts: back at a quarter',a.hp===250&&!a.dead,a.hp);
setup();u.pas=new Set(['practiced_mixer']);const m1=manaCost(u,'firebomb');await go('firebomb',f);ok('Practiced Mixer: 1 less for a different one',m1===8&&manaCost(u,'firebomb')===8&&manaCost(u,'stoneskin')===5,[m1,manaCost(u,'firebomb'),manaCost(u,'stoneskin')]);
{const v=LO.derive('alchemist',{},['iron_stomach']);ok('Iron Stomach bars Poison',(v.statusImmune||[]).includes('poison'))}
// ---- the swap
ok('the Bard is the Songweaver, tier 3; the old class is gone',C.bard.name==='Songweaver'&&C.bard.tier===3&&!C.songweaver&&C.alchemist.tier===2&&C.bard.ab.includes('crescendo')&&C.bard.ab.includes('siren_song'));
setup();{const w=make('bard','P',3,4,'Singer');active=w;w.verse=0;await act(w,'siren_song',f);ok('Siren Song charms and banks a verse',f.st.charm>0&&w.verse===1,[f.st.charm,w.verse]);active=u}
{const P=(id,mm)=>GAME_LOADOUT.manaCost(AB[id],{manaMax:mm,st:{}}),S=C.bard.ab.filter(a=>AB[a].m>0);
 const DEAR=['anthem','dirge','fickle_song','siren_song'];ok('every song costs its mana plus a share of max mana: 10% for the four strongest late, 5% for the rest',S.length===9&&S.every(a=>{const k=DEAR.includes(a)?10:5;return AB[a].mAdd===k&&[32,63].every(m=>P(a,m)===AB[a].m+Math.round(m*k/100))}),S.map(a=>[a,P(a,32),P(a,63)]));
 ok('no mana pool: the listed cost',P('siren_song',0)===AB.siren_song.m);
 ok('Play Us On stays free, and no other class pays a share',P('play_us_on',54)===0&&Object.keys(AB).every(a=>!AB[a].mAdd||S.includes(a)));
 const t=(u)=>GAME_CARD.build(AB.anthem,{id:'anthem',unit:u}).querySelector('.gc-cost').textContent,w=make('bard','P',3,4,'Singer');
 ok('the card shows the cost for the unit, or the cost and the share',t(w).includes(P('anthem',w.manaMax)+' MP')&&!t(w).includes('%')&&t(null).includes('10 MP + 10% of max'),[t(w),t(null)])}
ok('he wears her look, she keeps the Bard\'s',PORT.artKey('alchemist',true)==='songweaver'&&PORT.artKey('alchemist',false)==='songweaver_m'&&PORT.artKey('bard',false)==='bard');
{const c=GAME_CAMPAIGN.newGame({race:'human',primary:'squire',name:'Lead'}),s=c.state||c,q=JSON.parse(JSON.stringify(s.roster[0]));Object.assign(q,{id:'old1',name:'Old Singer',primary:'songweaver',secondary:'bard',comrade:undefined,gear:{},passives:['harmony'],passivesKnown:['harmony','resonance'],jp:{songweaver:50,bard:10},learned:{songweaver:['motif','lifesong','siren_song'],bard:['ballad','dirge']},unlocked:['squire','bard','songweaver']});
 const q2=JSON.parse(JSON.stringify(q));Object.assign(q2,{id:'old2',name:'Old Bard',primary:'bard',secondary:'songweaver'});s.roster.push(q,q2);const x=S.repair(s),R=(x.state||x).roster,o1=R.find(m=>m.id==='old1'),o2=R.find(m=>m.id==='old2');
 ok('an old Songweaver stays in the roster as the new one',!!o1&&o1.primary==='bard'&&!o1.secondary&&o1.unlocked.includes('bard')&&!o1.unlocked.includes('songweaver'),o1&&[o1.primary,o1.secondary,o1.unlocked]);
 ok('with the JP her skills cost, and her passive\'s',o1&&o1.jp.bard===50+10+110+400&&!o1.jp.songweaver&&o1.learned.bard.join()==='ballad,dirge,siren_song',o1&&o1.jp);ok('an old Bard keeps her skills',!!o2&&o2.primary==='bard'&&!o2.secondary&&o2.learned.bard.includes('dirge'),o2&&[o2.primary,o2.secondary])}
return o});
r.forEach(x=>console.log(x));
// ---- AI fights with real rules
await p.goto(url.replace('index.html','sim.html'));await p.waitForTimeout(1500);
const q=await p.evaluate(()=>{let s=5;Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const all=Object.keys(GAME_DATA.classes).filter(c=>GAME_DATA.classes[c].selectable!==false&&!GAME_DATA.classes[c].comrade),tel=SIM_API.freshTelemetry(all);let n=0;for(let i=0;i<40;i++){const x=()=>all[Math.floor(Math.random()*all.length)];const r=SIM_API.simulateBattle(['alchemist',x(),x()],[x(),x(),'alchemist'],tel);if(r.winner!=='Draw')n++}
 return{n,use:Object.fromEntries(Object.entries(tel.abStats).filter(([k,v])=>v.casts&&(GAME_DATA.abilities[k].mix||GAME_DATA.abilities[k].vial||GAME_DATA.classes.alchemist.ab.includes(k))).map(([k,v])=>[k,v.casts])),idle:Math.round(100*tel.classStats.alchemist.idleTurns/tel.classStats.alchemist.turns)}});
const ok=(n,c,i)=>{const l=(c?'PASS ':'FAIL ')+n+'  '+JSON.stringify(i);r.push(l);console.log(l)};
ok('AI fights end, and the AI mixes at least ten different flasks',q.n>=36&&Object.keys(q.use).length>=10,q);ok('no page errors',!errs.length,errs.slice(0,3));
const bad=r.filter(x=>x.startsWith('FAIL')).length;console.log(bad?bad+' FAILED':'ALL PASS');await b.close();process.exit(bad?1:0)})();
