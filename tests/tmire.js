// The Crowned Mire hunt and the Mire Crown (design/boss_fights.md): warned patches, bog that mends and poisons, fire drying it, splitting, the crown.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tmire.js | grep -v ^PASS      (SHOTS=dir for screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForFunction(()=>window.GAME_CAMPAIGN&&GAME_CAMPAIGN.HUNTS&&window.BOSS,null,{timeout:20000});await p.waitForTimeout(800);
const run=(fn,a)=>p.evaluate(fn,a);
await run(()=>{window.ai=async()=>{};window.FX=null;Math.random=()=>0.5;Battle.start(Object.assign(BOSS.fight('crowned_mire'),{hideOverlay:true}));
  window.boss=units.find(q=>q.bossDef);window.foes=units.filter(q=>q.team!==boss.team&&!q.obj)});
await p.waitForTimeout(300);
let r=await run(()=>({n:boss.n,sumps:mires.length,spd:boss.spd,hp:boss.max}));
ok('the Mire starts with its pools on the ground',r.n==='The Crowned Mire'&&r.sumps===4,r);
r=await run(async()=>{active=boss;spent=0;bonus=0;boss.rushWait=0;boss.hasMovedThisTurn=false;await BOSS.turn(boss);const t=boss.cast?BOSS.danger(boss):[];
  return{cast:boss.cast&&boss.cast.a,n:t.length,under:foes.filter(f=>t.some(([x,y])=>x===f.x&&y===f.y)).length}});
ok('it marks patches under some of the party, with warning',r.cast==='boss_surge'&&r.n>=7&&r.under>=2,r);
if(process.env.SHOTS){await run(()=>render());await p.screenshot({path:process.env.SHOTS+'/mire.png'})}
r=await run(()=>{const t=BOSS.danger(boss),hit=foes.filter(f=>t.some(([x,y])=>x===f.x&&y===f.y)),hp=hit.map(f=>f.hp),c=boss.cast;boss.cast=null;BOSS.land(boss,c);
  return{hurt:hit.every((f,i)=>f.hp<hp[i]),bog:t.filter(([x,y])=>mires.some(q=>q.x===x&&q.y===y)).length,n:t.length,pic:hit.length}});
ok('the patches erupt and stay as bog',r.hurt&&r.bog===r.n,r);
r=await run(()=>{const q=mires[0],f=foes[0];boss.x=q.x;boss.y=q.y;boss.hp=boss.max-200;mireTurn(boss);const healed=boss.hp-(boss.max-200);
  const m=mires.find(z=>z.turns>0);f.x=m.x;f.y=m.y;f.hp=f.max;f.st.slow=0;mireTurn(f);return{healed,hurt:f.max-f.hp,slow:f.st.slow}});
ok('it mends in its bog; a foe starting there is poisoned and slowed',r.healed>0&&r.hurt>0&&r.slow>0,r);
r=await run(()=>{const w=foes.find(f=>f.n==='Wizard'),q=mires[0];units.forEach(u=>{if(u.x===q.x&&u.y===q.y&&u!==boss){u.x=8;u.y=8}});w.x=q.x;w.y=q.y+3;w.mana=w.manaMax=99;boss.x=q.x;boss.y=q.y;active=w;spent=0;bonus=0;
  const fire=Object.keys(GAME_DATA.abilities).find(k=>k==='fire');const n=mires.length,had=mires.some(z=>z.x===q.x&&z.y===q.y);resolveAct(w,fire,boss,undefined);return{fire,had,gone:!mires.some(z=>z.x===q.x&&z.y===q.y),n,after:mires.length}});
