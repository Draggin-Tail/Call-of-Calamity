// War news on screen: major news pops up, halts a long journey, and the player can find out how to take part in a war.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node talerts_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const e=document.querySelector('#sh-sheet.on');return e?e.innerText.replace(/\n+/g,' | '):''});
const press=re=>p.evaluate(s=>{const x=[...document.querySelectorAll('#sh-sheet.on button')].find(x=>new RegExp(s).test(x.innerText));if(x)x.click();return !!x},re);
const clear=()=>p.evaluate(()=>{GAME_STORY_SCREENS.news.length=0;GAME_STORY_SCREENS.close();const x=[...document.querySelectorAll('#sh-sheet.on button')].find(x=>/Close|Continue|Onward/.test(x.innerText));if(x)x.click()});
for(let i=0;i<4;i++){await clear();await p.waitForTimeout(200)}
// quiet roads, no AI moves of its own
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;C.relState(s).next=1e9;C.rollWander=()=>null;C.attackTick=()=>{};C.checkMoves=()=>{};GAME_SAVE.joinRank(s,'crown',{force:true});C.clearAlerts(s)});
ok('quiet news (the roads only) raises nothing',await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();C.relNews(s,'A quarrel over tolls.','incident');C.relNews(s,'Men are called in.','attack',{quiet:true});return C.alerts(s).length===0}));
// news that comes while you stand still pops up
ok('a war between two other factions raises nothing (your faction is not in it)',await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();C.relDeclareWar(s,'synod','syndicate');return C.alerts(s).length===0&&s.world.rel.news.some(n=>n.kind==='war'&&!n.pop)}));
await p.evaluate(()=>GAME_CAMPAIGN.clearAlerts(GAME_SHELL.state()));
await p.evaluate(()=>GAME_CAMPAIGN.relDeclareWar(GAME_SHELL.state(),'crown','broken_banner'));await p.waitForTimeout(900);
let t=await sheet();ok('a declaration of war pops up',/has declared war on/.test(t),t.slice(0,300));
await press('^Continue$');await p.waitForTimeout(900);
ok('...and only once',!/has declared war/.test(await sheet()),await sheet());
// a long journey halts when an attack is announced on the way
for(let i=0;i<3;i++){await clear();await p.waitForTimeout(200)}
const J=await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();const from=s.world.location;const a=Object.keys(C.NODES[from].links)[0];const c=Object.keys(C.NODES[a].links).find(x=>x!==from);[a,c].forEach(x=>C.discover(s,x));
  Object.keys(s.world.flags);[a,c].forEach(x=>s.world.flags['gate_'+x]=1);s.world.rbNext=1e9;
  const tr=C.travel;let n=0;C.travel=function(st,to){const r=tr.apply(this,arguments);if(r.ok&&!n++){r.events=[];C.attackTick=()=>{};C.relNews(st,'The Royalist Crown is massing to take the Lowmeadows.','attack',{at:to})}return r};
  GAME_SHELL.travelPath([a,c]);return {from,a,c}});
await p.waitForTimeout(1800);
t=await sheet();ok('the journey halts on the news',/Lowmeadows/.test(t)&&/Continue the journey/.test(t)&&/Stop here/.test(t),t.slice(0,400));
ok('...with the party still part way',await p.evaluate(J=>GAME_SHELL.state().world.location===J.a,J));
await press('Continue the journey');await p.waitForTimeout(1800);
ok('continuing finishes the journey',await p.evaluate(J=>GAME_SHELL.state().world.location===J.c,J));
// an attack under way shows on the Factions tab with when and how to take part
for(let i=0;i<4;i++){await clear();await p.waitForTimeout(200)}
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();const r=C.attackState?C.attackState(s):s.world.atk||(s.world.atk={list:[],last:{},fails:{},seq:0});s.world.atk.list.push({n:99,by:'crown',on:'broken_banner',target:'lowmeadows',from:'wayfarers_rest',day:s.world.day,lands:s.world.day+7,stage:0,stages:1});C.discover(s,'lowmeadows');C.clearAlerts(s)});
const tab=async n=>{for(const x of await p.$$('#sh-col button'))if((await x.innerText()).trim().startsWith(n)){await x.click();break}await p.waitForTimeout(500)};
await p.evaluate(()=>{const s=GAME_SHELL.state();GAME_SAVE.leaveRank(s,'crown');GAME_SHELL.render()});
await tab('Factions');
const main=()=>p.evaluate(()=>document.querySelector('#sh-main').innerText.replace(/\n+/g,' | '));
t=await main();ok('Fighting now lists the attack and what you can do',/Fighting now/.test(t)&&/Lowmeadows/.test(t)&&/lands in 7 days/.test(t)&&/fight for either side/.test(t),t.slice(0,600));
ok('an unsworn player is told how to take part',/Taking part in wars/.test(t));
// sworn, low rank: what is missing
await p.evaluate(()=>{const s=GAME_SHELL.state();GAME_SAVE.joinRank(s,'crown',{force:true});GAME_SHELL.render()});await p.waitForTimeout(300);
t=await main();ok('a sworn officer sees what an order needs',/Taking part in wars/.test(t)&&/Banneret/.test(t)&&/At war: with the/.test(t),t.slice(0,900));
await p.screenshot({path:'/tmp/factions.png',fullPage:true});
await p.evaluate(()=>{const s=GAME_SHELL.state();GAME_SAVE.promote(s,'crown',{force:true});GAME_SAVE.promote(s,'crown',{force:true})});await p.waitForTimeout(900);
t=await sheet();ok('reaching the rank says you can now order attacks',/order attacks/.test(t),t.slice(0,300));
await p.screenshot({path:'/tmp/alert.png'});
await press('^Continue$');await p.waitForTimeout(300);
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.location='crown_keep';GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(400);
t=await sheet();ok('the order card is on the hall\'s own sheet',/Order an attack/.test(t),t.slice(0,700));
await p.screenshot({path:'/tmp/hall.png'});
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
