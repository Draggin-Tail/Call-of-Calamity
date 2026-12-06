// Beyond the halls, phase 1, in the browser: the tavern card offers a talk with the keeper; topics open by how well the house knows you.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tfolk_talk_ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const sheet=()=>p.evaluate(()=>{const e=document.querySelector('#sh-sheet');return e?e.innerText.replace(/\n+/g,' | '):''});
const click=re=>p.evaluate(src=>{const r=new RegExp(src);const x=[...document.querySelectorAll('#sh-sheet button')].find(x=>r.test(x.innerText));if(x){x.click();return true}return false},re.source);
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
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
