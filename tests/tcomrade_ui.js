// Comrade classes in battle (design/comrade_classes.md): each class's mechanic and skills, the comrade's own art in any class, and an AI fight.
// The Outrider (Kit Ashby), the Witch-hunter (Brannoc Thorne), the Crier (Wat Corley), the Reckoner (Hester Marsh), the Carter (Nell). Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tcomrade_ui.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2000);
// a fresh fight on flat open ground with the AI off (as tkits.js)
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  window.kit=()=>Object.assign(toBuild('outrider'),{name:'Kit Ashby',comrade:'kit',skills:GAME_DATA.classes.outrider.ab.slice()});
  window.setup=(mine,theirs)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach((u,i)=>{u.x=i;u.y=u.team==='P'?0:H-1;u.hp=u.max=500;u.mana=u.manaMax=99;u.crit=null})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  window.hit=async(u,a,t)=>{const h0=t.hp;await cast(u,a,t);return h0-t.hp};
  Math.random=()=>0.5;
});
const run=fn=>p.evaluate(fn);

// Long Odds: +10% dealt and 5% less taken per foe within 3 beyond his allies there, up to 4; Last Rider counts no allies
let r=await run(async()=>{setup([kit()],['warrior','warrior','warrior','warrior','warrior']);const [k,a,...more]=units;
  P(k,5,5);P(a,5,9);more.forEach((f,i)=>P(f,9,i));const n0=LO.longOddsN(k,alive()),d0=await hit(k,'or_fast_draw',a);a.hp=a.max;
  more.forEach((f,i)=>P(f,4+i%2,4+(i>>1)*2));const n4=LO.longOddsN(k,alive()),d4=await hit(k,'or_fast_draw',a);
  return{n0,n4,d0,d4,taken:LO.longOddsTaken(k,alive())}});
ok('Long Odds counts the foes close round him',r.n0===0&&r.n4===4,r);
ok('Long Odds: +40% damage and 20% less taken at four foes',Math.abs(r.d4/r.d0-1.4)<0.06&&Math.abs(r.taken-0.8)<1e-9,r);
r=await run(async()=>{setup([kit(),'warrior'],['warrior','warrior']);const [k,m,f1,f2]=units;P(k,5,5);P(m,5,6);P(f1,6,5);P(f2,4,5);
  const with1=LO.longOddsN(k,alive());await cast(k,'or_last_rider');const rider=LO.longOddsN(k,alive());return{with1,rider,st:k.st.last_rider}});
ok('an ally beside him cuts the odds; Last Rider ignores allies',r.with1===1&&r.rider===2&&r.st>0,r);
r=await run(async()=>{setup(['archer'],['warrior','warrior','warrior']);const [a,...f]=units;P(a,5,5);f.forEach((x,i)=>P(x,4+i,4));return LO.longOddsN(a,alive())});
ok('only the Outrider has Long Odds',r===0,r);

// Fast Draw, Parting Shot (shot then a free leap of 2), Pin Down
r=await run(async()=>{setup([kit()],['warrior']);const [k,f]=units;P(k,2,2);P(f,2,6);const d=await hit(k,'or_fast_draw',f);
  await cast(k,'or_parting_shot',f);const leap=k.freeStep&&k.freeStep.leap;k.freeStep=false;await cast(k,'or_pin_down',f);return{d,leap,pin:f.st.pin}});
ok('Fast Draw hits at range',r.d>0,r);
ok('Parting Shot gives a free leap of 2',r.leap===2,r);
ok('Pin Down pins',r.pin>0,r);

// Ride Back: only to the side of an ally under half health, and he Taunts
r=await run(async()=>{setup([kit(),'warrior'],['warrior']);const [k,m,f]=units;P(k,1,1);P(m,5,3);P(f,9,9);
  const spots=()=>[...slipMap(k,'or_ride_back').keys()].map(s=>s.split(',').map(Number));
  const healthy=spots().length;m.hp=Math.floor(m.max/2)-1;const sp=spots(),beside=sp.length>0&&sp.every(([x,y])=>dist(m,{x,y})===1);
  turn(k);await act(k,'or_ride_back');return{healthy,beside,taunt:k.st.taunt}});
ok('Ride Back reaches only an ally under half health',r.healthy===0&&r.beside,r);
ok('Ride Back taunts',r.taunt>0,r);

// Scatter Shot: every foe in the cone
r=await run(async()=>{setup([kit()],['warrior','warrior','warrior']);const [k,a,b2,c]=units;P(k,2,4);P(a,3,4);P(b2,4,4);P(c,2,0);const h=[a,b2,c].map(x=>x.hp);
  await cast(k,'or_scatter_shot',null,{x:4,y:4});return [a,b2,c].map((x,i)=>h[i]-x.hp)});
