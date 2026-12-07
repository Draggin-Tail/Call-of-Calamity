// The guided first fight: three foes, none tougher than the party, one starting two tiles from the party's side, and the end-turn tip when nothing is in reach.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttutor_fight_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const url=process.env.GAME_URL||'http://localhost:8766/index.html';
const boot=async()=>{await p.goto(url);await p.waitForTimeout(2000);await p.click('text=New campaign');await p.waitForTimeout(300);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(600);
  await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Onward|Close/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(200);
  await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.rbNext=1e9;['t_map','t_road'].forEach(k=>s.world.flags['tip_'+k]=1);GAME_SHELL.travelPath(['golden_reach'])});await p.waitForTimeout(1200);
  await p.evaluate(()=>{[...document.querySelectorAll('#sh-sheet button')].find(x=>x.innerText.trim()==='Fight').click()});await p.waitForTimeout(1200)};
const seen=new Set();let allClose=true,all3=true,lite=true,nobody=true,detail=[];
for(let i=0;i<8;i++){await boot();
  const r=await p.evaluate(()=>{const E=units.filter(u=>u.baseTeam==='E'),dn=Math.min(...E.flatMap(e=>POS.P.map(([x,y])=>dist(e,{x,y}))));return{n:E.length,dn,map:MAPKEY,sk:E.map(e=>e.ab.length),body:E.map(e=>!!(e.gear&&e.gear.Body)),names:E.map(e=>e.n||e.name)}});
  seen.add(r.map);detail.push(r.map+':'+r.dn);if(r.dn>2)allClose=false;if(r.n!==3)all3=false;if(r.sk.some(n=>n>2))lite=false;if(r.body.some(x=>x))nobody=false;if(!i)console.log('foes',r.names.join(','),'abilities',r.sk.join(','))}
ok('a foe starts within two tiles of the party side on every map tried ('+[...seen].join(',')+')',allClose,detail.join(' '));
ok('always exactly three foes',all3);ok('each foe has only its basic attack and one class skill',lite);ok('and no chest armour',nobody);
ok('no page errors',errs.length===0,errs.join('|'));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0)})();
