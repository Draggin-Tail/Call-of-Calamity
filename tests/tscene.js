// Scenes (UI pass phase 5a, design/cinematics.md): the human opening plays on the board after New campaign, in portrait and landscape:
// letterbox and place name, HUD hidden, units walk in, the speaker is marked and the dialogue box points at them, tap to go on, Log, Auto,
// Skip, and the campaign comes back at the end. A test script checks the in-scene choice, its result line, enter / exit and facing.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene.js   (SHOTS=dir to save screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [w,h,o] of [[390,664,'portrait'],[780,350,'landscape']]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true}); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(600);
  const st=()=>p.evaluate(()=>{const s=Battle.sceneState(),d=document.getElementById('scDlg'),vis=e=>{if(!e||!e.offsetParent)return false;const b=e.getBoundingClientRect();return b.width>0&&b.top>=-1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.right<=innerWidth+1};
    return {on:!!s,s,dlg:d&&d.classList.contains('on')?d.textContent:'',dvis:vis(d),tail:d&&d.dataset.t||'',hud:getComputedStyle(document.getElementById('hud')).display,shell:document.getElementById('shell').classList.contains('on'),
      place:(document.querySelector('#scn .pl')||{}).textContent||'',scroll:document.documentElement.scrollHeight>innerHeight+1}});
  // the opening, FFT-style: black, a title card, then the board fades up as the camera turns into place
  const card=await p.evaluate(()=>({s:Battle.sceneState(),on:document.querySelector('#scFx .ttl').classList.contains('on'),text:document.querySelector('#scFx .ttl').innerText,black:getComputedStyle(document.getElementById('scFx')).opacity}));
  ok(card.s.intro&&card.on&&card.black==='1'&&/Kingsway Cross/i.test(card.text)&&/Morning/i.test(card.text)&&!/Held by|Crown/i.test(card.text),o+': a title card on black names the place and the time, and no faction for the opening ('+card.text.replace(/\n+/g,' / ')+')');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scene_'+o+'_0.png'});
  await p.waitForFunction(()=>{const s=Battle.sceneState();return s&&s.view<-5},null,{timeout:8000,polling:30});
  ok(true,o+': the camera swings in as the board fades up');
  const settled=()=>p.waitForFunction(()=>{const s=Battle.sceneState();return s&&!s.intro},null,{timeout:10000});
  await settled();await p.waitForTimeout(700);
  ok(await p.evaluate(()=>Battle.sceneState().view===0&&!document.getElementById('cv').style.transform&&!document.getElementById('scn').classList.contains('intro')),o+': the camera comes to rest and the letterbox slides in');
  let s=await st();
  ok(s.on&&/Kingsway Cross/.test(s.place),o+': New campaign plays the opening scene at Kingsway Cross');
  ok(s.hud==='none'&&!s.shell&&!s.scroll,o+': the battle HUD and the campaign are hidden, nothing scrolls');
  ok(/three roads, one well/.test(s.dlg)&&s.dvis,o+': the first line is narration, on screen');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scene_'+o+'_1.png'});
  const tap=()=>p.evaluate(()=>document.getElementById('scn').click());
  await tap();await p.waitForTimeout(3500);s=await st();
  // party has walked in, the clerk has come up and is speaking
  for(let i=0;i<10&&s.s.speaker!=='clerk';i++){await p.waitForTimeout(500);s=await st()}
  ok(s.s.speaker==='clerk'&&/The toll can wait/.test(s.dlg)&&/Toll-clerk/i.test(s.dlg),o+': the clerk speaks, named in the box ('+s.s.speaker+')');
  ok(s.s.units.filter(u=>/^p\d/.test(u.id)).length===3&&s.s.units.find(u=>u.id==='p0').y===22,o+': the party walked in to the crossroads ('+JSON.stringify(s.s.units)+')');
  ok(s.dvis&&/^[tblr]$/.test(s.tail),o+': the box is on screen with a tail toward the speaker ('+s.tail+')');
  const tailOk=await p.evaluate(()=>{const d=document.getElementById('scDlg'),t=d.querySelector('.tail').getBoundingClientRect();return t.width>0});ok(tailOk,o+': the tail is drawn');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scene_'+o+'_2.png'});
  await p.evaluate(()=>document.getElementById('scLog').click());await p.waitForTimeout(100);
  const lg=await p.evaluate(()=>document.getElementById('scLogP').textContent);ok(/three roads/.test(lg)&&/The toll can wait/.test(lg),o+': Log lists the lines so far');
  await p.evaluate(()=>document.querySelector('#scLogP button').click());
  await tap();await p.waitForTimeout(1000);
  const ch=await p.evaluate(()=>({n:document.querySelectorAll('#scDlg .ch button').length,who:(document.querySelector('#scDlg b')||{}).textContent||'',labels:[...document.querySelectorAll('#scDlg .ch button')].map(b=>b.textContent)}));
  ok(ch.n===3&&/What do we owe you/.test(ch.labels.join(' ')),o+': the leader\'s reply is the player\'s choice: three options ('+ch.labels.join(' | ')+')');
  const pick=i=>p.evaluate(i=>document.querySelectorAll('#scDlg .ch button')[i].click(),i);
  await pick(1);await p.waitForTimeout(1000);s=await st();
  ok(s.s.speaker==='p0'&&/What do we owe you/.test(s.dlg)&&s.s.choice===null,o+': the leader says the picked line, and it is not the scene\'s answer');
  await tap();await p.waitForTimeout(900);s=await st();ok(s.s.speaker==='clerk'&&/dry throat/.test(s.dlg),o+': the clerk answers that choice');
  for(let i=0;i<10;i++){const n=await p.evaluate(()=>document.querySelectorAll('#scDlg .ch button').length);if(n){await pick(1)}else await tap();await p.waitForTimeout(900);s=await st();if(!s.s.speaker&&/crier is nailing/.test(s.dlg))break}
  ok(!s.s.speaker&&/crier is nailing/.test(s.dlg)&&/No town after it/.test(s.s.log.map(l=>l.text).join(' ')),o+': after the name for the book, the narration moves on');
  await p.evaluate(()=>document.getElementById('scAuto').click());await p.waitForTimeout(400);
  const i0=(await st()).s.i;await p.waitForTimeout(8500);const i1=((await st()).s||{i:99}).i;ok(i1>i0,o+': Auto moves on by itself ('+i0+' → '+i1+')');
  await p.evaluate(()=>document.getElementById('scSkip').click());await p.waitForTimeout(1400);s=await st();
  ok(!s.on&&s.shell,o+': Skip runs to the end and the campaign comes back');
  ok(!(await p.evaluate(()=>document.getElementById('scn'))),o+': the scene layer is gone');
  // a test script: enter, exit, facing, an in-scene choice and its result
  await p.evaluate(()=>{window.__ch=null;window.__done=null;GAME_SHELL.state().world.flags.guide_off=1;
    GAME_SHELL.playScene({map:'road_plains_b',place:'Test Field',time:'Dusk',cast:[{id:'a',name:'Voss',primary:'squire',team:'E',at:[5,6]},{id:'b',name:'Hero',primary:'scout',team:'P',at:[5,9]},{id:'c',name:'Runner',primary:'rogue',team:'E',at:[11,7],off:true}],
      steps:[{say:'a',text:'Keep the road.'},{enter:'c',from:[11,7],at:[7,7]},{face:'a',to:'c'},{say:'c',text:'Riders on the north road!'},{exit:'c',to:[11,6]},
        {choose:[{id:'stop',label:'Stop them'},{id:'ride',label:'Ride on'}],who:'a',text:'What will you do?'}]},
      {onChoose:id=>{window.__ch=id;return {text:'You chose '+id+'.'}},onDone:c=>{window.__done=c}})});
  await p.waitForTimeout(600);await tap();await p.waitForTimeout(500);
  ok(await p.evaluate(()=>{const s=Battle.sceneState();return s&&!s.intro&&s.view===0}),o+': a tap cuts the opening short');
  await tap();await p.waitForTimeout(2500);s=await st();
  ok(s.s.speaker==='c'&&s.s.units.some(u=>u.id==='c'&&u.x===7),o+': a unit enters and walks to its mark, then speaks');
  if(o==='landscape'&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scene_'+o+'_3.png'});
  await tap();await p.waitForTimeout(2500);s=await st();
  ok(!s.s.units.some(u=>u.id==='c'),o+': exit walks it off and removes it');
  const btns=await p.evaluate(()=>[...document.querySelectorAll('#scDlg .ch button')].map(b=>b.textContent));
  ok(btns.join()==='Stop them,Ride on'&&/What will you do/.test(s.dlg),o+': the choice shows as buttons in the dialogue box');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/scene_'+o+'_choice.png'});
  await tap();await p.waitForTimeout(200);ok((await st()).on&&!(await p.evaluate(()=>window.__ch)),o+': tapping the board does not pick for you');
  await p.evaluate(()=>document.querySelector('#scDlg .ch button').click());await p.waitForTimeout(300);s=await st();
  ok(await p.evaluate(()=>window.__ch)==='stop'&&/You chose stop/.test(s.dlg),o+': the choice runs and its result plays as a line');
  await tap();await p.waitForTimeout(150);ok(await p.evaluate(()=>{const s=Battle.sceneState();return s&&s.closing}),o+': the scene fades to black as it ends');
  await p.waitForTimeout(1200);ok(!(await p.evaluate(()=>document.querySelector('.scfx'))),o+': the black clears afterwards');
  ok(await p.evaluate(()=>window.__done)==='stop'&&!(await st()).on,o+': the scene ends and reports the choice');
  // the card names the faction a scene is about, not who holds the ground
  await p.evaluate(()=>GAME_SHELL.playScene('meet_whitestone')||GAME_SHELL.playScene({id:'meet_whitestone',map:'road_plains_b',place:'Whitestone Abbey',time:'Night',cast:[],steps:[]},{}));
  const own=await p.evaluate(()=>(document.querySelector('#scFx .own')||{}).textContent||'');ok(own==='Hearthwatch',o+': the card names the faction the scene is about ('+own+')');
  await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(200);
  // a scene seen before opens quickly
  const t=await p.evaluate(()=>new Promise(r=>{const go=done=>{const t0=performance.now();GAME_SHELL.playScene({id:'t_again',map:'road_plains_b',place:'Test Field',time:'Dusk',cast:[{id:'a',name:'Voss',primary:'squire',team:'E',at:[5,6]}],steps:[{say:'a',text:'Again.'}]},{});
    const i=setInterval(()=>{const s=Battle.sceneState();if(s&&!s.intro){clearInterval(i);Battle.skipScene();done(performance.now()-t0)}},30)};go(a=>setTimeout(()=>go(z=>r([a,z])),200))}));
  ok(t[1]<t[0]-1500,o+': a scene seen before opens quickly ('+t.map(Math.round).join(' then ')+' ms)');
  ok(!errs.length,o+': no page errors '+errs.join(' | '));
  await p.close()}
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