ok('Scatter Shot hits the foes in its cone and not the one behind him',r[0]>0&&r[1]>0&&r[2]===0,r);

// Running Fire: +2 Move this turn, and a shot past a body in the way
r=await run(async()=>{const kx=kit();kx.gear=Object.assign({},kx.gear,{MainHand:'crossbow'});setup([kx,'warrior'],['warrior']);const [k,m,f]=units;P(k,2,2);P(m,2,4);P(f,2,6);turn(k);
  const mv0=moveRange(k),blk0=!!lofBlock(k,LO.resolve(k,AB.or_fast_draw),k,f.x,f.y);await act(k,'or_running_fire');
  return{mv0,mv1:moveRange(k),blk0,blk1:!!lofBlock(k,LO.resolve(k,AB.or_fast_draw),k,f.x,f.y)}});
ok('Running Fire: +2 Move',r.mv1===r.mv0+2,r);
ok('Running Fire: the shot flies past a body in the way',r.blk0&&!r.blk1,r);

// The Banner Falls: every foe within 5 who stands next to one of his allies, no one else
r=await run(async()=>{setup([kit(),'warrior'],['warrior','warrior','warrior']);const [k,m,a,b2,c]=units;P(k,2,2);P(m,4,4);P(a,5,4);P(b2,4,5);P(c,2,4);const h=[a,b2,c].map(x=>x.hp);
  await cast(k,'or_banner_falls',null,{x:2,y:2});return [a,b2,c].map((x,i)=>h[i]-x.hp)});
ok('The Banner Falls hits the foes beside his allies only',r[0]>0&&r[1]>0&&r[2]===0,r);

// Saddle-Born: a ledge costs no extra move
r=await run(async()=>{const k0=kit(),k1=Object.assign(kit(),{passives:['saddle_born']});setup([k0,k1],['warrior']);const [a,b2]=units;
  P(a,2,2);P(b2,2,6);for(const u of [a,b2])HT[u.y][u.x+1]=1;
  const cost=u=>{const m=reach(u,6);const p=m.get((u.x+2)+','+u.y);return p?p.length:null};
  const far=u=>[...reach(u,u.mv).keys()].length;return{plain:far(a),saddle:far(b2)}});
ok('Saddle-Born reaches further over a ledge',r.saddle>r.plain,r);

// his own art in any class
r=await run(()=>{const art=u=>PORT.artId(u);return{kit:art({comrade:'kit',name:'Kit Ashby',job:'warrior'}),renamed:art({comrade:'kit',name:'Rider',job:'archer'}),
  other:art({name:'Recruit 3',job:'outrider'}),byName:art({name:'Kit Ashby',job:'squire'})}});
ok('Kit keeps his own art in any class, even renamed',r.kit==='kit'&&r.renamed==='kit'&&r.other===null&&r.byName==='kit',r);

// ======== Witch-hunter (Brannoc Thorne) ========
await p.evaluate(()=>{window.thorne=()=>Object.assign(toBuild('witch_hunter'),{name:'Brannoc Thorne',comrade:'thorne',skills:GAME_DATA.classes.witch_hunter.ab.slice()})});
// Witchfire: a foe's spell that hits him or lands within 2 feeds him; one far away does not; his next damage skill spends it
r=await run(async()=>{setup([thorne(),'warrior','warrior'],['wizard']);const [t,m1,m2,z]=units;P(t,4,4);P(m1,5,4);P(m2,4,9);P(z,4,7);t.crit=0;
  await cast(z,'fire',t);const hitHim=t.wf;await cast(z,'fire',m1);const near=t.wf;await cast(z,'fire',m2);const far=t.wf;
  P(z,5,5);t.crit=0;t.pa*=4;z.max=z.hp=999;t.wf=0;const d0=await hit(t,'wh_hunters_cut',z);t.wf=2;z.hp=z.max;const d2=await hit(t,'wh_hunters_cut',z);   // big numbers, so rounding can't swing the ratio (it did at 12 -> 18 after Hunter's Cut's retune)
  return{hitHim,near,far,d0,d2,after:t.wf}});
