// Faction life phase A in the browser: the place sheet shows a greeting line and the hall's rooms; a room opens a sheet with its person.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tfaction_life_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<30;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the life data loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.LIFE&&GAME_CAMPAIGN.validateLife().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.factions.ranks={};S.joinRank(s,'crown',{force:true,leave:true});S.promote(s,'crown',{force:true});
  C.discover(s,'crown_keep');s.world.location='crown_keep';s.world.day=Math.max(5,s.world.day+1);GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(300);
let t=await sheet();ok('the sheet shows the hall with its rooms',/The hall/.test(t)&&/The common room · Wat Corley/.test(t)&&/The mentor's room · Captain Harte/.test(t),t.slice(0,900));
ok('a room above your rank says what opens it',/The war table — Opens at rank 3/.test(t));
ok('a room opens',await click(/mentor's room/));await p.waitForTimeout(300);t=await sheet();
ok('...with its person and a line',/Captain Harte/.test(t)&&/Drill-master|drill-master/.test(t),t.slice(0,500));
ok('...with seven topics, five locked',/Ask what they believe/.test(t)&&/Ask why they stay \u2014 They do not know you/.test(t)&&/Ask what troubles them \u2014 They will say more/.test(t),t.slice(0,900));
ok('a topic can be asked',await click(/Ask what they believe/));await p.waitForTimeout(300);t=await sheet();
ok('...and gives their words and a dossier note',/road and the law/.test(t)&&/Added to your dossier/.test(t)&&/Ask what they believe \(heard\)/.test(t),t.slice(0,900));
await p.screenshot({path:process.env.SHOT||'/tmp/topic.png'});
ok('...and a way back',await click(/Back to the hall/));await p.waitForTimeout(300);t=await sheet();ok('...to the place sheet',/The hall/.test(t));
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();C.discover(s,'harrow_farms');s.world.location='harrow_farms';s.world.day++;GAME_SHELL.render();GAME_SHELL.nodeSheet('harrow_farms')});await p.waitForTimeout(300);
t=await sheet();const g=await p.evaluate(()=>{const l=GAME_SHELL.state().world.life;return l&&l.last&&l.last.text});ok('a town of your faction shows its greeting',!!g&&t.includes(g),String(g));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
