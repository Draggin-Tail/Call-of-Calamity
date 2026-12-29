// Faction life phase B part 2b in the browser: the owed card at the hall, the favor sheet, choosing a piece.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tfaction_favors_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<40;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
await click(/Close|Continue/);
ok('the favors loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.favorMenu&&GAME_CAMPAIGN.validateFavors().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;s.factions.ranks={};S.joinRank(s,'crown',{force:true,leave:true});
  C.discover(s,'crown_keep');s.world.day=40;s.world.location='crown_keep';C.asksAt(s,'crown_keep');s.world.asks.owed.crown=3;GAME_SHELL.render();GAME_SHELL.nodeSheet('crown_keep')});await p.waitForTimeout(400);
let t=await sheet();ok('the hall offers to call in a favor',/Call in a favor/.test(t),t.slice(0,600));
ok('open the sheet',await click(/Call in a favor/));await p.waitForTimeout(300);t=await sheet();
ok('the sheet names the quartermaster and the uses',/Odo Brandle/.test(t),t.slice(0,600));
await p.screenshot({path:process.env.SHOT||'/tmp/fav.png'});
const opened=await click(/gear|order|Order/i);await p.waitForTimeout(300);t=await sheet();
ok('the order lists three pieces',opened&&(await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet .card .stv-slot')].length))===3,t.slice(0,500));
if(process.env.SHOT2)await p.screenshot({path:process.env.SHOT2});
const before=await p.evaluate(()=>JSON.stringify(GAME_SHELL.state().inventory.items));
const picked=await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();const ids=C.favorGear(s).map(g=>g.id);const nm=(GAME_DATA.gear[ids[0]]||{}).name;const row=[...document.querySelectorAll('#sh-sheet .card')].find(x=>nm&&x.querySelector('.stv-slot')&&x.innerText.includes(nm)),x=row&&row.querySelector('button');if(x){x.click();return ids[0]}return null});await p.waitForTimeout(300);
ok('choosing one adds it to the stash and costs a favor',!!picked&&await p.evaluate(id=>{const s=GAME_SHELL.state();return s.inventory.items[id]===1&&GAME_CAMPAIGN.favorsOwed(s,'crown')===2},picked),before);
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