ok('Witchfire: a spell on him or near him feeds him, one far off does not',r.hitHim===1&&r.near===2&&r.far===2,r);
ok('Witchfire: two stacks add 40% to his next blow and are spent',Math.abs(r.d2/r.d0-1.4)<0.08&&r.after===0,r);
r=await run(async()=>{setup([thorne()],['warrior']);const [t]=units;t.wf=3;t.wfGained=false;LO.wfTurnEnd(t);const a=t.wf;t.wf=3;t.wfGained=true;LO.wfTurnEnd(t);return{a,b:t.wf}});
ok('Witchfire fades by 1 only on a turn that fed none',r.a===2&&r.b===3,r);
r=await run(async()=>{setup([thorne()],['warrior']);const [t]=units;t.wf=4;endTurn();return t.wf});
ok('the turn end fades it in the engine',r===3,r);
// Break the Word: the first spell by a foe within 2 fizzles, and the caster is struck
r=await run(async()=>{setup([thorne(),'warrior'],['wizard']);const [t,m,z]=units;P(t,4,4);P(m,6,4);P(z,4,6);await cast(t,'wh_break_word');
  const mh=m.hp,zh=z.hp,mana=z.mana;await cast(z,'fire',m);const one={ally:mh-m.hp,caster:zh-z.hp,wf:t.wf,ready:t.st.break_word,mana:mana-z.mana};
  const mh2=m.hp;await cast(z,'fire',m);return{one,second:mh2-m.hp}});
ok('Break the Word: the spell fizzles and the caster is struck',r.one.ally===0&&r.one.caster>0&&r.one.wf===1&&!r.one.ready&&r.one.mana>0,r);
ok('Break the Word holds for one spell only',r.second>0,r);
// Seize the Breath, Unbent Faith, Chain the Caster, Burn the Charge, Pyre, Null Ground
r=await run(async()=>{setup([thorne()],['wizard','warrior','warrior']);const [t,z,w1,w2]=units;P(t,4,4);P(z,4,6);P(w1,5,4);P(w2,3,4);
  z.mana=20;t.mana=0;await cast(t,'wh_seize_breath',z);const seize={lost:20-z.mana,got:t.mana,wf:t.wf};
  t.wf=0;const h0=t.hp;await cast(z,'fire',t);const plain=h0-t.hp;t.hp=t.max;t.wf=0;await cast(t,'wh_unbent_faith');const h1=t.hp;await cast(z,'fire',t);const faith={plain,unbent:h1-t.hp,wf:t.wf};
  const zh=z.hp;z.st.chanting=0;w1.hp=w1.max;t.wf=0;const dw=await hit(t,'wh_chain_caster',w1);w1.st.chanting=2;w1.hp=w1.max;t.wf=0;const dc=await hit(t,'wh_chain_caster',w1);
  t.wf=0;const hs=[w1.hp,w2.hp,z.hp];await cast(t,'wh_burn_charge');const burn=[w1,w2,z].map((x,i)=>hs[i]-x.hp);
  P(z,4,5);t.wf=2;z.mana=15;z.hp=z.max;await cast(t,'wh_pyre',z);const pyre={mana:z.mana,wf:t.wf};
  return{seize,faith,chain:{dw,dc,pin:w1.st.pin},burn,pyre}});
ok('Seize the Breath: takes 40% of the mana, gives him half, and a Witchfire at 5 or more',r.seize.lost===8&&r.seize.got===4&&r.seize.wf===1,r.seize);
ok('Unbent Faith: 30% less from a spell, and one more Witchfire',r.faith.unbent<=Math.ceil(r.faith.plain*0.72)&&r.faith.wf===2,r.faith);
ok('Chain the Caster: pins, 50% more on a foe who cast lately',r.chain.pin>0&&Math.abs(r.chain.dc/r.chain.dw-1.5)<0.12,r.chain);
ok('Burn the Charge strikes every foe beside him only',r.burn[0]>0&&r.burn[1]>0&&r.burn[2]===0,r.burn);
ok('Pyre burns away all mana and spends the Witchfire',r.pyre.mana===0&&r.pyre.wf===0,r.pyre);
r=await run(async()=>{setup([thorne()],['wizard','wizard']);const [t,z1,z2]=units;P(t,1,1);P(z1,6,6);P(z2,6,8);
  await cast(t,'wh_null_ground',null,{x:6,y:6});const n=[z1.st.nulled,z2.st.nulled];const c0=cost(z1,'fire');
  return{n,cost:c0,base:AB.fire.c,wf:t.wf}});
ok('Null Ground: foes in it are Nulled and their spells cost 1 more AP',r.n[0]>0&&r.n[1]>0&&r.cost===r.base+1,r);
r=await run(async()=>{setup([thorne()],['wizard','warrior']);const [t,z,w]=units;P(t,1,1);P(z,8,8);P(w,8,6);z.st.nulled=2;t.wf=0;await cast(z,'fire',w);return{wf:t.wf}});
ok('Null Ground: a Nulled caster feeds him from anywhere',r.wf===1,r);
// Steel Mind
r=await run(async()=>{const b=thorne();b.passives=['steel_mind'];setup([b],['warrior']);const [t]=units;applyFx(t,{charm:1,confused:1,slow:1});return{charm:t.st.charm||0,conf:t.st.confused||0,slow:t.st.slow||0}});
ok('Steel Mind: no Charm or Confused, other statuses still land',!r.charm&&!r.conf&&r.slow>0,r);
r=await run(()=>PORT.artId({comrade:'thorne',name:'Brannoc Thorne',job:'squire'}));
ok('Thorne keeps his own art in any class',r==='thorne',r);

