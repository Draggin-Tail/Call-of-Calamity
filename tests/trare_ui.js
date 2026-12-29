// The pop-up for a unique or mythic item just gained (C.rareNews in uniques.js, rareDraw in shell.js).
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node trare_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const text=()=>p.evaluate(()=>{const e=document.getElementById('rare');return e?e.innerText:''}),shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'});
const give=ids=>p.evaluate(ids=>{const s=GAME_SHELL.state();ids.forEach(i=>s.inventory.items[i]=(s.inventory.items[i]||0)+1);GAME_SHELL.render()},ids);
const next=()=>p.click('#rare button');
await p.evaluate(()=>{GAME_SHELL.state().world.flags.guide_off=1;GAME_SHELL.render()});await p.waitForTimeout(300);
ok('a new game shows nothing',await text()==='');
await give(['iron_sword']);await p.waitForTimeout(300);ok('an ordinary item shows nothing',await text()==='');
await p.evaluate(()=>{window.__campaignBattle=true});await give(['rat_kings_tooth','stairbreaker']);await p.waitForTimeout(400);
ok('it waits while a battle or scene is on',await text()==='');
await p.evaluate(()=>{window.__campaignBattle=false});await p.waitForTimeout(900);
let t=await text();ok('then the mythic comes first',/Mythic item acquired/i.test(t)&&/Stairbreaker/.test(t)&&/Next/.test(t),t.slice(0,200));await shot('mythic');
await p.mouse.click(5,5);ok('a tap outside does not close it',/Stairbreaker/.test(await text()));
await next();await p.waitForTimeout(100);t=await text();ok('the unique follows',/Unique item acquired/i.test(t)&&/Rat King/.test(t),t.slice(0,200));
await p.evaluate(()=>document.querySelector('#rare button').click());ok('a tap in the first moment does not close it',/Rat King/.test(await text()));await shot('unique');
await p.waitForTimeout(500);await next();await p.waitForTimeout(400);ok('then it is over',await text()==='');
await p.evaluate(()=>GAME_SHELL.render());await p.waitForTimeout(300);ok('and is not shown again',await text()==='');
ok('wearing one is not news, a second one is, and so is one got again after a sale',await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=JSON.parse(JSON.stringify(GAME_SHELL.state())),I=s.inventory.items,id='rat_kings_tooth';
  delete I[id];s.roster[0].gear.Accessory=id;const a=C.rareNews(s).length;I[id]=1;const b=C.rareNews(s).join();C.rareShown(s,id);delete I[id];C.rareNews(s);I[id]=1;return a===0&&b===id&&C.rareNews(s).join()===id}));
ok('an old save starts with all it holds as shown',await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(GAME_SHELL.state()));delete s.world.rareSeen;const r=GAME_SAVE.repair(s).state;return r.world.rareSeen.stairbreaker===1&&GAME_CAMPAIGN.rareNews(r).length===0}));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
