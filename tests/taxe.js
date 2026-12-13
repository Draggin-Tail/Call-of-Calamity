// Stairbreaker, the first mythic item (design/boss_fights.md): a two-handed axe whose Attack is a 3-hex charge.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node taxe.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.ai=async()=>{};window.FX=null;Math.random=()=>0.5;
  window.go=()=>{const mk1=(primary,extra)=>Object.assign(toBuild(primary),extra||{});
    Battle.start({playerBuilds:[mk1('warrior',{gear:{MainHand:'stairbreaker'},level:8}),mk1('cleric')],enemyBuilds:[mk1('warrior'),mk1('warrior'),mk1('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
    HT.forEach(r=>r.fill(0));ROCKS.length=0;VOID.clear();SLOPE.clear();HZ=null;units.forEach(u=>{u.hp=u.max=500;u.crit=0});
    const [w,c,f,g,h]=units;const put=(u,x,y)=>{u.x=x;u.y=y};put(c,0,9);put(h,9,9);put(g,8,9);return{w,c,f,g,h,put}};
  window.swing=(w,x,y)=>{active=w;spent=0;bonus=0;w.team=w.baseTeam;resolveAct(w,w.attackId,null,{x,y})}});
const run=fn=>p.evaluate(fn);
let r=await run(()=>{const LO=GAME_LOADOUT,G=GAME_DATA.gear,d=l=>LO.derive('warrior',{MainHand:'stairbreaker'},[],null,l),x=l=>LO.derive('warrior',{},[],null,l),A=GAME_DATA.abilities.atk_stairbreaker;
  return{two:G.stairbreaker.weapon.hands,add1:d(1).pa-x(1).pa,add29:d(29).pa-x(29).pa,A:[A.r,A.len,A.area],noTiers:!G.t2_stairbreaker,price:G.stairbreaker.price,war:LO.canEquip('warrior','stairbreaker',[]),wiz:LO.canEquip('wizard','stairbreaker',[])}});
ok('a two-handed axe with a 3-hex line Attack, no tiers and no price, only for those who can swing one',r.two===2&&r.A.join()==='3,3,line'&&r.noTiers&&r.price===undefined&&r.war&&!r.wiz,r);
ok('its damage grows with the wielder: five times as much at level 29',r.add29>r.add1*4.5&&r.add29<r.add1*5.5,r);
r=await run(()=>{const g=go(),{w,c,f,put}=g;put(w,2,5);put(f,3,5);put(c,4,5);const lane=[...aoeFootprint(w,GAME_LOADOUT.resolve(w,GAME_DATA.abilities[w.attackId]),{x:5,y:5}).tiles];
  const a=f.hp,b=c.hp;swing(w,5,5);return{lane,foe:a-f.hp,ally:b-c.hp,at:[w.x,w.y],f:[f.x,f.y],c:[c.x,c.y]}});
ok('the charge strikes everyone in the lane, friend and foe',r.lane.length===3&&r.foe>0&&r.ally>0,r);
ok('they are thrown aside and the wielder runs to the end of the lane',r.f[1]!==5&&r.c[1]!==5&&r.at.join()==='5,5',r);
r=await run(()=>{const g=go(),{w,f,put}=g;put(w,2,5);put(f,3,5);swing(w,3,5);return{at:[w.x,w.y],hit:f.hp<500}});
ok('aiming a nearer hex makes a shorter charge',r.hit&&r.at.join()==='3,5',r);
r=await run(()=>{const g=go(),{w,f,put}=g;put(w,2,5);put(f,3,5);active=f;w.team=w.baseTeam;resolveAct(w,w.attackId,null,{x:3,y:5});return{at:[w.x,w.y],hit:f.hp<500}});
ok('a counter strikes without moving the wielder',r.hit&&r.at.join()==='2,5',r);
r=await run(()=>{const ids=()=>GAME_LOADOUT.itemsFor('warrior','MainHand',[]).includes('stairbreaker');localStorage.removeItem('coc_mythic_stairbreaker');const before=ids();localStorage.setItem('coc_mythic_stairbreaker','1');return{before,after:ids()}});
ok('Skirmish offers it only once the Bull is beaten',!r.before&&r.after,r);
ok('no page errors',!errs.length,errs.slice(0,3));
console.log(fails?fails+' failures':'ALL PASS');await b.close()})();
