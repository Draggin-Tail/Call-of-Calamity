// Line of fire (design/line_of_fire.md): terrain stops shots, bows and javelins arc, weapon skills follow the weapon,
// falling areas and melee do not care, the AI does not waste turns, and the screens warn first. Run with serve.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{Math.random=()=>0.99;const o=[],ok=(n,c,i)=>o.push((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));
const AB=GAME_DATA.abilities,LO=GAME_LOADOUT;
start();over=false;const FX0=window.FX;window.FX=undefined;
const gearOf=f=>Object.keys(GAME_DATA.gear).find(k=>GAME_DATA.gear[k].weapon&&GAME_DATA.gear[k].weapon.family===f);
const arm=(u,f)=>{u.wpn=LO.weaponOf(gearOf(f));u.attackId=LO.attackId(u.wpn)};
let u,t,far;
const setup=(f='bow',map={})=>{over=false;busy=false;for(const row of HT)row.fill(0);ROCKS.length=0;walls=[];traps=[];units.length=0;LOFM=Object.assign({heights:HT},map);
  u=mk(toBuild('squire'),'P',1,3);t=mk(toBuild('squire'),'E',4,3);far=mk(toBuild('squire'),'P',0,0);units.push(u,t,far);units.forEach(x=>{x.hp=x.max=1000;x.mana=x.manaMax=200});arm(u,f);active=u};
const R=a=>LO.resolve(u,AB[a]);
const stopped=(a)=>!!lofBlock(u,R(a),u,t.x,t.y);
const hit=a=>{const h=t.hp;resolveAct(u,a,t,undefined);return h-t.hp};
setup('bow');ok('flat ground: a clear shot',!stopped(u.attackId)&&hit(u.attackId)>0);
setup('bow');HT[3][2]=1;ok('a 1-level step does not stop a flat shot',LOF.need(1,3,4,3).peak===0);
for(const [f,arc] of [['bow',4],['javelin',1],['crossbow',0],['handxbow',0],['wand',0],['staff',0]]){setup(f);ok(f+' may arc '+arc,LO.shot(u,R(u.attackId))===arc,LO.shot(u,R(u.attackId)))}
setup('bow');HT[3][2]=HT[3][3]=4;ok('a bow arcs over a 4-level rise',!stopped(u.attackId)&&hit(u.attackId)>0);
setup('crossbow');HT[3][2]=HT[3][3]=2;ok('a crossbow cannot',stopped(u.attackId)&&hit(u.attackId)===0,LOF.need(1,3,4,3));
setup('bow');HT[3][2]=HT[3][3]=5;ok('a bow cannot clear a 5-level rise',stopped(u.attackId)&&hit(u.attackId)===0);
for(const f of ['sword','spear','polearm','instrument']){setup(f);HT[3][2]=6;ok(f+' is not a shot',LO.shot(u,R(u.attackId))===null)}
const tree={rocks:[[2,3],[3,3]],props:{'2,3':'t','3,3':'t'}};
setup('crossbow',tree);ok('trees stop a bolt, and are named',stopped(u.attackId)&&lofBlock(u,R(u.attackId),u,4,3).name==='a tree',lofBlock(u,R(u.attackId),u,4,3));
setup('crossbow',{rocks:[[2,3],[3,3]],props:{'2,3':'w','3,3':'l'}});ok('water and lava do not',!stopped(u.attackId));
setup('crossbow',{edgeWalls:[[2,3,3,3]]});ok('an inner wall stops a bolt',stopped(u.attackId));
setup('bow',{edgeWalls:[[2,3,3,3]]});ok('a bow lobs over an inner wall',!stopped(u.attackId));
// weapon skills follow the weapon in hand
for(const a of ['slash','rampart_strike','execute','crushing']){setup('bow');HT[3][2]=HT[3][3]=5;ok(a+' with a bow is stopped',hit(a)===0);setup('bow');ok(a+' with a bow lands on open ground',hit(a)>0)}
setup('sword');ok('a sword strike is never a shot',LO.shot(u,R('slash'))===null);
setup('bow');HT[3][2]=HT[3][3]=5;ok('Rapid Fire is stopped',hit('rapid_fire')===0);
setup('crossbow');u.x=1;t.x=4;{const behind=mk(toBuild('squire'),'E',5,3);behind.hp=behind.max=1000;units.push(behind);HT[3][3]=4;const fp=aoeFootprint(u,R('pierce_shot'),{x:4,y:3});
  ok('a piercing line stops at the rise',fp.tiles.has('2,3')&&!fp.hit.has('4,3')&&!fp.hit.has('5,3'),[...fp.tiles])}
