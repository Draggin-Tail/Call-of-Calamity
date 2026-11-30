// Screenshots the board of each map at 420 px wide (zoom 1, the whole board in frame). VIEW=top for the top view.
// node shoot.js <outdir> <id> [<id> ...]   or ALLBATTLE / ALLDGM in place of the ids. The game must be served (tests/serve.js, port 8766).
const {chromium}=require('playwright');
(async()=>{const out=process.argv[2];let ids=process.argv.slice(3);const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.env.W||420),height:900},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:'+(process.env.PORT||8766)+'/index.html');await p.waitForTimeout(2500);
if(ids[0]==='ALLBATTLE')ids=await p.evaluate(()=>Object.keys(GAME_DATA.maps).filter(k=>{const m=GAME_DATA.maps[k];return !k.startsWith('dgm_')&&!m.arena&&!m.place&&!m.scene&&m.heights.length>=10}));
if(ids[0]==='ALLDGM')ids=await p.evaluate(()=>Object.keys(GAME_DATA.maps).filter(k=>k.startsWith('dgm_')));
await p.evaluate(()=>{const s=[...document.querySelectorAll('button')].find(x=>/Skirmish/.test(x.innerText));if(s)s.click()});await p.waitForTimeout(300);
if(process.env.VIEW==='top')await p.evaluate(()=>{toggleView()});
for(const id of ids){await p.evaluate(id=>{const s=document.getElementById('mapSel');if(![...s.options].some(o=>o.value===id)){const o=document.createElement('option');o.value=id;o.textContent=id;s.appendChild(o)}s.value=id;begin()},id);await p.waitForTimeout(250);await p.evaluate(()=>{ZOOM=1;render()});await p.waitForTimeout(150);
 const el=await p.$('#cv');await el.screenshot({path:out+'/'+id+'.png'});}
console.log('shots',ids.length,'errors',errs.slice(0,3));await b.close()})();
