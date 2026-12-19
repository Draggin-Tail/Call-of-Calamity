// Taverns v2 phase B in the browser: the place sheet says a regular is in tonight; a cup shows the regular's card with the step and
// what it gave (a place on the map). Portrait.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tregulars_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<40;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the regulars loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.REGULARS&&GAME_CAMPAIGN.validateRegulars().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;C.discover(s,'harrow_farms');s.world.location='harrow_farms';s.inventory.gold=500;
  s.world.day=Math.max(5,s.world.day+1);while(!C.regularIn(s,'penner'))s.world.day++;s.world.tvRegs={penner:{step:4,day:null,done:false,gone:false}};(s.world.nodes.tithe_barn=s.world.nodes.tithe_barn||{}).visited=1;
  GAME_SHELL.render();GAME_SHELL.nodeSheet('harrow_farms')});await p.waitForTimeout(300);
let t=await sheet();ok('the place sheet says the regular is in tonight',/Hamon Penner is in tonight\./.test(t),t.slice(0,700));
ok('the cup can be bought',await click(/Sit down for a cup/));await p.waitForTimeout(300);
t=await sheet();ok('the scene shows the regular and the last step',/Hamon Penner/.test(t)&&/Rookwood Barn\. Off the old road/.test(t),t.slice(0,900));
ok('...and what it gave',/Rookwood Barn is now on your map\./.test(t));
ok('...the place really is on the map',await p.evaluate(()=>GAME_CAMPAIGN.isDiscovered(GAME_SHELL.state(),'rookwood_barn')));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