setup('crossbow');HT[3][2]=HT[3][3]=5;ok('an explosive bolt that cannot get there hits nothing',aoeFootprint(u,R('explosive'),{x:4,y:3}).hit.size===0);
setup('bow');HT[3][2]=HT[3][3]=5;ok('Volley falls from above',LO.shot(u,R('volley'))===null&&aoeFootprint(u,R('volley'),{x:4,y:3}).hit.has('4,3'));
ok('Arrow Storm and Covering Fire too',LO.shot(u,R('arrow_storm'))===null&&LO.shot(u,R('covering_fire'))===null);
// spells and thrown things
for(const a of ['fire','spark','frost','radiant_bolt']){setup('wand');HT[3][2]=HT[3][3]=2;ok(a+' flies flat',LO.shot(u,R(a))===0&&hit(a)===0)}
for(const a of ['smite','mind_spike','meteor','curse','shield_charge','blink_strike'])ok(a+' needs no path',LO.shot(u,LO.resolve(u,AB[a]))===null);
ok('thrown things arc 1',LO.shot(u,R('stone_toss'))===1&&LO.shot(u,R('throwing_knives'))===1);
// height both ways: a crossbow well back on a ledge cannot shoot down, at the lip it can
setup('crossbow');for(const x of [0,1,2,3])HT[3][x]=4;t.x=5;ok('deep on a ledge, the ledge is in the way',stopped(u.attackId));
u.x=3;ok('at the lip it is not',!stopped(u.attackId));
// no counter through a wall
setup('crossbow');arm(t,'crossbow');t.st={};HT[3][2]=HT[3][3]=5;{const h=u.hp;riposte(t,u);ok('no strike back through a rise',u.hp===h)}
// the AI: a stopped shot is not taken, it moves for a clear one
setup('crossbow');u.x=1;t.x=5;u.job='squire';u.ab=[u.attackId];u.ai=true;HT[3][3]=5;
{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;const h=t.hp,at0=[u.x,u.y];ok('the AI starts with no shot',stopped(u.attackId));await aiStep(u);
  ok('the AI moves to where it has one',(u.x!==at0[0]||u.y!==at0[1])&&!stopped(u.attackId)&&t.hp===h,[u.x,u.y,t.hp])}
// the screens warn first, and Confirm still works
setup('crossbow');HT[3][2]=HT[3][3]=5;arm(u,'crossbow');u.ab=[u.attackId];mode=u.attackId;preview={unit:t};render();
ok('the panel shows 0 and what stops it',/Blocked by high ground/.test(document.getElementById('cards').textContent),document.getElementById('cards').textContent.slice(0,200));
ok('the hint says confirming does nothing',/will do nothing/.test(document.getElementById('hint').textContent),document.getElementById('hint').textContent);
preview=null;render();
ok('the target list says so before a target is picked',/Blocked by high ground/.test(document.getElementById('cards').textContent));
preview={unit:t};window.FX=FX0;render();{const h=t.hp;await confirmAct();await new Promise(s=>setTimeout(s,1500));ok('a confirmed blocked shot does nothing',t.hp===h&&!mode,[t.hp,h,mode])}
// every area skill can be aimed at any tile in range: empty ground, water or an obstacle
for(const [what,map] of [['empty ground',{}],['a tree',{rocks:[[4,3]],props:{'4,3':'t'}}],['water',{rocks:[[4,3]],props:{'4,3':'w'}}]]){const no=[];
  for(const id in AB){const A=AB[id];if(!A.area||!['dmg','heal','debuff','buff'].includes(A.k)||A.self||A.corpse||A.riftAim)continue;
    setup('bow',map);if(map.rocks)ROCKS.push('4,3');t.x=7;t.y=7;PREV=null;preview=null;mode=id;const d=LO.resolve(u,A);if(!inRange(u,aimSpec(d),4,3))u.x=4-(d.minR||1);await tap(4,3);if(!preview||preview.x!==4)no.push(id)}
  ok('every area skill aims at '+what,!no.length,no)}

