// Scene text (design/scene_polish.md, phase 2): lines type out FFT-style at the chosen speed in a box laid out at full size; the first tap
// finishes the line, the next moves on; the ▼ prompt shows only when the line is done; Auto waits for the typing; Skip still skips;
// Instant shows lines whole; the speed is cycled from the letterbox and saved.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_typing.js
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [w,h,o] of [[390,664,'portrait'],[780,350,'landscape']]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{try{localStorage.setItem('coc_text','0')}catch(e){}}); // Slow, so the typing can be caught part-way
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});
  await p.waitForFunction(()=>{const s=Battle.sceneState();return s&&!s.intro&&document.getElementById('scDlg').classList.contains('on')},null,{timeout:12000});
  const box=()=>p.evaluate(()=>{const d=document.getElementById('scDlg'),r=d.getBoundingClientRect();return {typing:d.classList.contains('typing'),shown:(d.querySelector('p .sh')||{}).textContent||'',rest:(d.querySelector('p .hd')||{}).textContent||'',h:Math.round(r.height),more:!!(d.querySelector('.more')&&d.querySelector('.more').offsetParent),i:Battle.sceneState().i}});
  await p.waitForTimeout(400);let a=await box();
  ok(a.typing&&a.shown.length>0&&a.rest.length>0&&!a.more,o+': the first line is typing out, no ▼ yet ('+a.shown.length+' shown)');
  await p.waitForTimeout(500);const a2=await box();
  ok(a2.shown.length>a.shown.length&&a2.h===a.h,o+': more letters come and the box keeps its size ('+a.h+'px)');
  await p.evaluate(()=>document.getElementById('scn').click());await p.waitForTimeout(80);let c=await box();
  ok(!c.typing&&c.rest===''&&c.i===a.i&&c.more,o+': the first tap finishes the line and stays on it, with the ▼');
  await p.evaluate(()=>document.getElementById('scn').click());await p.waitForTimeout(200);
  ok(await p.evaluate(()=>Battle.sceneState().i)>a.i,o+': the next tap moves on');
  // text speed: cycled from the letterbox, saved, shown in a tip
  await p.evaluate(()=>document.getElementById('scTxt').click());await p.waitForTimeout(100);
  const tip=await p.evaluate(()=>({t:document.getElementById('scTip').textContent,on:document.getElementById('scTip').classList.contains('on'),v:localStorage.getItem('coc_text')}));
  ok(/Text speed: Normal/.test(tip.t)&&tip.on&&tip.v==='1',o+': the Aa button sets the speed and says so ('+tip.t+')');
  await p.evaluate(()=>{TXT.set(3)});
  // Auto waits for the line, then goes on; at Instant the line is whole at once
  for(let i=0;i<30;i++){const on=await p.evaluate(()=>Battle.sceneState().speaker==='clerk'&&document.getElementById('scDlg').classList.contains('on'));if(on)break;await p.evaluate(()=>document.getElementById('scn').click());await p.waitForTimeout(400)}
  c=await box();ok(!c.typing&&/The toll can wait/.test(c.shown)&&c.rest==='',o+': Instant shows the clerk\'s line whole');
  await p.evaluate(()=>{TXT.set(2)});const i0=await p.evaluate(()=>Battle.sceneState().i);
  await p.evaluate(()=>document.getElementById('scAuto').click());
  await p.waitForFunction(i=>Battle.sceneState().i>i,i0,{timeout:15000});ok(true,o+': Auto moves on by itself');
  await p.evaluate(()=>document.getElementById('scAuto').click());
  // Skip still skips: it runs to the choice (or the end)
  await p.evaluate(()=>document.getElementById('scSkip').click());await p.waitForTimeout(1500);
  const sk=await p.evaluate(()=>{const s=Battle.sceneState();return !s||!!document.querySelector('#scDlg .ch button')});
  ok(sk,o+': Skip runs ahead to the choice or the end');
  const nm=await p.evaluate(()=>{const b=document.querySelector('#scDlg b');return b?getComputedStyle(b).fontVariantCaps:''});
  ok(!nm||nm==='small-caps',o+': the speaker\'s name plate is set in small caps');
  ok(!errs.length,o+': no page errors '+errs.join(' | '));
  await p.close();
}
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
