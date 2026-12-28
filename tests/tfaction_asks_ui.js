// Faction life phase B part 1 in the browser: a summons card at the hall and the report to the mentor; a favor asked and agreed.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tfaction_asks_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<40;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the life data loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.LIFE&&GAME_CAMPAIGN.validateLife().length===0));
await click(/Close|Continue/);
ok('the asks data loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.ASKS&&GAME_CAMPAIGN.validateAsks().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.factions.ranks={};S.joinRank(s,'crown',{force:true,leave:true});S.promote(s,'crown',{force:true});
  Object.keys(C.NODES).filter(i=>!C.NODES[i].hidden).forEach(i=>C.discover(s,i));s.world.day=40;s.world.location='wayfarers_rest';
  for(let i=0;i<150&&!C.summonsOpen(s);i++){s.world.day++;C.relTick(s)}
  s.world.location='crown_keep';GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(400);
let t=await sheet();ok('the hall shows a summons card',/Summoned/.test(t)&&/Report to Captain Harte/.test(t),t.slice(0,600));
await p.screenshot({path:process.env.SHOT||'/tmp/asks.png'});
// the summons is on the map and in the Journal
const go=async n=>{await p.evaluate(n=>[...document.querySelectorAll('#sh-col button')].find(x=>x.innerText.trim().startsWith(n)).click(),n);await p.waitForTimeout(400)};
const col=()=>p.evaluate(()=>document.querySelector('#sh-col').innerText.replace(/\n+/g,' | '));
ok('the hall is marked for the summons',/Your next step is here/i.test(t)&&/Summoned by Captain Harte/.test(t),t.slice(0,400));
await click(/^Close$/);await go('Journal');t=await col();ok('the Journal lists the summons with its days',/Summoned/.test(t)&&/Captain Harte has sent for you/.test(t)&&/days? left/.test(t),t.slice(0,500));
await p.evaluate(()=>GAME_SHELL.nodeSheet('crown_keep'));await p.waitForTimeout(300);
ok('reporting opens the mentor\'s words',await click(/Report to Captain Harte/));await p.waitForTimeout(300);t=await sheet();ok('...with a line',/Captain Harte/.test(t)&&/think the better of you/.test(t),t.slice(0,400));
ok('back to the hall',await click(/^Back$/));await p.waitForTimeout(300);t=await sheet();ok('the card is gone',!/Report to Captain Harte/.test(t));
await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.day+=1;GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(300);t=await sheet();
ok('a favor is asked',/asks a favor/.test(t)&&/Agree to go to/.test(t),t.slice(0,600));
ok('agreeing',await click(/Agree to go to/));await p.waitForTimeout(300);t=await sheet();ok('...the hall remembers it',/A favor you agreed to/.test(t),t.slice(0,500));
// the place the favor sends you to is marked on the map, and says why; the mark goes when the favor does
const mark=()=>p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state(),v=C.favorOpen(s);window.__fav=window.__fav||v;const n=C.NODES[window.__fav.at],b=document.querySelector('button.n[aria-label="'+n.name+'"]');
  const q=b&&[...document.querySelectorAll('.qm')].find(x=>x.style.left===b.style.left&&x.style.top===b.style.top);return{place:!!b,cls:q?q.className:'',why:q?q.title:'',who:window.__fav.who}});
await click(/^Close$/);await p.evaluate(()=>[...document.querySelectorAll('#sh-col button')].find(x=>x.innerText.trim()==='Map').click());await p.waitForTimeout(400);
let m=await mark();ok('the favor\'s place has a next-step marker on the map',m.place&&/q-goal/.test(m.cls)&&m.why.includes('A favor for '+m.who),JSON.stringify(m));
await p.evaluate(()=>GAME_SHELL.nodeSheet(window.__fav.at));await p.waitForTimeout(300);t=await sheet();ok('...and its sheet says why',/Your next step is here/i.test(t)&&/A favor for/.test(t),t.slice(0,400));
await click(/^Close$/);await go('Journal');t=await col();ok('the Journal lists the favor with its days',/A favor for/.test(t)&&/40 days left/.test(t),t.slice(0,500));await go('Map');
await p.evaluate(()=>{GAME_CAMPAIGN.asksApi.sync(GAME_SHELL.state()).favor=null;GAME_SHELL.render()});await p.waitForTimeout(300);
m=await mark();ok('the marker goes when the favor is over',m.place&&!m.why.includes('A favor for'),JSON.stringify(m));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
