// First-fight coach marks (design/tutorial_first_week.md, phase 2): the real shell walks into the guided fight and the tips show in turn.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttutor_battle_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const url=process.env.GAME_URL||'http://localhost:8766/index.html';
const boot=async()=>{await p.goto(url);await p.waitForTimeout(2500);await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(800);
  await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Onward|Close/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(300);
  await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.rbNext=1e9;['t_map','t_road'].forEach(k=>s.world.flags['tip_'+k]=1);GAME_SHELL.travelPath(['golden_reach'])});await p.waitForTimeout(1200);
  await p.evaluate(()=>{[...document.querySelectorAll('#sh-sheet button')].find(x=>x.innerText.trim()==='Fight').click()});await p.waitForTimeout(1500)};
const coach=()=>p.evaluate(()=>{const e=document.querySelector('#coach');return e?e.innerText.replace(/\n+/g,' | '):''});
const wait=async re=>{for(let i=0;i<60;i++){const t=await coach();if(re.test(t))return t;await p.waitForTimeout(250)}return await coach()};
const btn=n=>p.evaluate(n=>{const x=[...document.querySelectorAll('#coach button')].find(x=>x.innerText.trim()===n);if(x){x.click();return true}return false},n);
const flag=k=>p.evaluate(k=>!!GAME_SHELL.state().world.flags[k],k);
await boot();
let t=await wait(/Place your party/);ok('placement tip shows first',/Place your party/.test(t),t);
await p.screenshot({path:process.env.SHOT||'/tmp/coach_place.png'});
ok('Got it dismisses it and marks it',await btn('Got it')&&await flag('tip_b_place'));
await p.evaluate(()=>beginBattle());
t=await wait(/Turn order/);ok('the turn order tip follows',/Turn order/.test(t),t);await btn('Got it');
t=await wait(/Your turn/);ok('...then the move tip on the first turn',/Your turn/.test(t),t);await p.screenshot({path:process.env.SHOT2||'/tmp/coach_move.png'});await btn('Got it');
await p.evaluate(()=>{pick(active.ab.find(a=>AB[a]&&AB[a].k!=='self'&&AB[a].k!=='summon')||active.ab[0])});
t=await wait(/Striking/);ok('choosing a skill brings the striking tip',/Striking/.test(t),t);
ok('Skip tips turns the rest off',await btn('Skip tips')&&await flag('tips_off'));
await p.waitForTimeout(500);ok('...and nothing else shows',(await coach())==='');
// a later fight is not coached
await p.evaluate(()=>{GAME_SHELL.state().world.flags.g_fight=1;});ok('a fight after the first win is not coached',await p.evaluate(()=>!GAME_CAMPAIGN.tipCoach(GAME_SHELL.state())));
ok('no page errors',errs.length===0,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
