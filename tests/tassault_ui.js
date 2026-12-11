// Attacking a bordering place with your own party, in the browser: the card, the war warning, the briefing, pressing on after a stage.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tassault_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const e=document.querySelector('#sh-sheet.on');return e?e.innerText.replace(/\n+/g,' | '):''});
const press=re=>p.evaluate(s=>{const x=[...document.querySelectorAll('#sh-sheet.on button')].find(x=>new RegExp(s).test(x.innerText));if(x)x.click();return !!x},re);
const clear=()=>p.evaluate(()=>{GAME_STORY_SCREENS.news.length=0;GAME_STORY_SCREENS.close();const x=[...document.querySelectorAll('#sh-sheet.on button')].find(x=>/Close|Continue|Onward/.test(x.innerText));if(x)x.click()});
for(let i=0;i<4;i++){await clear();await p.waitForTimeout(200)}
const T=await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;C.relState(s).next=1e9;C.attackTick=()=>{};C.checkMoves=()=>{};
  S.joinRank(s,'crown',{force:true});S.promote(s,'crown',{force:true});S.promote(s,'crown',{force:true});s.world.flags.g_orders_crown=1;
  const T=Object.keys(C.NODES).find(id=>!C.NODES[id].hidden&&C.siegeStages(id)===3&&C.ownerOf(s,id)==='crown'&&C.supplyNeighbours(id).some(y=>C.ownerOf(s,y)==='crown'));
  (s.world.nodes[T]=s.world.nodes[T]||{}).owner='broken_banner';C.discover(s,T);s.world.location=T;C.clearAlerts(s);
  Battle.start=o=>{window.__end=o.onEnd};GAME_SHELL.render();GAME_SHELL.nodeSheet(T);return T});
await p.waitForTimeout(500);
let t=await sheet();ok('the place offers an attack that starts a war',/Within reach/.test(t)&&/Attack and start a war/.test(t),t.slice(0,700));
await p.screenshot({path:'/tmp/assault.png'});
await press('Attack and start a war');await p.waitForTimeout(300);
t=await sheet();ok('it asks first',/Start a war\?/.test(t)&&/Not now/.test(t),t.slice(0,400));
await press('Attack and start the war');await p.waitForTimeout(300);
t=await sheet();ok('the briefing for the first stage',/Your attack on .*the walls/.test(t)&&/Start battle/.test(t),t.slice(0,400));
await press('Start battle');await p.waitForTimeout(300);
await p.evaluate(()=>window.__end({won:true,kills:[],survivors:[],rounds:3}));await p.waitForTimeout(800);
for(let i=0;i<6;i++){await p.evaluate(()=>{const x=[...document.querySelectorAll("#vic button")].find(x=>/Next|Continue|Onward|Done|Map/i.test(x.innerText));if(x)x.click()});await p.waitForTimeout(400)}
t=await sheet();ok('after the victory screen you can press on',/Press the attack\?/.test(t)&&/Press on/.test(t)&&/Pull back/.test(t),t.slice(0,400)+' / '+await p.evaluate(()=>(document.querySelector('#vic')||{}).innerText));
await press('^Press on$');await p.waitForTimeout(300);
t=await sheet();ok('the next stage is the inner ward',/the inner ward/.test(t)&&/Start battle/.test(t),t.slice(0,400));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
