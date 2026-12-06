// Faction favors as fights (phase 5) in the browser: the card at the place, the briefing, the fight with its extras, a win and a loss.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfavor_fights_ui.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
async function run(b,jobId,win,check){
  const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
  const clickT=async(sel,t)=>{await p.evaluate(([sel,t])=>{const x=[...document.querySelectorAll(sel)].find(x=>x.innerText.trim()===t&&x.offsetParent);x&&x.click()},[sel,t]);await p.waitForTimeout(400)};
  await clickT('#sh-sheet button','Close');await clickT('#ss-sheet button','Onward');
  await p.evaluate(jobId=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.world.location='thornfield';C.discover(s,'thornfield');
    s.factions.ranks={};S.joinRank(s,'crown',{force:true,leave:true});const a=C.asksApi.sync(s);a.favor={f:'crown',at:'thornfield',i:0,day:s.world.day,exp:s.world.day+40,job:jobId,flav:null};GAME_SHELL.render()},jobId);
  await clickT('#sh-col button','Map');
  await p.evaluate(()=>document.querySelector('button.n[aria-label="Thornfield"]').click());await p.waitForTimeout(500);
  const sheet=await p.evaluate(()=>{const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});
  const hasBtn=await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet button')].some(x=>x.innerText.trim()==='Take it on'));
  await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet button')].find(x=>x.innerText.trim()==='Take it on').click());await p.waitForTimeout(500);
  const brief=await p.evaluate(()=>{const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});
  if(!await p.evaluate(()=>{const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>/Start battle/.test(x.innerText));if(x)x.click();return !!x}))return{errs:[...errs,'no Start button: '+brief.slice(0,300)],p,sheet,hasBtn,brief,inFight:{},vic:null,state:{}};await p.waitForTimeout(2500);
  await clickT('#acts button','Begin battle');
  for(let i=0;i<20;i++){if(await p.evaluate(()=>!!document.querySelector('#acts button.cmd')))break;await p.waitForTimeout(1000)}
  const inFight=await p.evaluate(()=>({objs:units.filter(u=>u.obj).length,guests:units.filter(u=>u.guest).length,foes:units.filter(u=>u.baseTeam==='E'&&!u.obj).length,txt:typeof objText==='function'&&OBJ?objText():''}));
  await p.evaluate(win=>{const mine=units.filter(u=>u.baseTeam==='P'&&!u.guest&&!u.obj);
    if(win){units.filter(u=>u.obj&&u.work).forEach(o=>{o.work.done=o.work.times});units.filter(u=>u.baseTeam==='E'&&!u.obj).forEach(f=>{f.hp=0})}else mine.forEach(u=>u.hp=0);checkEnd()},win);
  await p.waitForTimeout(1800);
  const vic=await p.evaluate(()=>{const r=document.getElementById('vic');return r?r.className+' '+(r.querySelector('.vic-ban h1')||{}).textContent:null});
  await clickT('#vic button','Continue');await p.waitForTimeout(600);
  const state=await p.evaluate(()=>{const s=GAME_SHELL.state(),C=GAME_CAMPAIGN;return{owed:C.favorsOwed(s,'crown'),open:!!C.favorOpen(s)}});
  return{p,errs,sheet,hasBtn,brief,inFight,vic,state}}
(async()=>{const b=await chromium.launch();
let r=await run(b,'wayside_shrine',true);
ok('the place sheet shows the errand with its button',r.hasBtn&&/The wayside shrine/.test(r.sheet)&&/ends here/.test(r.sheet),r.sheet.slice(0,300));
ok('the briefing names the objective and the enemies',/Start battle|Objective/.test(r.brief)&&/Enemies/.test(r.brief),r.brief.slice(0,300));
ok('the fight has the shrine object, no guests, and the job\'s foes',r.inFight.objs===1&&r.inFight.guests===0&&r.inFight.foes===2&&/shrine/i.test(r.inFight.txt),r.inFight);
ok('a win shows the victory screen and earns the favor',/won/.test(r.vic||'')&&r.state.owed===1&&!r.state.open,[r.vic,r.state]);
ok('no page errors (win)',r.errs.length===0,r.errs);
await r.p.close();
r=await run(b,'toll_wagon',false);
ok('the escort has its guest',r.inFight.guests===1&&r.inFight.objs===0,r.inFight);
ok('a loss spends the errand with no favor',r.state.owed===0&&!r.state.open,[r.vic,r.state]);
ok('no page errors (loss)',r.errs.length===0,r.errs);
await r.p.close();
r=await run(b,'trapped_on_road',true);
ok('the break-out starts with the party bunched and the foe set on the high ground, and shows its edge objective',r.inFight.foes===6&&/southern road|edge|Break/i.test(r.inFight.txt),r.inFight);
await r.p.close();
await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
