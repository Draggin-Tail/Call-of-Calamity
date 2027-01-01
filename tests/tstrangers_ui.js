// The strangers on screen (data/strangers.js): each acted scene plays through to its choice and reply, each small meeting plays in the talk box, no faction
// or standing is shown anywhere, leaving one keeps it waiting, and the road fight starts and brings the thanks after a win.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tstrangers_ui.js   (SHOTS=<folder> saves pictures; ONLY=<ids>)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const TELL=/herald|vigil|keeper|watcher|angel|demon|relic|aldous|standing|dossier/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'});
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.roster.forEach(u=>{u.level=40});window.RLM=C.MOVES.filter(m=>m.stranger);C.MOVES.length=0;});
// bring one meeting due, by itself, where it happens
const call=(id,at,prep)=>p.evaluate(([id,at,prep])=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state(),M=s.world.moves||(s.world.moves={crossed:{},fired:{},cancelled:{},pending:null});s.world.wander=null;M.pending=null;M.fired={};M.crossed={};s.world.day=40;s.world.location=at;
  s.world.strangers=Object.assign({did:{rl_stone:1,rl_washing:1,rl_forget:1,rl_barefoot:1,rl_gone:1}},prep||{});delete s.world.strangers.did[id];(s.world.nodes[at]=s.world.nodes[at]||{}).visited=true;s.world.nodes[at].discovered=true;
  C.MOVES.length=0;C.MOVES.push(...RLM.filter(m=>m.id===id||(id==='rl_hoods'&&m.id==='rl_hoods_won')));GAME_SHELL.render();const r=C.checkMoves(s,at);return r&&r.id},[id,at,prep]);
