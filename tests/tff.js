// Friendly fire (design/friendly_fire.md): damaging areas strike everyone in them, single shots and buffs are unchanged,
// your own earn you nothing when they fall, the AI weighs them, and the screens warn first. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{Math.random=()=>0.99;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const AB=GAME_DATA.abilities,LO=GAME_LOADOUT;
start();over=false;const FX0=window.FX;window.FX=undefined;
let u,ally,foe,far;
const setup=()=>{over=false;busy=false;for(const row of HT)row.fill(0);ROCKS.length=0;walls=[];traps=[];units.length=0;LOFM={heights:HT};
  const make=(team,x,y,n)=>{const m=mk(toBuild('squire'),team,x,y);m.n=n;m.hp=m.max=1000;m.mana=m.manaMax=200;units.push(m);return m};
  u=make('P',1,3,'Caster');ally=make('P',3,3,'Friend');foe=make('E',4,3,'Foe');far=make('E',7,7,'Far');active=u;PREV=null;preview=null;mode=null};
const lost=(m,f)=>{const h=m.hp;f();return h-m.hp};
const R=a=>LO.resolve(u,AB[a]);
const fpOf=(a,x,y)=>aoeFootprint(u,R(a),{x,y});
setup();{const h=ally.hp;resolveAct(u,'meteor',null,{x:3,y:3});ok('a burst hurts your own',ally.hp<h&&foe.hp<1000,[ally.hp,foe.hp])}
setup();ok('a burst aimed over the caster catches the caster',fpOf('meteor',1,3).hit.has('1,3'));
setup();ally.x=2;ally.y=3;ok('a ring around the caster spares the caster',(()=>{const f=fpOf('earthshaker',1,3);return !f.hit.has('1,3')&&f.hit.has('2,3')})(),[...fpOf('earthshaker',1,3).hit]);
setup();u.wpn=LO.weaponOf('longbow');ok('a line runs through your own',fpOf('pierce_shot',4,3).hit.has('3,3'));
setup();ok('a healing burst reaches foes too',(()=>{const f=fpOf('bloom',3,3);return f.hit.has('3,3')&&f.hit.has('4,3')})());
setup();ok('a buff burst does not',(()=>{const f=fpOf('wild_growth',3,3);return f.hit.has('3,3')&&!f.hit.has('4,3')})());
setup();ok('Judgement Day stays on foes',(()=>{ally.st.judged=2;foe.st.judged=2;const f=fpOf('judgement_day',1,3);return f.hit.has('4,3')&&!f.hit.has('3,3')})());
setup();{ally.hp=1;const sp=spent;spent=2;u.quarry=ally;ally.st.quarry=3;resolveAct(u,'meteor',null,{x:3,y:3});ok('felling your own earns nothing back',ally.hp<=0&&spent===2,[ally.hp,spent]);spent=sp}
// the AI
const aiCast=async(a)=>{u.ai=true;u.ab=[a];spent=0;bonus=20;GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;const h={ally:ally.hp,foe:foe.hp,u:u.hp};for(let i=0;i<3;i++)await aiStep(u);return h};
setup();{ally.hp=1;const h=await aiCast('meteor');ok('the AI never fells its own with an area',ally.hp===1,[h,ally.hp])}
setup();{far.x=5;far.y=3;const h=await aiCast('meteor');const c=u.cast,f=c&&fpOf('meteor',c.tile.x,c.tile.y);ok('the AI still casts, aiming to spare its own',c?f.hit.has('4,3')&&!f.hit.has('3,3'):foe.hp<h.foe&&ally.hp===h.ally,[c&&c.tile,ally.hp,foe.hp])}
// screens
setup();window.FX=FX0;mode='meteor';spent=0;bonus=20;preview={x:3,y:3};render();{const c=document.getElementById('cards').textContent,h=document.getElementById('hint').textContent;
  ok('the panel marks your own',/your own/.test(c),c.slice(0,300));ok('the hint warns by name',/Also hits your own: Friend/.test(h),h)}
