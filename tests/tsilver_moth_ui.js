// The silver moth on screen (data/silver_moth.js): the road gives way, the hall fight really starts and its end brings the moth, a cup at the tavern turns
// into the dream, the three visits play, the question, the secret in the Journal, and a hunt. Names stay unsaid until the visits.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tsilver_moth_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const EARLY=/herald|vigil|keeper|teague|averil|aldous/i,NEVER=/\bangel|\bdemon|calamity/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}),st=f=>p.evaluate(f);
await st(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.inventory.gold=900;s.roster.forEach(u=>{u.level=40});const k=C.MOVES.filter(m=>/^rm_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...k);s.world.moves={crossed:{},fired:{},cancelled:{},pending:null}});
const arrive=(at,days)=>p.evaluate(([at,days])=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.location=at;s.world.day+=days;const n=s.world.nodes[at]=s.world.nodes[at]||{};n.visited=n.discovered=true;const r=C.checkMoves(s,at);GAME_SHELL.render();return r&&r.id},[at,days]);
const text=()=>st(()=>['scn','tk','ss-sheet'].map(i=>{const e=document.getElementById(i);return e&&getComputedStyle(e).display!=='none'?e.innerText:''}).join(' '));
async function scene(id,pick,re){let seen='',chose=false;await p.waitForTimeout(1600);ok(id+': is acted',await st(()=>!!Battle.sceneState()));
  for(let i=0;i<110&&await st(()=>!!Battle.sceneState());i++){seen+=' '+await text();const btn=p.locator('#scn button:visible',{hasText:pick});
    if(!chose&&await btn.count()){await shot(id+'_ask');await btn.first().click();chose=true;await p.waitForTimeout(600);await shot(id+'_reply');continue}
    await st(()=>{(document.querySelector('#scn')||document.body).click()});await p.waitForTimeout(330);if(i===7||i===13)await shot(id+'_'+i)}
  ok(id+': asks, and ends',chose&&!await st(()=>!!Battle.sceneState()));const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(900)}
async function small(id,pick,re){await p.waitForTimeout(700);const on=await st(()=>GAME_SHELL.talkState());ok(id+': plays in the talk box',!!on,(await text()).slice(0,150));if(!on)return;let seen=await text();
  for(let i=0;i<8;i++){await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(80);seen+=await text()}await shot(id+'_ask');await p.locator('#tk button',{hasText:pick}).first().click();await p.waitForTimeout(300);
  for(let i=0;i<8&&await st(()=>!!GAME_SHELL.talkState());i++){seen+=await text();if(!i)await shot(id+'_reply');await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(100)}const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(500)}
const shut=()=>st(()=>{const b=[...document.querySelectorAll('#ss-sheet.on button')].find(b=>/^(OK|Close|✕|Done)/.test(b.textContent));if(b)b.click()});
ok('the road gives way',await arrive('golden_reach',5)==='rm_fall');await scene('rm_fall','Get up',EARLY);
ok('the fight card is up',/Hall Below/i.test(await text()),(await text()).slice(0,200));await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(2600);ok('the fight starts',await st(()=>!!window.__campaignBattle));await shot('rm_hall_fight');
await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await shot('rm_hall_over');
ok('its end leaves them with the moth',await st(()=>{const m=GAME_SHELL.state().world.moth;return m.state==='held'&&!GAME_SHELL.state().world.wander}),JSON.stringify(await st(()=>GAME_SHELL.state().world.moth)));
ok('the results come first',await st(()=>!!document.getElementById('vic')&&!GAME_SHELL.talkState()));
for(let i=0;i<4&&await st(()=>!!document.getElementById('vic'));i++){await st(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(400)}await p.waitForTimeout(900);
await small('rm_moth','somewhere safe',EARLY);await shut();
await arrive('rivermeet',1);await p.waitForTimeout(500);await st(()=>GAME_SHELL.nodeSheet('rivermeet'));await p.waitForTimeout(500);const gold=await st(()=>GAME_SHELL.state().inventory.gold);
await st(()=>{const b=[...document.querySelectorAll('#sh-sheet button')].find(b=>/Sit down for a cup/.test(b.textContent));if(b)b.click()});await scene('rm_dream','Open your hand',EARLY);ok('the cup was never paid for',await st(()=>GAME_SHELL.state().inventory.gold)===gold);
await shut();await small('rm_wake','Show them',EARLY);await shut();
const seen=[];for(const pick of [0,1,2]){const id=await arrive('rivermeet',3);seen.push(id);const L={rm_keepers:'Why not',rm_vigil:'How is your mother',rm_heralds:'Ask Brother Aldous'}[id];ok('visit '+(pick+1)+' comes',!!L,id);if(!L)break;await scene(id,L);await shut()}
ok('all three',new Set(seen).size===3,seen.join());ok('the question',await arrive('rivermeet',3)==='rm_answer');await small('rm_answer','Send word to Averil');await shut();await small('rm_give','Keep it');await shut();
ok('a secret rank',await st(()=>GAME_SHELL.state().world.secret&&GAME_SHELL.state().world.secret.side==='vigil'));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/Journal/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(600);const j=await st(()=>document.getElementById('sh-col').innerText);ok('the Journal keeps it to the player',/only you know/i.test(j)&&/Watcher, in secret/.test(j),j.slice(0,200));await shot('journal');
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/^Map/.test(b.textContent.trim()));if(b)b.click()});
ok('and then they come for it',await arrive('rivermeet',9)==='rm_hunt');await small('rm_hunt','Stand your ground');ok('a fight card',/They want the moth/i.test(await text()));await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(2600);await shot('rm_hunt_fight');ok('which starts',await st(()=>!!window.__campaignBattle));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
