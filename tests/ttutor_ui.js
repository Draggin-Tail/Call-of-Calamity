// First-week tutorial tips, phase 1, in the browser: the tip card on each screen, Got it, Skip, and Help in the Menu.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttutor_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(800);
const tip=()=>p.evaluate(()=>{const e=document.querySelector('#sh-tip');return e?e.innerText.replace(/\n+/g,' | '):''});
const tab=n=>p.evaluate(n=>{[...document.querySelectorAll('.sh-tabs button')].find(x=>x.innerText.trim().startsWith(n)).click()},n);
const tipBtn=n=>p.evaluate(n=>{const x=[...document.querySelectorAll('#sh-tip button')].find(x=>x.innerText.trim()===n);if(x){x.click();return true}return false},n);
// close the opening sheet if one is up
await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Onward|Close/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(400);
await p.evaluate(()=>{GAME_SHELL.state().world.flags.mc_done=1;GAME_SHELL.render()});await p.waitForTimeout(300);
let t=await tip();ok('the map tip shows first',/The map/.test(t),t);
await p.screenshot({path:process.env.SHOT||'/tmp/tip_map.png'});
ok('one help box at a time: the checklist waits for the tip',await p.evaluate(()=>!document.querySelector('#sh-guide')));
ok('Got it dismisses it',await tipBtn('Got it'));await p.waitForTimeout(200);ok('...and it does not return',(await tip())==='');
ok('the crossroads checklist shows and has no Skip button',await p.evaluate(()=>{const m=document.querySelector('#sh-main');return /The crossroads/.test(m.innerText)&&![...m.querySelectorAll('button')].some(b=>/^skip$/i.test(b.innerText.trim()))}));
await tab('Roster');await p.waitForTimeout(300);t=await tip();ok('the roster tip shows on the Roster tab',/Your roster/.test(t),t);
await tab('Journal');await p.waitForTimeout(300);t=await tip();ok('a tip waits on each tab (journal)',/The journal/.test(t),t);
await tab('Menu');await p.waitForTimeout(300);t=await tip();ok('...and on the Menu',/Menu/.test(t),t);
await tipBtn('Got it');await p.waitForTimeout(200);
let body=await p.evaluate(()=>document.querySelector('#sh-main').innerText);ok("Help lists the tips seen",/Help/i.test(body)&&/The map/.test(body)&&/Menu/.test(body),body.slice(-400));
await tab('Factions');await p.waitForTimeout(300);ok("a tab's tip waits while the Word on the road sheet is open",(await tip())==='');
await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Onward|Close/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(300);
ok('Skip tips turns them all off',await tipBtn('Skip tips'));await p.waitForTimeout(300);
await tab('Roster');await p.waitForTimeout(300);ok('...so nothing shows now',(await tip())===''||/Your roster/.test(await tip())===false);
await tab('Menu');await p.waitForTimeout(300);body=await p.evaluate(()=>document.querySelector('#sh-main').innerText);ok('Help offers to turn tips back on',/Turn tips back on/.test(body));
await p.evaluate(()=>{[...document.querySelectorAll('#sh-main button')].find(x=>/Turn tips back on/.test(x.innerText)).click()});await p.waitForTimeout(300);
ok('...and the flag is cleared',await p.evaluate(()=>!GAME_SHELL.state().world.flags.tips_off));
// the place and road tips come from sheets and journeys
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.flags.tip_t_map=1;GAME_SHELL.render();GAME_SHELL.nodeSheet('kingsway_cross')});await p.waitForTimeout(300);
t=await tip();ok('a place sheet shows the place tip',/A place/.test(t),t);
// finishing the crossroads brings the send-off, once
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.flags.tip_t_factions=1;delete s.world.flags.g_factions;s.world.flags.g_buy=1;s.roster[0].learned.squire=['brace'];s.world.flags.g_fight=1;['rivermeet','pennant_green'].forEach(id=>{s.world.nodes[id]=s.world.nodes[id]||{};s.world.nodes[id].visited=true});GAME_SHELL.render()});
await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/^Close$/.test(x.innerText.trim()));if(x)x.click()});await p.waitForTimeout(300);
await tab('Factions');await p.waitForTimeout(800);
const sh=await p.evaluate(()=>{const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});
ok('the last step brings the send-off',/The road is yours/.test(sh)&&/Go and explore/.test(sh),sh.slice(0,300));
await p.screenshot({path:process.env.SHOT3||'/tmp/farewell.png'});
await p.evaluate(()=>{[...document.querySelectorAll('#sh-sheet button')].find(x=>/Go and explore/.test(x.innerText)).click()});await p.waitForTimeout(300);
ok('...and the checklist card is gone',await p.evaluate(()=>{GAME_SHELL.render();return !/The crossroads/.test(document.querySelector('#sh-main').innerText)||GAME_SHELL.state().world.flags.guide_done}));
await tab('Map');await tab('Factions');await p.waitForTimeout(500);ok('the send-off is not shown again',!/The road is yours/.test(await p.evaluate(()=>{const e=document.querySelector('#sh-sheet');return e?e.innerText:''})));
ok('no page errors',errs.length===0,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