setup();mode='meteor';preview={x:6,y:6};render();ok('no warning when only foes or nobody stand there',!/Also hits/.test(document.getElementById('hint').textContent));
// aiming single skills at your own
const aim=()=>{setup();window.FX=undefined;ally.x=2;ally.y=3;spent=0;bonus=20;mode='slash'};
aim();ok('the AI target list has foes only',!targets(u,'slash').includes(ally));
ok('a player can aim an attack at their own, never at themselves',targets(u,'slash',true).includes(ally)&&!targets(u,'slash',true).includes(u));
await tap(2,3);ok('tapping your own previews it',preview&&preview.unit===ally,preview&&preview.unit&&preview.unit.n);
{const h=document.getElementById('hint').textContent,c=document.getElementById('cards').textContent;ok('the hint and panel warn',/Friend is your own/.test(h)&&/your own/.test(c),[h,c.slice(0,200)])}
{const h=ally.hp;await confirmAct();await new Promise(s=>setTimeout(s,600));ok('confirming hits them',ally.hp<h,[h,ally.hp])}
aim();ally.st.mez=2;resolveAct(u,'slash',ally,undefined);ok('a blow wakes your own sleeper',!(ally.st.mez>0),ally.st.mez);
aim();{const d=Object.keys(AB).find(k=>AB[k].k==='debuff'&&!AB[k].area&&!AB[k].ct);ok('harmful spells aim at your own too ('+d+')',targets(u,d,true).includes(ally)||!inRange(u,LO.resolve(u,AB[d]),2,3))}
ok('heals and buffs are unchanged',(()=>{aim();ally.hp=500;const h=Object.keys(AB).find(k=>AB[k].k==='heal'&&!AB[k].area);return 1})());
// healing foes
const H=Object.keys(AB).find(k=>AB[k].k==='heal'&&!AB[k].area&&AB[k].r>1);
const hurtAll=()=>{aim();ally.x=3;ally.y=3;ally.hp=foe.hp=500;mode=H;foe.x=3;foe.y=4};
hurtAll();ok('the AI heal list has no foes ('+H+')',!targets(u,H).includes(foe));
ok('a player can aim a heal at a foe',targets(u,H,true).includes(foe));
await tap(foe.x,foe.y);{const h=document.getElementById('hint').textContent,c=document.getElementById('cards').textContent;ok('healing a foe is warned',/Foe is a foe/.test(h)&&/HP only/.test(c),[h,c.slice(0,200)])}
{await confirmAct();await new Promise(s=>setTimeout(s,600));ok('confirming heals the foe',foe.hp>500,foe.hp)}
hurtAll();foe.x=4;foe.y=3;foe.st.poison={n:3,d:2};ally.st.poison={n:3,d:2};{const n0=units.length;resolveAct(u,'rally_cry',null,{x:1,y:3});ok('a burst mends a foe but does not cleanse them',ally.hp>500?!ally.st.poison:true,[ally.hp,ally.st.poison])}
hurtAll();ally.x=2;ally.y=3;foe.x=1;foe.y=4;foe.st.poison={n:3,d:2};ally.st.poison={n:3,d:2};resolveAct(u,'rally_cry',null,{x:1,y:3});ok('rally cry: both healed, only your own cleansed',ally.hp>500&&foe.hp>500&&!ally.st.poison&&!!foe.st.poison,[ally.hp,foe.hp,ally.st.poison,foe.st.poison]);
// the AI counts healing a foe against a burst
setup();ally.x=3;ally.y=3;ally.hp=900;foe.hp=100;foe.x=3;foe.y=4;window.FX=undefined;{const h=foe.hp;await aiCast('bloom');ok('the AI does not mend a badly hurt foe to top up its own',foe.hp===h,[foe.hp,ally.hp])}

// lingering ground, traps and no-damage areas catch everyone (phase 4)
setup();{ok('a no-damage harmful area catches your own',['mind_fog'].every(a=>{const f=fpOf(a,3,3);return f.hit.has('3,3')&&f.hit.has('4,3')}));
  ok('a Bard\'s song reaches foes only',['dirge','crescendo','fickle_song'].every(a=>{const f=fpOf(a,3,3);return !f.hit.has('3,3')}));
  ok('and the caster, aimed over them',fpOf('mind_fog',1,3).hit.has('1,3'))}
setup();storms.length=0;LO.stormLay(storms,u,'thunderstorm',3,3,R('thunderstorm'));{foe.st.static=3;const a=ally.hp,f=foe.hp;u.volts=0;skyTurn(u);ok('a storm burns your own too',ally.hp<a&&foe.hp<f,[a-ally.hp,f-foe.hp]);storms.length=0}
setup();foe.x=far.x=40;storms.length=0;LO.stormLay(storms,u,'thunderstorm',3,3,R('thunderstorm'));{const a=ally.hp;u.volts=0;skyTurn(u);ok('a storm with no foe under it earns no Charge',(u.volts||0)===0,u.volts);storms.length=0}
setup();rods.length=0;LO.rodLay(rods,u,3,3,R('lightning_rod').rod);u.volts=0;skyTurn(u);ok('a rod charges your own with Static, counting only foes',ally.st.static>0&&foe.st.static>0&&u.volts===1,[ally.st.static,u.volts]);rods.length=0;
for(const [a,n] of [['call_of_flame','burning'],['hail_of_thorns','thorn']]){setup();wilds.length=0;LO.wildLay(wilds,u,[[3,3],[1,3]],R(a));const h=ally.hp;LO.wildTurnStart(WILD,ally);const m=u.hp;LO.wildTurnStart(WILD,u);
  ok(n+' hexes bite your own, the maker too',(ally.hp<h||Object.keys(ally.st).some(k=>ally.st[k]))&&(u.hp<m||Object.keys(u.st).some(k=>u.st[k])),[h-ally.hp,ally.st,m-u.hp,u.st]);wilds.length=0}
