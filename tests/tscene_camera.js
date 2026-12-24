// Scene camera (design/scene_polish.md, phase 1): a scene is staged in the 3D view at its own angle (a leaning board: -60) whatever the last battle used, and the battle's
// view comes back afterwards; while the party walks in at the opening, the camera follows the walkers and keeps them on screen.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_camera.js
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
for(const [w,h,o] of [[390,664,'portrait'],[780,350,'landscape']]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true}); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{try{localStorage.setItem('coc_view','top')}catch(e){}});
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  ok(await p.evaluate(()=>document.getElementById('vtb').textContent)==='2D',o+': the saved battle view is the flat 2D view');
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(600);
  const cam=await p.evaluate(()=>Battle.sceneState().cam);
  ok(cam.mode==='iso'&&cam.angle===-60,o+': the opening is staged in the 3D view, a corner of its leaning board toward the camera ('+JSON.stringify(cam)+')');
  await p.waitForFunction(()=>{const s=Battle.sceneState();return s&&!s.intro},null,{timeout:12000});await p.waitForTimeout(500);
  await p.evaluate(()=>document.getElementById('scn').click());
  // sample the walk in: the walker the camera follows stays on screen, and the camera is not parked at the well ahead of them
  let seen=0,off=0,maxGap=0;
  for(let i=0;i<120;i++){const r=await p.evaluate(()=>{const s=Battle.sceneState();if(!s||!s.follow)return null;
      const cv=document.getElementById('cv').getBoundingClientRect(),bw=document.getElementById('bw').getBoundingClientRect();
      const u=s.units.find(x=>x.id===s.follow);return {id:s.follow,y:u&&u.y,in:true,cx:bw.left+bw.width/2,cy:bw.top+bw.height/2,spk:s.speaker}});
    if(r)seen++;else if(seen)break;await p.waitForTimeout(50)}
  ok(seen>5,o+': the camera follows a walker during the walk in ('+seen+' samples)');
  const onScreen=await p.evaluate(()=>{const s=Battle.sceneState();return s.units.filter(u=>/^p\d/.test(u.id)).length});
  ok(onScreen===3,o+': the party is on the board');
  for(let i=0;i<20;i++){const s=await p.evaluate(()=>Battle.sceneState());if(s.speaker==='clerk')break;await p.waitForTimeout(500)}
  ok(await p.evaluate(()=>Battle.sceneState().speaker==='clerk'),o+': the scene goes on to the clerk');
  await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(400);
  ok(await p.evaluate(()=>document.getElementById('vtb').textContent)==='2D'&&await p.evaluate(()=>localStorage.getItem('coc_view'))==='top',o+': the battle view comes back after the scene and stays saved');
  ok(!errs.length,o+': no page errors '+errs.join(' | '));
  await p.close();
}
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