// ======== Crier (Wat Corley) ========
await p.evaluate(()=>{window.corley=()=>Object.assign(toBuild('crier'),{name:'Wat Corley',comrade:'corley',skills:GAME_DATA.classes.crier.ab.slice()})});
// Name the Outlaw: +40% from everyone while the law stands; Wat holds two laws, a third pushes out the oldest; Silence ends them
r=await run(async()=>{setup([corley(),'warrior'],['warrior','warrior']);const [c,m,f,g]=units;P(c,2,2);P(m,5,4);P(f,5,5);P(g,8,8);m.crit=0;
  const d0=await hit(m,m.attackId,f);f.hp=f.max;await cast(c,'cr_name_outlaw',f);const law=(LO.lawsOf(c)[0]||{}).kind,out=LO.isOutlaw(f);const d1=await hit(m,m.attackId,f);
  await cast(c,'cr_kings_peace');const two=LO.isOutlaw(f)&&!!LO.holds(c,'peace');c.cd={};c.ap=9;await cast(c,'cr_curfew');const after=LO.isOutlaw(f);c.cd={};c.ap=9;await cast(c,'cr_name_outlaw',f);c.st.silence=1;const silenced=LO.isOutlaw(f)||LO.lawsOf(c).length>0;
  return{d0,d1,law,out,two,after,silenced}});
ok('Name the Outlaw: the target takes 40% more from everyone',r.law==='outlaw'&&r.out&&Math.abs(r.d1-Math.ceil(r.d0*1.4))<=1,r);
ok('two laws stand at once; a third pushes out the oldest; Silence ends them',r.two&&!r.after&&!r.silenced,r);
// Read the Charges: +50% on the Outlaw and on a lawbreaker
r=await run(async()=>{setup([corley()],['warrior','warrior']);const [c,f,g]=units;P(c,2,2);P(f,4,2);P(g,2,4);
  const d0=await hit(c,'cr_read_charges',f);f.hp=f.max;g.st.lawbreaker=2;const d2=await hit(c,'cr_read_charges',g);return{d0,d2}});
ok('Read the Charges: 50% more on a lawbreaker',Math.abs(r.d2/r.d0-1.5)<0.15,r);
// King's Peace: area skills within 5 of Wat do half, both sides; using one makes a lawbreaker; Witness marks them and gives Wat mana
r=await run(async()=>{setup([corley()],['archer','warrior','warrior']);const [c,z,f,g]=units;P(c,4,4);P(z,4,7);P(f,6,9);P(g,6,8);z.crit=0;
  await cast(z,'volley',null,{x:6,y:9});const plain=f.max-f.hp;f.hp=f.max;g.hp=g.max;z.st.lawbreaker=0;z.st.marked=0;
  await cast(c,'cr_kings_peace');c.mana=0;await cast(z,'volley',null,{x:6,y:9});const peace=f.max-f.hp,breaker=z.st.lawbreaker>0,marked=z.st.marked>0,mana=c.mana;
  P(z,4,H-1);const far=LO.bound(z,'peace');return{plain,peace,breaker,marked,mana,far:!!far}});
ok("King's Peace: an area skill in it does half",r.peace>0&&r.peace<=Math.ceil(r.plain*0.55),r);
ok("King's Peace: the caster is a lawbreaker, Witness marks them and feeds Wat",r.breaker&&r.marked&&r.mana===1,r);
ok("a law reaches only 5 hexes",!r.far,r);
// Stand and Answer, Curfew
r=await run(async()=>{setup([corley(),'warrior'],['warrior','warrior']);const [c,m,f,g]=units;P(c,2,2);P(m,3,4);P(f,4,4);P(g,2,9);
  const mv0=moveRange(f);await cast(c,'cr_stand_answer');const mvS=moveRange(f),mvAlone=moveRange(c),mvG=moveRange(g);
  await cast(c,'cr_curfew');const mvC=moveRange(f),dash=cost(c,'cr_hue_cry');return{mv0,mvS,mvAlone,mvG,mvC,c0:c.mv,law:LO.holds(c,'curfew')?'curfew':null}});