// units in the way: u at (1,3), a body at (2,3), the target at (4,3)
let m;const mid=(team,x=2)=>{m=mk(toBuild('squire'),team,x,3);m.hp=m.max=1000;m.n=team==='P'?'Ally':'Other';units.push(m);return m};
const shoot=a=>{const h=t.hp,g=m.hp;resolveAct(u,a,t,undefined);return[h-t.hp,g-m.hp]};
for(const team of ['P','E']){setup('crossbow');mid(team);const [a,c]=shoot(u.attackId);ok('a bolt is taken by the '+(team==='P'?'ally':'foe')+' in the way',a===0&&c>0,[a,c])}
for(const [f,a] of [['wand','fire'],['crossbow','slash'],['staff',null]]){setup(f);mid('P');const [x,y]=shoot(a||u.attackId);ok((a||f)+' hits who is in the way',x===0&&y>0,[x,y])}
for(const f of ['bow','javelin']){setup(f);mid('P');if(f==='javelin')t.x=4;const [x,y]=shoot(u.attackId);ok('a '+f+' arcs over a head on level ground',x>0&&y===0,[x,y])}
setup('bow');mid('P');HT[3][2]=4;{const [x,y]=shoot(u.attackId);ok('not over someone standing high',x===0&&y>0,[x,y,LOF.need(1,3,4,3,{max:4,body:lofBody(u)})])}
setup('crossbow');for(const x of [0,1])HT[3][x]=3;mid('P');{const [x,y]=shoot(u.attackId);ok('from high ground a bolt goes over their head',x>0&&y===0,[x,y])}
setup('crossbow');mid('P');HT[3][3]=5;{const [x,y]=shoot(u.attackId);ok('someone before a wall takes it',x===0&&y>0,[x,y])}
setup('crossbow');mid('P',3);HT[3][2]=5;{const [x,y]=shoot(u.attackId);ok('someone behind a wall does not',x===0&&y===0,[x,y])}
setup('crossbow');mid('E');m.st.vanish=2;{const [x,y]=shoot(u.attackId);ok('a hidden foe gets in nobody’s way',x>0&&y===0,[x,y])}
setup('crossbow');mid('P');{const [x,y]=shoot('rapid_fire');ok('every Rapid Fire shot is taken',x===0&&y>0,[x,y])}
setup('crossbow');mid('P');ok('a piercing line goes through bodies',aoeFootprint(u,R('pierce_shot'),{x:4,y:3}).hit.has('4,3'));
setup('crossbow');mid('P');{const fp=aoeFootprint(u,R('explosive'),{x:4,y:3});ok('an explosive bolt goes off on who is in the way',fp.hit.has('2,3')&&!fp.hit.has('4,3'),[...fp.hit])}
setup('bow');mid('P');ok('Volley still lands on the target',aoeFootprint(u,R('volley'),{x:4,y:3}).hit.has('4,3'));
setup('crossbow');mid('P');arm(t,'crossbow');t.st={};{const g=m.hp,h=u.hp;riposte(t,u);ok('no strike back through a body',u.hp===h&&m.hp===g)}
setup('crossbow');mid('P');u.ab=[u.attackId];u.ai=true;{const g=m.hp;GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;for(let i=0;i<4;i++)await aiStep(u);ok('the AI never shoots its own side',m.hp===g,[g,m.hp,u.x,u.y])}
setup('crossbow');mid('P');u.ab=[u.attackId];mode=u.attackId;preview={unit:t};render();
{const c=document.getElementById('cards').textContent,h=document.getElementById('hint').textContent;ok('the panel names who takes it',/Ally/.test(c)&&/your own, in the way of/.test(c),c.slice(0,250));ok('the hint too',/Ally \(your own\) is in the way/.test(h),h)}
preview=null;render();ok('the target list says who is hit instead',/Hits Ally \(your own\) instead/.test(document.getElementById('cards').textContent));
preview={unit:t};render();{const h=t.hp,g=m.hp;await confirmAct();await new Promise(s=>setTimeout(s,1500));ok('confirming hits the one in the way',t.hp===h&&m.hp<g,[t.hp,m.hp,mode])}
// every map loads and can be asked
let n=0,bad=[];for(const k in GAME_DATA.maps){try{setMap(k);LOF.need(0,0,W-1,H-1);n++}catch(e){bad.push(k+' '+e.message)}}ok('every map answers ('+n+')',!bad.length,bad.slice(0,3));
over=true;return o});
console.log(r.join('\n'));console.log(errs.length?'FAIL page errors '+errs.slice(0,3):'PASS no page errors');const f=r.filter(l=>l.startsWith('FAIL')).length+(errs.length?1:0);console.log(f?f+' FAILED':'ALL PASS');await b.close();process.exit(f?1:0)})();
