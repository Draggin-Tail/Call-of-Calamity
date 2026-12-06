// Favor-fight engine (design/faction_favor_fights.md, phase 2): guests, map objects and carried items in the battle engine.
// Drives the real battle engine in the page. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfavor_engine.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.ai=async()=>{};window.CR=GAME_DATA.combatRules;
  // A fight with extras. Party and foes go on fixed tiles; guests and objects stay where the spec put them.
  window.fsetup=(mine,theirs,opts)=>{const mkb=x=>typeof x==='string'?toBuild(x):x;Battle.start(Object.assign({playerBuilds:mine.map(mkb),enemyBuilds:theirs.map(mkb),map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true},opts||{}));
    HT.forEach(r=>r.fill(0));ROCKS.length=0;if(VOID.clear)VOID.clear();else VOID.length=0;if(SLOPE.clear)SLOPE.clear();HZ=null;
    units.forEach(u=>{if(!u.guest&&!u.obj){u.hp=u.max=100;u.mana=u.manaMax=99;u.crit=null}})};
  window.P=(u,x,y)=>{u.x=x;u.y=y};
  window.turn=u=>{active=u;spent=0;bonus=20;u.cd={};u.team=u.baseTeam};
  window.kill=(v,k)=>{v.hp=0;onDeath(v,k||null,null)};
  window.cast=async(u,a,t,aim)=>{turn(u);const r=act(u,a,t,aim);if(r&&r.then)await r;if(u.cast){resolveCast(u)}};
  window.rev=async(u,a,x,y)=>{turn(u);const r=summon(u,a,x,y);if(r&&r.then)await r;if(u.cast)resolveCast(u)};
  window.GST=o=>({guests:[Object.assign({id:'envoy',name:'Envoy Hale',class:'acolyte',at:[1,1],goal:[7,1],mode:'walk'},o||{})]});
  Math.random=()=>0.5;
});
const run=(fn,a)=>p.evaluate(fn,a);

// The data
let r=await run(()=>({cls:!!GAME_DATA.classes.prop_object&&GAME_DATA.classes.prop_object.selectable===false,ab:['pick_up','work_2','work_3','work_4'].map(a=>GAME_DATA.abilities[a]&&GAME_DATA.abilities[a].c),
  val:GAME_TRIGGERS.validate(GAME_DATA).filter(m=>/pick_up|work_[234]|prop_object/.test(m))}));
ok('the object class and the pick-up and work skills exist, at 2, 2, 3 and 4 AP, with no data complaints',r.cls&&r.ab.join()==='2,2,3,4'&&!r.val.length,r);

// Guests
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{extras:GST()});const g=units.find(u=>u.guest);const [w,cl,f]=units;
  return{is:!!g,team:g.baseTeam,ai:isAI(g),np:NP,party:mineU().length,hp:g.max>0,name:g.n,mv:g.mv,notFollow:!g.follows}});
ok('a guest is on the allied team, walks by AI, and is not counted in the party',r.is&&r.team==='P'&&r.ai&&r.np===2&&r.party===2&&r.name==='Envoy Hale'&&r.mv<=2,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{extras:GST()});const g=units.find(u=>u.guest),[w,cl,f]=units;P(w,0,5);P(cl,1,5);P(f,8,8);P(g,1,1);const d0=dist(g,{x:7,y:1});turn(g);await guestTurn(g);const d1=dist(g,{x:7,y:1});
  const moved=d0-d1;P(g,2,2);P(f,3,2);const before=[g.x,g.y].join();turn(g);await guestTurn(g);const halted=[g.x,g.y].join()===before;
  P(f,8,8);g.gmode='stay';const b2=[g.x,g.y].join();turn(g);await guestTurn(g);return{moved,halted,stayed:[g.x,g.y].join()===b2}});