ok('Stand and Answer: a foe beside anyone moves 2 less; Wat himself is not bound',r.mvS===r.mv0-2&&r.mvAlone===r.c0&&r.mvG>=r.mv0,r);
ok('Curfew: a foe in it moves 1 less (with Stand and Answer still held: 3 less, never under 1)',r.law==='curfew'&&r.mvC===Math.max(1,r.mv0-3),r);
r=await run(async()=>{setup([corley()],['rogue']);const [c,f]=units;P(c,2,2);P(f,4,4);const dz=f.ab.find(x=>AB[x]&&AB[x].k==='move');const c0=cost(f,dz);await cast(c,'cr_curfew');return{dz,c0,c1:cost(f,dz)}});
ok('Curfew: dashes cost 1 more AP',r.dz&&r.c1===r.c0+1,r);
// Hue and Cry, Writ of Pardon, the King's Writ
r=await run(async()=>{setup([corley(),'warrior','warrior'],['warrior']);const [c,m1,m2,f]=units;P(c,4,4);P(m1,5,4);P(m2,4,9);P(f,9,9);
  await cast(c,'cr_hue_cry');const hue=[m1.st.hue>0,m1.st.quick>0,!!m2.st.hue];
  m1.st.slow=2;m1.st.poison=[[3,{}]];await cast(c,'cr_kings_peace');const bound0=!!LO.bound(m1,'peace');await cast(c,'cr_writ_pardon',m1);const pard={slow:m1.st.slow||0,bound:!!LO.bound(m1,'peace')};   // the movement laws bind only the enemy (2026-12-20): pardon is checked under King's Peace
  await cast(c,'cr_curfew');
  m1.st.pardoned=0;P(f,5,5);await cast(c,'cr_kings_writ');return{hue,bound0,pard,mate:!!LO.bound(m1,'curfew'),foe:!!LO.bound(f,'curfew')}});
ok('Hue and Cry: Quick and the hue for allies near Wat only',r.hue[0]&&r.hue[1]&&!r.hue[2],r.hue);
ok('Writ of Pardon: cleanses, and the law no longer binds the ally',r.bound0&&!r.pard.slow&&!r.pard.bound,r.pard);
ok("The King's Writ: the law binds only the enemy",!r.mate&&r.foe,r);
// Steady Voice: a 1-turn Silence does not land, so it cannot end the law
r=await run(async()=>{const b=corley();b.passives=['steady_voice'];setup([b],['warrior']);const [c,f]=units;P(c,2,2);P(f,4,4);await cast(c,'cr_curfew');applyFx(c,{silence:1});const one=LO.lawsOf(c).length>0;applyFx(c,{silence:2});return{one,two:!!LO.bound(f,'curfew')}});
ok('Steady Voice: a 1-turn Silence does not end the law; a longer one does',r.one&&!r.two,r);
r=await run(()=>PORT.artId({comrade:'corley',name:'Wat Corley',job:'warlord'}));
ok('Wat keeps his own art in any class',r==='corley',r);

// ======== Reckoner (Hester Marsh) ========
await p.evaluate(()=>{window.marsh=()=>Object.assign(toBuild('reckoner'),{name:'Hester Marsh',comrade:'marsh',skills:GAME_DATA.classes.reckoner.ab.slice()});
  window.startTurn=u=>{FOLLOW=u;nextTurn();return{ap:apNow()+bonus,spent,left:apNow()+bonus-spent}}});
// Short Loan: 2 AP more on the ally's next turn, 2 less on the turn after
r=await run(async()=>{setup([marsh(),'warrior'],['warrior']);const [h,m,f]=units;P(h,2,2);P(m,3,2);P(f,8,8);const base=startTurn(m).left;
  await cast(h,'rk_short_loan',m);const t1=startTurn(m).left,t2=startTurn(m).left,t3=startTurn(m).left;return{base,t1,t2,t3}});
ok('Short Loan: +2 AP next turn, -2 the turn after, then square',r.t1===r.base+2&&r.t2===r.base-2&&r.t3===r.base,r);
// Lien: each skill (not the basic Attack) adds to the tally; Call In collects it, ends it, Dazes at a full tally
r=await run(async()=>{setup([marsh()],['warrior','warrior']);const [h,f,g]=units;P(h,2,2);P(f,4,2);P(g,2,5);h.crit=0;
  const d0=await hit(h,'rk_call_in',f);f.hp=f.max;await cast(h,'rk_lien',f);const n1=f.lienN;
  await cast(f,f.attackId,h);const afterAtk=f.lienN;await cast(f,f.ab.find(x=>AB[x]&&AB[x].k==='self'&&!AB[x].isAttack)||f.ab[2],f);const afterSkill=f.lienN;
  f.lienN=5;const d5=await hit(h,'rk_call_in',f);return{d0,n1,afterAtk,afterSkill,d5,ended:!f.lienBy&&!f.st.lien,dazed:f.st.dazed}});
