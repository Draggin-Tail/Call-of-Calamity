// Comrade story fights in the engine (data/comrade_stories.js): a comrade who must not fall (objective.keep) loses the fight when down; one who
// must deploy (objective.must) can't be sent back or swapped out at deployment; the objective line says so. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tcomrade_story_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2000);
let r=await p.evaluate(()=>{const marsh=Object.assign(toBuild('reckoner'),{name:'Hester Marsh',comrade:'marsh'});
  Battle.start({playerBuilds:[toBuild('squire'),marsh],enemyBuilds:[toBuild('warrior'),toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true,objective:{type:'rout',keep:'marsh',must:'marsh'}});
  const t=objText(),m=units.find(u=>u.comrade==='marsh');m.hp=0;m.dead=true;checkEnd();return{t,over}});
ok('the objective says to keep Marsh standing',/keep Marsh standing/.test(r.t),r.t);
ok('Marsh down: the fight is lost',r.over);
r=await p.evaluate(()=>{const marsh=Object.assign(toBuild('reckoner'),{name:'Hester Marsh',comrade:'marsh'});
  Battle.start({playerBuilds:[toBuild('squire'),marsh],enemyBuilds:[toBuild('warrior'),toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true,objective:{type:'rout',keep:'marsh',must:'marsh'}});
  const s=units.find(u=>u.baseTeam==='P'&&u.comrade!=='marsh');s.hp=0;s.dead=true;checkEnd();return{over}});
ok('another unit down: the fight goes on',!r.over);
r=await p.evaluate(()=>{const marsh=Object.assign(toBuild('reckoner'),{name:'Hester Marsh',comrade:'marsh'});
  Battle.start({playerBuilds:[toBuild('squire'),marsh],benchBuilds:[toBuild('scout')],placement:true,limit:2,enemyBuilds:[toBuild('warrior')],map:Object.keys(GAME_DATA.maps)[0],hideOverlay:true,objective:{type:'rout',must:'marsh'}});
  if(!PL)return{pl:false};const m=units.find(u=>u.comrade==='marsh');PL.sel=m;sendBack();const still=units.includes(m)&&!!plEntry(m);
  PL.sel=m;cardTap(PL.pool.findIndex(e=>!e.u));const still2=units.includes(m);
  const s=units.find(u=>u.baseTeam==='P'&&u.comrade!=='marsh');PL.sel=s;sendBack();return{pl:true,still,still2,other:!units.includes(s)}});
ok('at deployment Marsh can\'t be sent back or swapped out',r.pl&&r.still&&r.still2,r);
ok('...while others can',r.other,r);
ok('no page errors',errs.length===0,errs.slice(0,3));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