ok('a guest takes a short step toward its goal, halts with a foe beside it, and stays put when told to',r.moved>=1&&r.moved<=2&&r.halted&&r.stayed,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'escort',tiles:[[7,1]],label:'Bring the envoy to the gate'},extras:GST()});const g=units.find(u=>u.guest),[w,cl,f]=units;P(w,0,5);P(cl,1,5);P(f,8,8);
  const t0=objText();checkEnd();const early=over;P(g,7,1);checkEnd();return{t0,early,won:over&&Battle.last.won,obj:Battle.last.objective,guests:Battle.last.guests,surv:Battle.last.survivors.length}});
ok('escort: the fight is won when the guest reaches the marked ground, and the result lists the guest',/envoy/i.test(r.t0)&&!r.early&&r.won&&r.obj==='escort'&&r.guests.length===1&&r.guests[0].alive&&r.surv===2,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'survive',turns:9},extras:GST({mode:'stay'})});const g=units.find(u=>u.guest),[w,cl,f]=units;P(w,0,5);P(cl,3,1);P(f,8,8);P(g,2,1);kill(g,f);
  checkEnd();const stillOn=!over,body=corpses.some(c=>c.who===g);await rev(cl,'rise_again',2,1);const back=g.hp>0&&!g.dead&&alive().includes(g);checkEnd();return{stillOn,body,back,over}});
ok('a fallen guest can be revived with a class revive while its body lies, and the fight goes on',r.stillOn&&r.body&&r.back&&!r.over,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'survive',turns:9},extras:GST({mode:'stay'})});const g=units.find(u=>u.guest),[w,cl,f]=units;P(w,0,5);P(cl,3,1);P(f,8,8);P(g,2,1);kill(g,f);corpses.length=0;checkEnd();return{over,won:Battle.last&&Battle.last.won}});
ok('once the guest\'s body is gone the job is lost',r.over&&r.won===false,r);
r=await run(async()=>{fsetup(['warrior'],['warrior'],{objective:{type:'survive',turns:9},extras:GST({mode:'stay'})});const [w,f]=units;kill(w,f);checkEnd();return{over,won:Battle.last&&Battle.last.won}});
ok('a living guest does not keep the fight going once the party is gone',r.over&&r.won===false,r);

// Objects
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'destroy',label:'Break the stores'},extras:{objects:[{id:'o1',name:'Grain barrel',kind:'barrel',team:'E',at:[4,4],tag:'target',hp:0.2},{id:'o2',name:'Scale post',kind:'crate',team:'E',at:[5,4],tag:'target',hp:0.2}]}});
  const [w,cl,f]=units,o1=units.find(u=>u.id==='o1'),o2=units.find(u=>u.id==='o2');P(w,3,4);P(cl,0,8);P(f,8,8);const h0=o1.hp,k0=KILLS.length;await cast(w,w.attackId,o1);const hurt=h0-o1.hp;
  let seen=0;for(let i=0;i<40;i++){const u=advance();if(u&&u.obj)seen++}
  o1.hp=0;onDeath(o1,w,null);const c1=corpses.length,k1=KILLS.length;checkEnd();const mid=!over;const t=objText();o2.hp=0;onDeath(o2,w,null);checkEnd();
  return{hurt,seen,c1,dk:k1-k0,mid,t,won:over&&Battle.last.won,foes:units.some(u=>u.baseTeam==='E'&&!u.obj&&u.hp>0),objs:Battle.last.objects.map(o=>o.down)}});
ok('an object is struck like a unit, never takes a turn, leaves no body and is not a kill',r.hurt>0&&r.seen===0&&r.c1===0&&r.dk===0,r);
ok('destroy: the fight is won when every marked target is down, even with a foe still standing',r.mid&&/1\/2/.test(r.t)&&r.won&&r.foes&&r.objs.every(Boolean),r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'survive',turns:9},extras:{objects:[{id:'stone',name:'Ward-stone',kind:'stone',team:'P',at:[4,4],keep:true,hp:0.2}]}});
  const [w,cl,f]=units,s=units.find(u=>u.obj);P(w,0,8);P(cl,4,5);P(f,5,4);s.hp=s.max-6;const h=s.hp;await cast(cl,'heal',s);const healed=s.hp-h;kill(s,f);checkEnd();return{healed,over,won:Battle.last&&Battle.last.won}});
