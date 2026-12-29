// Taverns v2 phase A in the browser: the place sheet names the keeper and how well they know you; a cup shows the keeper's card
// (line, the step up, the favour); the keeper's job then shows with the place's work. Portrait.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttavern_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<40;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the keepers loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.KEEPERS&&GAME_CAMPAIGN.validateTaverns().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;C.discover(s,'crown_keep');s.world.location='crown_keep';s.world.day=Math.max(5,s.world.day+1);s.inventory.gold=500;s.world.tvKnown={crown_keep:11};GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(300);
let t=await sheet();ok('the place sheet names the keeper and how well they know you',/Odda Ferrant, an armourer's widow.*You are a regular here\./.test(t),t.slice(0,600));
ok('...and has no keeper job yet',!/Squires' Tab/.test(t));
ok('the cup can be bought',await click(/Sit down for a cup/));await p.waitForTimeout(300);
t=await sheet();ok('the scene opens with the keeper\'s card',/Odda Ferrant/.test(t)&&/The keeper/i.test(t),t.slice(0,600));
const mid=await p.evaluate(()=>{const r=document.querySelector('#tk .tk-dlg').getBoundingClientRect(),t=document.querySelector('#tk .tk-top').getBoundingClientRect();return[r.top-t.bottom,innerHeight-r.bottom]});ok('...in the middle of the screen, under the top bar',mid[0]>0&&Math.abs(mid[0]-mid[1])<24,mid.join());
ok('...says you are now a friend of the house',/You are a friend of the house here now\./.test(t));
ok('...and that the keeper has a favour to ask',/The keeper has a favour to ask: The Squires' Tab\./.test(t));
ok('...with no numbers about familiarity',!/familiar|\d+ visits/i.test(t));
await click(/Finish your drink/);await p.waitForTimeout(200);
await p.evaluate(()=>GAME_SHELL.nodeSheet('crown_keep'));await p.waitForTimeout(300);
t=await sheet();ok('the keeper job is with the place\'s work now',/The Squires' Tab/.test(t)&&/Take the job/.test(t),t.slice(0,800));
ok('...and the place sheet says friend of the house',/You are a friend of the house here\./.test(t));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