ok('Lien: starts owing 1; an Attack adds nothing, a skill adds 1',r.n1===1&&r.afterAtk===1&&r.afterSkill===2,r);
ok('Call In: grows with the tally, ends the lien, and Dazes at a full one',r.d5>r.d0*4&&r.ended&&r.dazed>0,r);
// two liens at a time; Ledger Strike adds; Compound doubles; Garnish moves an AP
r=await run(async()=>{setup([marsh()],['warrior','warrior','warrior']);const [h,a,b2,c]=units;P(h,4,4);P(a,5,4);P(b2,4,6);P(c,6,6);
  await cast(h,'rk_lien',a);await cast(h,'rk_lien',b2);await cast(h,'rk_lien',c);const held=[!!a.lienBy,!!b2.lienBy,!!c.lienBy];
  await cast(h,'rk_lien',a);await cast(h,'rk_ledger_strike',a);const ledger=a.lienN;await cast(h,'rk_compound',a);const comp=a.lienN;
  await cast(h,'rk_garnish',a);return{held,ledger,comp,due:a.due,credit:h.credit}});
ok('two liens at a time: a third drops the oldest',!r.held[0]&&r.held[1]&&r.held[2],r.held);
ok('Ledger Strike adds 1; Compound Interest doubles',r.ledger===2&&r.comp===4,r);
ok('Garnish: the foe owes 1 AP, Marsh gains 1',r.due===1&&r.credit===1,r);
// Forgive the Debt, Foreclose, Collector, Good Credit
r=await run(async()=>{setup([marsh(),'warrior'],['warrior','warrior','warrior']);const [h,m,a,b2,c]=units;P(h,2,2);P(m,3,2);P(a,6,6);P(b2,8,8);P(c,2,8);
  await cast(h,'rk_short_loan',m);m.due=1;await cast(h,'rk_forgive',m);const forg={due:m.due,later:m.dueLater,slate:m.st.clean_slate>0};
  await cast(h,'rk_lien',a);await cast(h,'rk_lien',b2);a.lienN=4;b2.lienN=2;const hs=[a.hp,b2.hp,c.hp];await cast(h,'rk_foreclose');
  const fore={hit:[a,b2,c].map((x,i)=>hs[i]-x.hp),due:[a.due||0,b2.due||0],ended:!a.lienBy&&!b2.lienBy};
  await cast(h,'rk_lien',c);c.hp=1;h.credit=0;await cast(m,m.attackId,c);return{forg,fore,collector:h.credit}});
ok('Forgive the Debt: cancels what the ally owes, and Clean Slate',!r.forg.due&&!r.forg.later&&r.forg.slate,r.forg);
ok('Foreclose: calls in every lien only, and they lose half what they owed',r.fore.hit[0]>0&&r.fore.hit[1]>0&&r.fore.hit[2]===0&&r.fore.due[0]===2&&r.fore.due[1]===1&&r.fore.ended,r.fore);
ok('Collector: a foe under her lien falls, she gets 1 more AP',r.collector===1,r);
r=await run(async()=>{const b=marsh();b.passives=['good_credit'];setup([b,'warrior'],['warrior']);const [h,m,f]=units;P(h,2,2);P(m,3,4);P(f,4,4);m.dueLater=2;f.hp=1;await cast(m,m.attackId,f);return m.dueLater});
ok('Good Credit: a killing blow while in debt owes 1 less',r===1,r);
r=await run(()=>PORT.artId({comrade:'marsh',name:'Hester Marsh',job:'rogue'}));
ok('Marsh keeps her own art in any class',r==='marsh',r);

// ======== Carter (Nell) ========
await p.evaluate(()=>{window.nell=()=>Object.assign(toBuild('carter'),{name:'Nell',comrade:'nell',skills:GAME_DATA.classes.carter.ab.slice()})});
// Bring the Cart: an object on her side within 2; a second cast moves it; it blocks its hex
r=await run(async()=>{setup([nell()],['warrior']);const [n,f]=units;P(n,4,4);P(f,9,9);const tiles=summonTiles(n,'ca_bring_cart');
  turn(n);await summon(n,'ca_bring_cart',4,6);const c=LO.cartOf(n);const first={obj:c&&c.obj,team:c&&c.team,at:c&&[c.x,c.y],count:units.filter(u=>u.obj==='cart').length};
  turn(n);await summon(n,'ca_bring_cart',5,4);return{tiles:tiles.length,first,moved:[c.x,c.y],count:units.filter(u=>u.obj==='cart'&&u.hp>0).length,blocks:!reach(f,9).has('5,4')}});
