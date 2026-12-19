// Beyond the halls, phase 1, in the browser: the tavern card offers a talk with the keeper; topics open by how well the house knows you.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tfolk_talk_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const k=document.querySelector('#tk');if(k)return k.dataset.all;const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});   // a talk plays in the talk box (phase 5): read its whole transcript
const click=async re=>{for(let i=0;i<30;i++){const r=await p.evaluate(src=>{const r=new RegExp(src),k=document.querySelector('#tk'),ts=GAME_SHELL.talkState&&GAME_SHELL.talkState();if(k&&ts&&ts.typing){GAME_SHELL.talkTap();return 2}const pool=k?[...k.querySelectorAll('.ch button')]:[...document.querySelectorAll('#sh-sheet button')];const x=pool.find(x=>r.test(x.textContent));if(x){x.click();return 1}if(k&&!pool.length){GAME_SHELL.talkTap();return 2}return 0},re.source);if(r===1)return true;if(r===0)return false;await p.waitForTimeout(40)}return false};   // in the talk box, tap through to the choices first
ok('the life data loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.LIFE&&GAME_CAMPAIGN.validateLife().length===0));
await click(/Close|Continue/);
ok('the folk data loaded in the page',await p.evaluate(()=>!!GAME_CAMPAIGN.FOLK&&GAME_CAMPAIGN.validateFolk().length===0));
await click(/Close|Continue/);
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.rbNext=1e9;C.discover(s,'wayfarers_rest');s.world.location='wayfarers_rest';s.world.tvKnown=s.world.tvKnown||{};s.world.tvKnown.wayfarers_rest=7;s.world.day++;GAME_SHELL.render();GAME_SHELL.nodeSheet('wayfarers_rest')});await p.waitForTimeout(300);
let t=await sheet();const K=await p.evaluate(()=>GAME_CAMPAIGN.KEEPERS.wayfarers_rest.name);
ok('the tavern card has a talk button',new RegExp('Talk with '+K).test(t),t.slice(0,600));
ok('it opens',await click(new RegExp('Talk with '+K)));await p.waitForTimeout(300);t=await sheet();
ok('...with the keeper and how well they know you',t.includes(K)&&/a regular here/.test(t),t.slice(0,500));
ok('...and five topics',/Ask who they are/.test(t)&&/Ask what they believe/.test(t)&&/Ask why they stay/.test(t)&&/Ask about the people/.test(t)&&/(war|quiet)/.test(t),t.slice(0,700));
ok('a topic can be asked',await click(/Ask what they believe/));await p.waitForTimeout(300);t=await sheet();
ok('...and gives their words and a dossier note',/Added to your dossier/.test(t)&&/Ask what they believe \(heard\)/.test(t),t.slice(0,700));
await p.screenshot({path:process.env.SHOT||'/tmp/folk.png'});
ok('...and a way back',await click(/^Back$/));await p.waitForTimeout(300);t=await sheet();ok('...to the place sheet',/The tavern/.test(t));
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();let d=s.world.day,q=null;for(let i=0;i<60&&!q;i++){d++;s.world.day=d;q=C.NPCS.maren.route.find(r=>C.NODES[r]&&C.npcAt(s,r).some(n=>n.id==='maren'))}C.discover(s,q);s.world.location=q;s.world.npcMet={maren:1};GAME_SHELL.render();GAME_SHELL.nodeSheet(q)});await p.waitForTimeout(300);
t=await sheet();ok('a wanderer on the road offers a talk',/Ask Sister Maren about themselves/.test(t),t.slice(0,500));
ok('it opens',await click(/Ask Sister Maren about themselves/));await p.waitForTimeout(300);t=await sheet();
ok('...with a stranger-to-friend word and topics',/a face they know/.test(t)&&/Ask who they are/.test(t),t.slice(0,500));
ok('a topic can be asked',await click(/Ask why they stay/));await p.waitForTimeout(300);t=await sheet();ok('...and answered',/Added to your dossier/.test(t),t.slice(0,500));
await p.screenshot({path:process.env.SHOT2||'/tmp/folk2.png'});
await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state(),R=C.REGULARS.hesk;let d=s.world.day;for(let i=0;i<120;i++){d++;s.world.day=d;if(C.regularAt(s,R.at))break}C.discover(s,R.at);s.world.location=R.at;GAME_SHELL.render();GAME_SHELL.nodeSheet(R.at)});await p.waitForTimeout(300);
t=await sheet();ok('a regular at their table offers a talk',/Ask Wilmot Hesk about themselves/.test(t),t.slice(0,500));
ok('...and it opens a topic',await click(/Ask Wilmot Hesk about themselves/)&&(await p.waitForTimeout(300),await click(/Ask who they are/)));await p.waitForTimeout(300);t=await sheet();ok('...with an answer',/Added to your dossier/.test(t),t.slice(0,400));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
