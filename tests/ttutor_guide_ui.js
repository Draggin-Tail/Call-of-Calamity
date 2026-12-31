// The crossroads coach (design/tutorial_first_week.md, phase 4): a player who only taps what is ringed completes the checklist.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttutor_guide_ui.js   (SHOTS=/dir saves screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const SH=process.env.SHOTS||null;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(800);
await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Onward|Close/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(300);
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.rbNext=1e9;s.world.flags.mc_done=1;s.inventory.gold=500});
const shot=async n=>{if(SH)await p.screenshot({path:SH+'/'+n+'.png'})};
const say=()=>p.evaluate(()=>{const e=document.querySelector('#sh-guide .tgsay');return e?e.innerText:''});
const ringed=()=>p.evaluate(()=>{const e=document.querySelector('.tut-hl');return e?(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,40):''});
const where=()=>p.evaluate(()=>{const g=document.querySelector('#sh-guide');if(!g)return'none';const r=g.getBoundingClientRect(),m=document.querySelector('#sh-mapwrap');const mr=m?m.getBoundingClientRect():null;return JSON.stringify({x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),mapTop:mr?Math.round(mr.top):null,bg:getComputedStyle(g).backgroundColor})});
const tapRing=()=>p.evaluate(()=>{const e=document.querySelector('.tut-hl');if(!e)return false;e.click();return true});
const gotIt=()=>p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-tip button')].find(x=>x.innerText.trim()==='Got it');if(x){x.click();return true}return false});
// 1. the panel is in the upper left of the map, see-through, and says what to do
await gotIt();await p.waitForTimeout(150);let w=JSON.parse(await where());ok('the checklist floats at the upper left of the map',w.x<=24&&w.mapTop!=null&&w.y-w.mapTop<=24,JSON.stringify(w));
ok('...with a see-through background',/rgba\(.*0?\.\d+\)/.test(w.bg),w.bg);
let t=await say();ok('it says what to do in plain words',/Kingsway Cross/.test(t)&&/Tap/.test(t),t);
ok('it rings the place to tap',(await ringed())==='Kingsway Cross',await ringed());
await shot('1_map');
// 2. the dropdown shows every step and hides again
await p.evaluate(()=>{[...document.querySelectorAll('#sh-guide button')].find(x=>/Steps/.test(x.innerText)).click()});await p.waitForTimeout(200);
ok('Steps opens the list',await p.evaluate(()=>/Gear up/.test(document.querySelector('#sh-guide').innerText)&&/Pennant Green/.test(document.querySelector('#sh-guide').innerText)));await shot('2_steps');
await p.evaluate(()=>{[...document.querySelectorAll('#sh-guide button')].find(x=>/Hide/.test(x.innerText)).click()});
// 3. the first-time tip comes first, at the top, and the guide still shows
await gotIt();await p.waitForTimeout(200);
// follow the rings
const follow=async(max,until)=>{for(let i=0;i<max;i++){await gotIt();const r=await ringed();if(until(r,await say()))return true;if(!r){await p.waitForTimeout(250);continue}await tapRing();await p.waitForTimeout(450)}return false};
ok('tapping the ringed place opens its card, which rings Shop',await follow(4,(r)=>r==='Shop'));
ok('the card shows the instruction first',await p.evaluate(()=>{const pb=document.querySelector('#sh-sheet .pb');return !!pb&&pb.firstElementChild.id==='sh-coach'}));await shot('3_card');
ok('Shop leads to a price button',await follow(3,(r)=>/^\d+ g$/.test(r)));await shot('4_shop');
await tapRing();await p.waitForTimeout(500);
// after the buy the Word on the road sheet comes; follow Onward
ok('the buy is noticed and Onward is ringed',await follow(5,(r)=>r==='Onward'));await shot('5_word');
ok('the sheet names the JP',await p.evaluate(()=>/\+150 JP/.test(document.querySelector('#sh-sheet').innerText)));await tapRing();await p.waitForTimeout(400);
// 3b. learn a skill each in the Roster, by the rings alone
ok('next it rings the Roster tab',await follow(3,(r)=>/^Roster/.test(r)),await say());await tapRing();await p.waitForTimeout(400);
ok('a person, then Learn',await follow(4,(r)=>r==='Learn'));await shot('5b_status');await tapRing();await p.waitForTimeout(400);await shot('5c_learn');
ok('a skill, then its price',await follow(3,(r)=>/^Learn · /.test(r)));await shot('5d_pick');
ok('the instruction and the button are both on screen',await p.evaluate(()=>['#stv #sh-guide','#stv .tut-hl'].every(q=>{const r=document.querySelector(q).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.height>0})));
await tapRing();await p.waitForTimeout(400);
ok('it goes on to the others and ends at Back',await follow(12,(r)=>r==='Back')&&await p.evaluate(()=>GAME_SHELL.state().roster.every(u=>Object.values(u.learned).flat().length===1)));await shot('5e_back');
ok('leaving the screen ticks the step',await follow(4,(r)=>r==='Onward'));await shot('5f_word');await tapRing();await p.waitForTimeout(400);
ok('back to the map',await follow(3,(r)=>r==='Rivermeet'));
// 4. walk to Rivermeet
t=await say();ok('next it points at Rivermeet',/Rivermeet/.test(t),t);
ok('tap the marker, then Travel here',await follow(5,(r)=>/^Travel here/.test(r)));await shot('6_travel');
await tapRing();await p.waitForTimeout(1800);
for(let i=0;i<6;i++){await gotIt();const r=await ringed();if(r==='Onward'||r==='Close'){await tapRing();await p.waitForTimeout(400)}else break}
const vis=await p.evaluate(()=>!!GAME_SHELL.state().world.nodes.rivermeet.visited);ok('the party reached Rivermeet by following the rings',vis);
// 5. the fight: the guide gets as far as the briefing
t=await say();ok('then it points at the Golden Reach',/Golden Reach/.test(t),t);
ok('tap the marker, then Travel here',await follow(5,(r)=>/^Travel here/.test(r)));await tapRing();await p.waitForTimeout(1800);
ok('trouble is the place\'s scene',await p.evaluate(()=>{const s=Battle.sceneState();return !!s&&s.id==='first_golden_reach'}));await shot('7_fight');await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(900);
ok('the fight starts straight away, with its own hints',await p.evaluate(()=>typeof BATTLE!=='undefined'&&!!document.querySelector('#coach')));await shot('7b_battle');
await p.evaluate(()=>finishBattle(true));await p.waitForFunction(()=>Battle.sceneState(),null,{timeout:9000});await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(1200);
ok('after the win the guide rings the way on until the dashed road to Pennant Green is next',await follow(14,(r,t)=>/Pennant Green/.test(t)&&r==='Unmarked road'));await shot('7d_next');
t=await say();ok('then Pennant Green',/Pennant Green/.test(t),t);
ok('tapping the ? road rings Follow the road',await follow(5,(r)=>/^Follow the road/.test(r)));await shot('7e_road');await tapRing();await p.waitForTimeout(1800);
for(let i=0;i<6;i++){await gotIt();const r=await ringed();if(r==='Onward'||r==='Close'){await tapRing();await p.waitForTimeout(400)}else break}
t=await say();ok('last, the Factions tab',/Factions/.test(t)&&(await ringed()).startsWith('Factions'),t+' / '+await ringed());await shot('8_factions');
await tapRing();await p.waitForTimeout(900);
const sheet=await p.evaluate(()=>{const e=document.querySelector('#sh-sheet.on');return e?e.innerText:''});ok('finishing brings the send-off',/The road is yours/.test(sheet));
await p.evaluate(()=>{[...document.querySelectorAll('#sh-sheet button')].find(x=>/Go and explore/.test(x.innerText)).click()});await p.waitForTimeout(400);
ok('and the checklist is gone',await p.evaluate(()=>!document.querySelector('#sh-guide')));
ok('no page errors',errs.length===0,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