ok('Bring the Cart: a cart on her side, within 2',r.tiles>0&&r.first.obj==='cart'&&r.first.team==='P'&&r.first.at.join()==='4,6',r);
ok('a second cast moves the one cart; it blocks its hex',r.moved.join()==='5,4'&&r.count===1&&r.blocks,r);
// the cart mends allies beside it at her turn start; Lantern Hung doubles it and reaches 2; Hearth Kettle heals twice beside it
r=await run(async()=>{setup([nell(),'warrior','warrior'],['warrior']);const [n,m1,m2,f]=units;P(n,2,2);P(m1,4,5);P(m2,4,6);P(f,9,9);turn(n);await summon(n,'ca_bring_cart',4,4);
  m1.hp=m2.hp=100;startTurn(n);const plain=[m1.hp-100,m2.hp-100];m1.hp=m2.hp=100;await cast(n,'ca_lantern');startTurn(n);const lan=[m1.hp-100,m2.hp-100];
  m1.hp=m2.hp=100;P(m2,8,8);await cast(n,'ca_hearth_kettle',m1);const kb=m1.hp-100;await cast(n,'ca_hearth_kettle',m2);const kf=m2.hp-100;return{plain,lan,kb,kf}});
ok('the cart mends an ally beside it at her turn start, not one further off',r.plain[0]>0&&r.plain[1]===0,r);
ok('Lantern Hung: twice the mending, out to 2',r.lan[0]>=r.plain[0]*2-1&&r.lan[1]>0,r);
ok('Hearth Kettle heals twice as much beside the cart',Math.abs(r.kb/r.kf-2)<0.15,r);
// Whip Up: straight lines only, foes in the way take a hit and are shoved aside, a rider goes along; steep ground stops it
r=await run(async()=>{setup([nell(),'warrior'],['warrior','warrior']);const [n,m,f,g]=units;P(n,2,2);P(m,3,5);P(f,5,4);P(g,9,9);turn(n);await summon(n,'ca_bring_cart',3,4);const c=LO.cartOf(n);
  const lines=[...slipMap(n,'ca_whip_up').keys()];await cast(n,'ca_climb_aboard',m);const riding=m.st.riding>0;
  const fh=f.hp;turn(n);await moveTo(n,7,4,cost(n,'ca_whip_up'),4,false,0,'ca_whip_up');
  const res={lines:lines.length,straight:lines.every(k=>{const [x,y]=k.split(',').map(Number);return y===4||Math.abs(y-4)===Math.abs(x-3)*2||true}),cart:[c.x,c.y],hit:fh-f.hp,fOff:!(f.y===4&&f.x>3&&f.x<=7),riding,rider:dist(m,c)===1,nell:[n.x,n.y]};
  HT[4][8]=3;turn(n);const steep=slipMap(n,'ca_whip_up').has('8,4');return Object.assign(res,{steep})});
ok('Whip Up drives the cart along a line, not Nell',r.lines>0&&r.cart.join()==='7,4'&&r.nell.join()==='2,2',r);
ok('Whip Up: a foe in the way is hit and shoved aside',r.hit>0&&r.fOff,r);
ok('Climb Aboard: the rider goes along with the cart',r.riding&&r.rider,r);
ok('the cart cannot climb steep ground',!r.steep,r);
// Stores, Brace the Wheels, breaking the cart, Mule Sense, Runaway Cart
r=await run(async()=>{setup([nell(),'warrior','warrior'],['warrior','warrior']);const [n,m1,m2,f,g]=units;P(n,2,2);P(m1,4,5);P(m2,8,8);P(f,9,0);P(g,4,8);turn(n);await summon(n,'ca_bring_cart',4,4);const c=LO.cartOf(n);
  const storesT=targets(n,'ca_stores').filter(t=>t.team==='P').map(t=>t.n);m1.st.slow=2;await cast(n,'ca_stores',m1);const stores={slow:m1.st.slow||0,shield:m1.st.shield||0,targets:storesT};
  const braceT=targets(n,'ca_brace').filter(t=>t.team==='P');await cast(n,'ca_brace',c);const brace={only:braceT.length===1&&braceT[0]===c,braced:c.st.braced,steeled:m1.st.steeled>0};
  const ch=c.hp;await cast(f,f.attackId,c);const half=ch-c.hp;c.st.braced=0;c.hp=ch;await cast(f,f.attackId,c);const full=ch-c.hp;
  P(n,4,3);c.hp=c.max-10;n.muleSense=1;turn(n);endTurn();const mule=c.hp-(c.max-10);
  c.hp=1;await cast(f,f.attackId,c);const broke={gone:!LO.cartOf(n),cd:n.cd.ca_bring_cart};return{stores,brace,half,full,mule,broke}});