ok('a guarded object cannot be healed, and the job is lost when it falls',r.healed===0&&r.over&&r.won===false,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'work',label:'Fire the beacon'},extras:{objects:[{id:'bc',name:'Beacon',kind:'beacon',team:'P',at:[4,4],work:{ap:2,times:3}}]}});
  const [w,cl,f]=units,bc=units.find(u=>u.obj);P(w,8,8);P(cl,4,5);P(f,0,0);
  const has=w.ab.includes('work_2')&&!w.ab.includes('work_4'),far=blockReason(w,'work_2'),near=blockReason(cl,'work_2'),c=cost(cl,'work_2');
  const tiles=summonTiles(cl,'work_2');for(let i=0;i<2;i++)await rev(cl,'work_2',4,4);const mid=!over,part=bc.work.done;const txt=objText();await rev(cl,'work_2',4,4);
  return{has,far,near,c,tiles,mid,part,txt,won:over&&Battle.last.won,done:Battle.last.objects[0].done}});
ok('work: only a unit beside the object can work it, at the object\'s AP price',r.has&&/nothing to work/i.test(r.far)&&r.near===''&&r.c===2&&r.tiles.join()==='4,4',r);
ok('work: three turns of work finish it and win the fight',r.mid&&r.part===2&&/2\/3/.test(r.txt)&&r.won&&r.done===3,r);

// Carrying
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'deliver',tiles:[[7,7]],count:1,label:'Carry the ledger out'},extras:{packs:[{id:'ledger',name:'Sealed ledger',at:[3,3]}]}});
  const [w,cl,f]=units;P(w,2,3);P(cl,3,4);P(f,0,8);
  const has=w.ab.includes('pick_up'),c=cost(w,'pick_up'),tiles=summonTiles(w,'pick_up');P(cl,8,0);const far=blockReason(cl,'pick_up');P(cl,3,4);
  await rev(w,'pick_up',3,3);const carry=w.carrying&&w.carrying.name,left=PACKS.length,again=blockReason(w,'pick_up');
  kill(w,f);const dropped=PACKS.map(q=>q.x+','+q.y).join(),wc=w.carrying;
  await rev(cl,'pick_up',w.x,w.y);const second=cl.carrying&&cl.carrying.name;
  P(cl,7,7);checkEnd();return{has,c,tiles,far,carry,left,again,dropped,wc,second,deliv:DELIV,won:over&&Battle.last.won,out:Battle.last.delivered}});
ok('pick up: 2 AP, from beside the item, one at a time',r.has&&r.c===2&&r.tiles.join()==='3,3'&&/nothing to pick/i.test(r.far)&&r.carry==='Sealed ledger'&&r.left===0&&/carrying/i.test(r.again),r);
ok('a carrier who falls drops the item where they fell, and another unit lifts it',r.dropped==='2,3'&&!r.wc&&r.second==='Sealed ledger',r);
ok('deliver: the carrier standing on the marked ground wins the fight',r.deliv===1&&r.won&&r.out===1,r);
r=await run(async()=>{fsetup(['warrior','cleric'],['warrior'],{objective:{type:'deliver',tiles:[[7,7]],count:1,noRout:true},extras:{packs:[{id:'x',name:'Crate',at:[3,3]}]}});
  const [w,cl,f]=units;P(w,0,0);P(cl,1,0);P(f,8,8);kill(f,w);checkEnd();return{over}});
ok('noRout: wiping out the foe does not win a fight that must be won another way',r.over===false,r);
ok('no page errors',errs.length===0,errs);
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