const only=process.env.ONLY&&process.env.ONLY.split(','),want=id=>!only||only.includes(id);
const body=()=>p.evaluate(()=>['scn','tk','ss-sheet','sh-toast'].map(i=>{const e=document.getElementById(i);return e&&e.offsetParent!==null||e&&getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none'?e.innerText:''}).join(' '));
// ---- acted ----
for(const [id,at,pick] of [['rl_stone','kingsway_cross','Put your hand'],['rl_gone','kingsway_cross','Put your ear'],['rl_barefoot','rivermeet','watch the bowl'],['rl_three','rivermeet','Look down'],['rl_hoods','rivermeet','Stand with']]){if(!want(id))continue;
  const r=await call(id,at);ok(id+': comes due',r===id,r);let n=0,seen='',chose=false,title=false;
  await p.waitForTimeout(1500);if(await p.evaluate(()=>!!Battle.sceneState()))title=true;ok(id+': is acted',title);await shot(id+'_0');
  for(let i=0;i<90&&await p.evaluate(()=>!!Battle.sceneState());i++){seen+=' '+await body();const btn=p.locator('#scn button:visible',{hasText:pick});
    if(!chose&&await btn.count()){await shot(id+'_ask');await btn.first().click();chose=true;await p.waitForTimeout(700);await shot(id+'_reply');continue}
    await p.evaluate(()=>{const e=document.querySelector('#scn')||document.body;e.click()});await p.waitForTimeout(350);if(++n===12)await shot(id+'_mid');}
  ok(id+': asks, and ends by itself',chose&&!await p.evaluate(()=>!!Battle.sceneState()));ok(id+': nothing on screen says who they are',!TELL.test(seen),(seen.match(TELL)||[])[0]);
  await p.waitForTimeout(900);const after=await body();ok(id+': and nothing afterwards either',!TELL.test(after),(after.match(TELL)||[])[0]);
  if(id==='rl_hoods'){ok('the fight card is up',/Ash Hoods/.test(after),after.slice(0,200));await shot('rl_hoods_card');await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(2500);
    const foes=await p.evaluate(()=>{const s=GAME_SHELL.state();return s.world.wander.enc.map});ok('the fight starts',await p.evaluate(()=>!!window.__campaignBattle),foes);await shot('rl_hoods_fight');
    await p.evaluate(()=>{Battle.abort&&Battle.abort()});await p.waitForTimeout(800);
    for(let i=0;i<4&&await p.evaluate(()=>!!document.getElementById('vic'));i++){await p.evaluate(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(500)}   // small talks wait until the results are closed
    
    await p.evaluate(()=>{const s=GAME_SHELL.state(),C=GAME_CAMPAIGN;window.__campaignBattle=false;s.world.strangers.did.rl_hoods='fight';s.world.wander=null;s.world.location='rivermeet';s.world.moves.pending='rl_hoods_won';const x=document.querySelector('#sh-sheet .ph button');if(x)x.click();GAME_SHELL.render()});await p.waitForTimeout(1200);
    const t=await body();ok('the thanks play in the talk box',/shoes/.test(t),t.slice(0,160)); await p.evaluate(()=>{const b=document.getElementById('tkLeave');if(b)b.click()});}
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#ss-sheet.on button')].pop();if(b)b.click()});}
// ---- small ----
for(const [id,at,pick,prep] of [['rl_washing','wheatvale','Carry the water'],['rl_forget','wheatvale','already forgotten'],['rl_box','wheatvale','Take the box'],['rl_box_night','golden_reach','Cut the cord',{box:'held',boxDay:30,boxAt:'wheatvale'}],['rl_box_given','rivermeet','It has not been opened',{box:'opened',boxDay:30,boxAt:'wheatvale'}],['rl_chalk','wheatvale','Call the men'],['rl_widow','wheatvale','Tell me about him'],['rl_candle','wheatvale','does he tell you']]){if(!want(id))continue;
  const r=await call(id,at,prep);ok(id+': comes due',r===id,r);await p.waitForTimeout(1100);let seen=await body(),st=await p.evaluate(()=>GAME_SHELL.talkState());ok(id+': plays in the talk box',!!st,JSON.stringify(st));if(!st)continue;
  if(id==='rl_washing'){await p.click('#tkLeave');await p.waitForTimeout(700);ok('left, it does not push itself on you, and still waits',!await p.evaluate(()=>GAME_SHELL.talkState())&&await p.evaluate(()=>GAME_SHELL.state().world.moves.pending)==='rl_washing');
    await p.evaluate(()=>{GAME_SHELL.nodeSheet(GAME_SHELL.state().world.location)});await p.waitForTimeout(500);await shot('rl_washing_waiting');ok('the place says somebody is waiting',await p.evaluate(()=>/lantern woman/i.test(document.getElementById('sh-sheet').innerText)),await p.evaluate(()=>document.getElementById('sh-sheet').innerText.slice(0,300)));
    await p.evaluate(()=>{const x=document.querySelector('#sh-sheet .ph button');if(x)x.click()});await call(id,at,prep);await p.evaluate(()=>{GAME_STORY_SCREENS.news.length=0});await p.waitForTimeout(300);await p.evaluate(()=>GAME_SHELL.nodeSheet('wheatvale'));await p.waitForTimeout(400);await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-sheet button')].find(b=>/^(Answer|Talk|Carry the water)/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(700);
    st=await p.evaluate(()=>GAME_SHELL.talkState());ok('and can be taken up again from there',!!st||await p.evaluate(()=>GAME_SHELL.state().world.strangers.did.rl_washing==='carry'));if(!st)continue;}
  for(let i=0;i<8;i++){await p.evaluate(()=>GAME_SHELL.talkTap());await p.waitForTimeout(80);if(i===1)await shot(id+'_line')}await shot(id+'_ask');
  await p.locator('#tk button',{hasText:pick}).first().click();await p.waitForTimeout(300);seen+=await body();await shot(id+'_reply');
  for(let i=0;i<8&&await p.evaluate(()=>!!GAME_SHELL.talkState());i++){await p.evaluate(()=>GAME_SHELL.talkTap());await p.waitForTimeout(100)}
  await p.waitForTimeout(600);seen+=await body();ok(id+': ends, answered',!await p.evaluate(()=>!!GAME_SHELL.talkState())&&await p.evaluate(id=>GAME_SHELL.state().world.strangers.did[id]!==undefined,id));ok(id+': nothing on screen says who they are',!TELL.test(seen),(seen.match(TELL)||[])[0]);
  if(id==='rl_box_night')ok('the purse is shown as gold',/gold/.test(seen));
  await p.evaluate(()=>{for(const b of document.querySelectorAll('#ss-sheet.on button'))if(/OK|Close/.test(b.textContent)){b.click();break}});await p.waitForTimeout(200);}
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