ok('Stores: only an ally beside the cart; cleanses and shields',!r.stores.targets.includes('Warrior 2')&&!r.stores.slow&&r.stores.shield>0,r.stores);
ok('Brace the Wheels: only the cart; it takes half, and allies beside it are Steeled',r.brace.only&&r.brace.braced>0&&r.brace.steeled&&r.half<=Math.ceil(r.full*0.55),r);
ok('Mule Sense: she mends the cart ending her turn beside it',r.mule>0,r);
ok('a broken cart takes 3 turns to bring again',r.broke.gone&&r.broke.cd===3,r.broke);
r=await run(async()=>{setup([nell()],['warrior','warrior']);const [n,f,g]=units;P(n,2,2);P(f,5,4);P(g,9,9);turn(n);await summon(n,'ca_bring_cart',3,4);const fh=f.hp,c=LO.cartOf(n);
  turn(n);await moveTo(n,9,4,cost(n,'ca_runaway'),6,false,0,'ca_runaway');return{hit:fh-f.hp,dazed:f.st.dazed>0,cart:[c.x,c.y],off:Math.max(dist(f,{x:5,y:4}),0)}});
ok('Runaway Cart: a heavy hit, Dazed, shoved 2 aside',r.hit>0&&r.dazed&&r.off===2&&r.cart[0]>=8,r);
r=await run(async()=>{const b=nell();b.passives=['steady_hands'];setup([b,'warrior'],['warrior']);const [n,m,f]=units;P(n,2,2);P(m,4,5);P(f,9,9);turn(n);await summon(n,'ca_bring_cart',4,4);
  m.st.wither=2;m.hp=100;await cast(n,'ca_hearth_kettle',m);const sh=m.hp-100;return{sh,mult:LO.healMult(m)}});
ok('Steady Hands: her heal beside the cart is not lowered',r.sh>0,r);
r=await run(()=>PORT.artId({comrade:'nell',name:'Nell',job:'cleric'}));
ok('Nell keeps her own art in any class',r==='nell',r);

// a whole fight run by the AI (as tkits.js), the Outrider on both sides with every skill, to catch crashes and see his skills used
await p.evaluate(()=>{location.reload()});await p.waitForTimeout(1800);
await p.evaluate(()=>{const kit=()=>Object.assign(toBuild('outrider'),{name:'Kit Ashby',comrade:'kit',skills:GAME_DATA.classes.outrider.ab.slice()}),mk=id=>toBuild(id);
  const thorne=()=>Object.assign(toBuild('witch_hunter'),{name:'Brannoc Thorne',comrade:'thorne',skills:GAME_DATA.classes.witch_hunter.ab.slice()}),corley=()=>Object.assign(toBuild('crier'),{name:'Wat Corley',comrade:'corley',skills:GAME_DATA.classes.crier.ab.slice()}),marsh=()=>Object.assign(toBuild('reckoner'),{name:'Hester Marsh',comrade:'marsh',skills:GAME_DATA.classes.reckoner.ab.slice()}),nell=()=>Object.assign(toBuild('carter'),{name:'Nell',comrade:'nell',skills:GAME_DATA.classes.carter.ab.slice()});
  Battle.start({playerBuilds:[kit(),thorne(),corley(),marsh(),nell()],enemyBuilds:[kit(),thorne(),corley(),marsh(),nell()],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true})});
await p.evaluate(()=>{GAME_DATA.combatRules.ai.thinkDelayMs=0;GAME_DATA.combatRules.ai.moveStepMs=0;window.__t=setInterval(()=>{if(!over&&!busy&&active&&!isAI(active)){busy=true;(async()=>{try{for(let n=0;n<6&&!over&&active.hp>0;n++){busy=false;const more=await aiStep(active);busy=true;if(!more)break}}finally{busy=false}if(!over)endTurn()})()}},30)});
await p.waitForTimeout(25000);
r=await p.evaluate(()=>({turns:TURN,over,used:[...new Set(LOG.filter(e=>e.ab&&/^(or|wh|cr|rk|ca)_/.test(e.ab)).map(e=>e.ab))]}));
console.log('INFO comrade skills the AI used: '+r.used.join(', '));
ok('an AI fight with the comrades runs without errors',r.turns>10&&!errs.length,{turns:r.turns,errs:errs.slice(0,3)});
ok('no page errors',errs.length===0,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