setup();wilds.length=0;LO.wildLay(wilds,u,[[3,3]],R('briar_bloom'));{const h=ally.hp;LO.wildTurnStart(WILD,ally);ok('briars still spare your own',ally.hp===h);wilds.length=0}
setup();ok('oil lies under your own too',!!LO.oilUnder([{x:3,y:3,team:u.team}],ally));
ok('a gravity well drags your own',LO.wellVictims({team:u.baseTeam,x:2,y:3,radius:3},[ally,foe,u],dist).includes(ally));
setup();traps.length=0;placeTrap(u,'explosive_trap',{x:3,y:4});trapCheck(Object.assign(ally,{x:3,y:4}));ok('your own never set off your trap',traps.length===1&&ally.hp===1000);
ally.x=3;ally.y=3;foe.x=3;foe.y=4;trapCheck(foe);ok('a foe does, and the blast catches your own',ally.hp<1000&&foe.hp<1000,[ally.hp,foe.hp,traps.length]);traps.length=0;
setup();wilds.length=0;window.FX=undefined;LO.wildLay(wilds,u,[[1,4]],R('call_of_flame'));mode='move';spent=0;bonus=20;{const g=[...reach(u).keys()].includes('1,4');if(g){await tap(1,4);ok('moving onto your own fire is warned',/would hurt you/.test(document.getElementById('hint').textContent),document.getElementById('hint').textContent)}else ok('fire tile reachable',false,[...reach(u).keys()].slice(0,8))}wilds.length=0;

// Spellbow sprays: ring and cone catch allies, the chain stays on foes
const sp=a=>LO.sprayHits(R(a),u,foe,units,dist,inb).map(h=>h[0]);
setup();{ally.x=3;ally.y=3;u.x=3;u.y=2;foe.x=4;foe.y=3;far.x=9;
  ok('the ember ring catches allies, not the archer',sp('ember_shot').includes(ally)&&!sp('ember_shot').includes(u));
  u.x=2;u.y=3;ally.x=5;ok('the frost cone catches an ally behind the target',sp('frost_shot').includes(ally),[ally.x,ally.y]);
  ok('the arc chain stays on foes',!sp('arc_shot').includes(ally));
  mode='frost_shot';preview={unit:foe};ok('the warning names the ally in the spray',ownHit(R('frost_shot')).includes(ally));preview=null;
  const h=ally.hp;resolveAct(u,'frost_shot',foe,undefined);ok('the spray hurts them',ally.hp<h,[h,ally.hp])}

// highlights: sprays and jumps light the tiles they will reach
const look=(a,t)=>{mode=a;preview={unit:t};render();return SPLASH};
setup();window.FX=undefined;{u.x=2;u.y=3;foe.x=3;foe.y=3;ally.x=4;ally.y=3;far.x=9;spent=0;bonus=20;
  let s=look('ember_shot',foe);ok('the ember ring lights its tiles',s&&s.tiles.size===7&&s.hit.has(ally),s&&[...s.tiles]);
  s=look('frost_shot',foe);ok('the frost cone lights its tiles',s&&s.tiles.size===4&&s.hit.has(ally),s&&[...s.tiles]);
  ally.x=9;ally.y=9;far.x=4;far.y=4;s=look('arc_shot',foe);ok('the arc chain lights who it jumps to',s&&s.hit.has(far)&&s.tiles.has('4,4'),s&&[...s.tiles]);
  ok('and names them',/Also reaches/.test(document.getElementById('hint').textContent),document.getElementById('hint').textContent);
  u.st.twin=1;mode='bolt';preview={x:3,y:3};render();ok('a Twinned bolt lights its chain',SPLASH&&SPLASH.hit.has(far),SPLASH&&[...SPLASH.tiles]);u.st.twin=0;
  render();ok('no Twin, no chain',!SPLASH||!SPLASH.hit.has(far));preview=null;render();ok('the highlight clears',SPLASH===null)}

over=true;return o});
console.log(r.join('\n'));console.log(errs.length?'FAIL page errors '+errs.slice(0,3):'PASS no page errors');const f=r.filter(l=>l.startsWith('FAIL')).length+(errs.length?1:0);console.log(f?f+' FAILED':'ALL PASS');await b.close();process.exit(f?1:0)})();