ok('fire dries the bog it lands on',r.had&&r.gone,r);
r=await run(()=>{boss.hp=boss.bossFloor;const n=units.length;BOSS.check();const s=units.slice(n);return{n:s.length,near:s.every(q=>dist(q,boss)<=2),names:s.map(q=>q.n)}});
ok('wounded, it splits off spawn beside itself',r.n===2&&r.near,r);
r=await run(async()=>{const q=mires.find(z=>z.owner===boss&&z.y>=4&&!units.some(u=>u!==boss&&u.hp>0&&u.x===z.x&&u.y===z.y));const own=()=>mires.some(z=>z.x===boss.x&&z.y===boss.y);
  mires=[q];const free=(x,y)=>inb(x,y)&&!ROCKS.includes(x+','+y)&&!at(x,y)&&!noStop(x,y),put=(x,y)=>{boss.x=x;boss.y=y};
  const away=d=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(free(x,y)&&dist({x,y},q)===d&&Math.abs(ht(x,y)-ht(q.x,q.y))<=1)return put(x,y)};away(1);units.forEach(u=>{if(u!==boss&&Math.abs(u.x-q.x)<3&&Math.abs(u.y-q.y)<4){u.x=8;u.y=10}});
  const go=async()=>{active=boss;spent=0;bonus=0;boss.cast=null;boss.rushWait=9;boss.hasMovedThisTurn=false;boss.st.stun=boss.st.slow=boss.st.root=0;await BOSS.turn(boss)};
  boss.hp=boss.max;await go();const whole=own();boss.hp=Math.round(boss.max/2);await go();const there=own(),held=boss.hasMovedThisTurn;
  away(4);const d0=dist(boss,q);await go();return{whole,there,held,d0,d1:dist(boss,q)}});
ok('hurt, it walks to its bog and stays; unhurt it does not bother',!r.whole&&r.there&&r.held,r);
ok('with the bog out of reach it heads that way',r.d1<r.d0,r);
// the crown
r=await run(()=>{const LO=GAME_LOADOUT,d=l=>LO.derive('wizard',{Head:'mire_crown'},[],null,l),x=LO.derive('wizard',{},[],null,1);
  return{mire:!!d(1).mire,grow:d(29).ma-LO.derive('wizard',{},[],null,29).ma>(d(1).ma-x.ma)*4,mv:d(1).move-x.move,all:['warrior','wizard','archer','cleric'].every(c=>LO.canEquip(c,'mire_crown',[])),hid:!LO.itemsFor('wizard','Head',[]).includes('mire_crown')}});
ok('the crown fits any class, grows with its wearer, costs a step and waits for the win',r.mire&&r.grow&&r.all&&r.hid,r);
r=await run(()=>{Battle.start({playerBuilds:[Object.assign(toBuild('warrior'),{gear:{Head:'mire_crown'}}),toBuild('cleric')],enemyBuilds:[toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true});
  const [w,c,f]=units;ROCKS.length=0;w.x=3;w.y=5;c.x=2;c.y=5;f.x=4;f.y=5;f.hp=f.max=500;w.crit=0;active=w;spent=0;bonus=0;resolveAct(w,w.attackId,f,undefined);
  const put=mires.some(q=>q.x===4&&q.y===5&&q.owner===w);w.hp=w.max-20;const m=mires[0];w.x=4;w.y=5;f.x=9;mireTurn(w);const mend=w.hp-(w.max-20);
  for(let i=0;i<4;i++)mireTurn(w);return{put,mend,left:mires.length,reset:units.length}});
ok('a hit leaves bog under the foe; the wearer mends in it; it fades',r.put&&r.mend>0&&r.left===0,r);
r=await run(()=>{const C=GAME_CAMPAIGN,H=C.HUNTS.crowned_mire;return{node:!!C.NODES[H.node],enc:!!C.ENCOUNTERS.hunt_crowned_mire,probs:C.validate()}});
ok('the hunt is in the campaign at the Mirefen',r.node&&r.enc&&!r.probs.length,r);
ok('no page errors',!errs.length,errs.slice(0,3));
console.log(fails?fails+' failures':'ALL PASS');await b.close()})();
