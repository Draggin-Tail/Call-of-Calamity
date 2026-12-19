// Taverns v2 phase C part 1 in the browser: a cup shows the faction talk card (speaker, faction, line, dossier note); the faction's
// dossier shows "Where they are" and "Stories told" with a rumour tag. Portrait.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node ttalk_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<40;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the talk loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.TALK&&GAME_CAMPAIGN.validateTalk().length===0));
await click(/Close|Continue/);
// find a day whose talk at Crown Keep is a story, using a copy of the save so the real one is untouched
const day=await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.inventory.gold=500;s.world.location='crown_keep';
  for(let d=Math.max(5,s.world.day+1);d<s.world.day+300;d++){const c=JSON.parse(JSON.stringify(s));c.world.day=d;const r=C.tavernVisit(c,'crown_keep');if(r.talk&&r.talk.kind==='story')return d;}return 0});
ok('a day with a story was found',day>0,day);
await p.evaluate(d=>{const s=GAME_SHELL.state();s.world.day=d;GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')},day);await p.waitForTimeout(300);
ok('the cup can be bought',await click(/Sit down for a cup/));await p.waitForTimeout(300);
let t=await sheet();ok('the scene shows the talk card: who, which faction, and the line',/, talking about the /.test(t),t.slice(0,900));
ok('...with the dossier note',/\(In your dossier\.\)/.test(t),t.slice(0,900));
const f=await p.evaluate(()=>{const s=GAME_SHELL.state(),g=s.world.dossier.got;const id=Object.keys(g).find(k=>GAME_CAMPAIGN.LORE[k]&&GAME_CAMPAIGN.LORE[k].talk&&GAME_CAMPAIGN.LORE[k].kind==='story');return id?GAME_CAMPAIGN.LORE[id].faction:null});
ok('the story is in the save\'s dossier',!!f,f);
await p.evaluate(f=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();const w=C.talkWhere(s,'crown_keep',f);(s.world.tvTalk=s.world.tvTalk||{where:{}}).where[f]=[{day:s.world.day,at:'crown_keep',text:w}];s.world.tvTalk.ties=s.world.tvTalk.ties||{};s.world.tvTalk.ties[f]=[{day:s.world.day,at:'crown_keep',text:'They are at war with nobody, test line.'}];GAME_SHELL.render();GAME_SHELL.factionSheet(f)},f);await p.waitForTimeout(300);
t=await sheet();ok('the dossier has "Wars and allies"',/Wars and allies/i.test(t)&&/test line/.test(t),t.slice(0,1500));
t=await sheet();ok('the dossier has "Where they are", as heard',/Where they are/i.test(t)&&/Heard at Crown Keep/.test(t),t.slice(0,1500));
ok('...and "Stories told" with a rumour tag',/Stories told/i.test(t)&&/Rumour · unverified/i.test(t),t.slice(0,1500));
// a general rumour: a card with the speaker but no faction, and nothing in the dossier
const day2=await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.inventory.gold=500;s.world.location='crown_keep';
  for(let d=s.world.day+1;d<s.world.day+300;d++){const c=JSON.parse(JSON.stringify(s));c.world.day=d;const r=C.tavernVisit(c,'crown_keep');if(r.talk&&r.talk.kind==='hearsay')return d;}return 0});
ok('a day with a general rumour was found',day2>0,day2);
await p.evaluate(d=>{const s=GAME_SHELL.state();s.world.day=d;GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')},day2);await p.waitForTimeout(300);
await click(/Sit down for a cup/);await p.waitForTimeout(300);
const gen=await p.evaluate(()=>{const s=GAME_SHELL.state(),id=Object.keys(s.world.tvGen.heard)[0];return GAME_CAMPAIGN.HEARSAY.find(e=>e.id===id).text});
t=await sheet();ok('the general rumour shows in the scene, with no faction named and no dossier note',t.includes(gen.slice(0,30))&&!new RegExp('talking about[^|]*\\| \u201c'+gen.slice(0,10)).test(t),t.slice(0,900));
// customs in the dossier
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();C.learn(s,'tk_c_c1','Heard at Crown Keep');GAME_SHELL.render();GAME_SHELL.factionSheet('crown')});await p.waitForTimeout(300);
t=await sheet();ok('the dossier has a Customs section',/Customs/i.test(t)&&/salute the empty throne/.test(t),t.slice(0,1500));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
