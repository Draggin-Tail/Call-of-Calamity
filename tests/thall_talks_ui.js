// One-on-one hall talks in the browser (design/scene_polish.md, phase 4): the hall marks the room whose person wants a word; the room's
// sheet has "Sit down with Harte"; it plays as a scene with the leader's choices; afterwards the button is gone and the talk is remembered.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node thall_talks_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(c,m,info)=>{console.log((c?'PASS ':'FAIL ')+m+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<30;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
await click(/Close|Continue/);
// a Knight of the Crown at Crown Keep, on a day Harte is in
await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.factions.ranks={};S.joinRank(s,'crown',{force:true,leave:true});S.promote(s,'crown',{force:true});
  C.discover(s,'crown_keep');s.world.location='crown_keep';s.world.day=Math.max(5,s.world.day+1);
  for(let i=0;i<60;i++){const r=C.lifeHall(s,'crown_keep').find(x=>x.id==='mentor');if(r&&!r.away)break;s.world.day++}
  GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(300);
let t=await sheet();ok('the hall marks the room whose person wants a word',/The mentor's room · Captain Harte • wants a word/.test(t),t.slice(0,600));
await click(/mentor's room/);await p.waitForTimeout(300);t=await sheet();
ok('the room\'s sheet offers the talk',/Sit down with Harte/.test(t),t.slice(0,400));
ok('it plays as a scene',await click(/Sit down with Harte/));await p.waitForTimeout(3500);
let s=await p.evaluate(()=>{const x=Battle.sceneState();return x&&{id:x.id}});ok('the scene is Harte\'s first talk ('+(s&&s.id)+')',s&&s.id==='hall_harte_1');
const card=await p.evaluate(()=>(document.querySelector('#scFx .own')||{}).textContent||'');ok('its card names the Crown ('+card+')',/Crown/.test(card));
// tap through, answering the leader's choices
let talks=0,heardHarte=false;for(let i=0;i<60;i++){const st=await p.evaluate(()=>{const x=Battle.sceneState();return x?{on:1,sp:x.speaker,btn:[...document.querySelectorAll('#scDlg .ch button')].map(b=>b.dataset.c)}:{on:0}});
  if(!st.on)break;if(st.sp==='harte')heardHarte=true;if(st.btn.length){talks++;await p.evaluate(()=>document.querySelectorAll('#scDlg .ch button')[1].click())}else await p.evaluate(()=>document.getElementById('scn').click());await p.waitForTimeout(st.btn.length?900:700)}
ok('Harte speaks, and the leader answers twice by the player\'s choice ('+talks+')',heardHarte&&talks===2);
await p.waitForTimeout(1200);
ok('the scene ends and the talk is remembered',await p.evaluate(()=>!Battle.sceneState()&&GAME_SHELL.state().world.hallTalk&&GAME_SHELL.state().world.hallTalk.hall_harte_1!==undefined));
t=await sheet();ok('back on the room\'s sheet, with no talk left for now',/Ask what they believe|Back to the hall/.test(t)&&!/Sit down with/.test(t),t.slice(0,300));
ok('no page errors',!errs.length,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
