// The wood elf start on screen: a player who taps only what is ringed goes from Seedwatch to the send-off.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttutor_elf_ui.js   (SHOTS=/dir saves screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);
await p.evaluate(()=>[...document.querySelectorAll('#sh-col .card b')].find(x=>x.innerText.trim()==='Wood Elf').click());await p.waitForTimeout(300);
await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(800);await shot('e0_opening');
ok('the opening plays as a scene at Seedwatch',await p.evaluate(()=>!!document.querySelector('#scn')&&/Seedwatch/.test(document.querySelector('#scn').innerText)));
ok('Mother Ilwen, Dessa, the runner and the child are in it, as wood elves',await p.evaluate(()=>['Mother Ilwen','Dessa Quickfern','Council runner','Child'].every(n=>GAME_CAMPAIGN.sceneScript(GAME_SHELL.state(),'opening_wood_elf').cast.some(c=>c.name===n&&c.race==='wood_elf'))));
await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(900);
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.rbNext=1e9;s.world.flags.mc_done=1;s.inventory.gold=500;GAME_SHELL.render()});
const ringed=()=>p.evaluate(()=>{const e=document.querySelector('.tut-hl');return e?(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,40):''});
const step=async()=>{await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-tip button')].find(x=>x.innerText.trim()==='Got it');if(x)x.click()});await p.waitForTimeout(100);
  const r=await ringed();if(r)await p.evaluate(()=>{const e=document.querySelector('.tut-hl');if(e)e.click()});await p.waitForTimeout(r?450:300);return r};
const until=async(max,f)=>{for(let i=0;i<max;i++){if(await p.evaluate(f))return true;await step()}return p.evaluate(f)};
ok('the panel is headed The fallen grove',await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-tip button')].find(x=>x.innerText.trim()==='Got it');if(x)x.click();return new Promise(r=>setTimeout(()=>r(/The fallen grove/i.test(document.querySelector('#sh-guide').innerText)),200))}));await shot('e1_map');
ok('gear up',await until(12,()=>!!GAME_SHELL.state().world.flags.gd_gear));
ok('skills',await until(30,()=>!!GAME_SHELL.state().world.flags.gd_skills));
const fight=await until(20,()=>typeof BATTLE!=='undefined'&&typeof units!=='undefined'&&units.some(u=>u.job==='dire_wolf')&&!!document.querySelector('#coach'));ok('the grove: the wolves come, with the first-fight hints',fight);
await p.waitForTimeout(1500);await shot('e2_fight');
const info=await p.evaluate(()=>{const E=units.filter(u=>u.baseTeam==='E'),P=units.filter(u=>u.baseTeam==='P'),f=u=>[u.job,u.n||u.name,u.mhp||u.maxhp||u.hp,u.ab.length].join(':');return E.map(f).concat(P.map(f)).join(', ')});console.log(info);
await p.evaluate(()=>finishBattle(true));await p.waitForTimeout(1200);
ok('after the win, the grove is told',await until(14,()=>!!GAME_SHELL.state().world.flags.gd_fight&&/THE GROVE/.test((document.querySelector('#sh-sheet.on')||{}).innerText||'')));await shot('e3_word');
// roads can bring their own trouble; it is tested elsewhere, so keep them quiet here
await p.evaluate(()=>{GAME_CAMPAIGN.rollWander=()=>null});
const walk=async(flag)=>{for(let i=0;i<30;i++){if(await p.evaluate(k=>!!GAME_SHELL.state().world.flags[k],flag))return true;await step();if(await p.evaluate(()=>/walking/.test((document.querySelector('#sh-guide .tgsay')||{}).innerText||'')))await p.waitForTimeout(1200)}return false};
const w1=await walk('gd_watch');if(!w1)await shot('x_walk');ok('Sylvan Watch by the rings',w1,await p.evaluate(()=>[document.querySelector('#sh-guide'),document.querySelector('#sh-sheet')].map(e=>e?e.innerText.slice(0,300):'-').join(' // ')+GAME_SHELL.state().world.location));
const w2=await walk('gd_ashbark');if(!w2)await shot('x_walk');ok('Tanglewick by the rings',w2,await p.evaluate(()=>[document.querySelector('#sh-guide'),document.querySelector('#sh-sheet')].map(e=>e?e.innerText.slice(0,300).replace(/\n+/g,' '):'-').join(' // ')+GAME_SHELL.state().world.location));
ok('the Factions tab ends it',await walk('guide_done'));await p.waitForTimeout(500);await shot('e4_end');
ok('with the send-off',await p.evaluate(()=>/The forest is yours/i.test(document.querySelector('#sh-sheet').innerText)));
ok('no page errors',errs.length===0,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
