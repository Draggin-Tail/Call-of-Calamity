// Hollowcrest, part A, on screen (data/hollowcrest.js): the letter, the arrival, the Legion at the gate, both nights start as they should, the day's jobs, Nolan.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node thollowcrest_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const NEVER=/\bangel|\bdemon|calamity/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}),st=f=>p.evaluate(f);
await st(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.inventory.gold=900;s.roster.forEach(u=>{u.level=40});const k=C.MOVES.filter(m=>/^hc_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...k);s.world.moves={crossed:{},fired:{},cancelled:{},pending:null}});
const arrive=(at,days)=>p.evaluate(([at,days])=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.location=at;s.world.day+=days;const n=s.world.nodes[at]=s.world.nodes[at]||{};n.visited=n.discovered=true;const r=C.checkMoves(s,at);GAME_SHELL.render();return r&&r.id},[at,days]);
const text=()=>st(()=>['scn','tk','ss-sheet'].map(i=>{const e=document.getElementById(i);return e&&getComputedStyle(e).display!=='none'?e.innerText:''}).join(' '));
async function scene(id,pick,re){let seen='',chose=false;await p.waitForTimeout(1600);ok(id+': is acted',await st(()=>!!Battle.sceneState()));
  for(let i=0;i<110&&await st(()=>!!Battle.sceneState());i++){if(chose&&id==='hc_arrive'&&/\bdusk\b/i.test(await text()))break;if(chose&&id==='hc_steps'&&/\bnight\b/i.test(await st(()=>{const e=document.querySelector('#scn .lbt');return e?e.innerText:''})))break;seen+=' '+await text();const btn=p.locator('#scn button:visible',{hasText:pick});
    if(!chose&&await btn.count()){await shot(id+'_ask');await btn.first().click();chose=true;await p.waitForTimeout(600);await shot(id+'_reply');continue}
    await st(()=>{(document.querySelector('#scn')||document.body).click()});await p.waitForTimeout(330);if([3,7,11,15].includes(i))await shot(id+'_'+i)}
  ok(id+': asks, and ends',chose&&(/^hc_(arrive|steps)$/.test(id)||!await st(()=>!!Battle.sceneState())));const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(900)}
async function small(id,pick,re){await p.waitForTimeout(700);const on=await st(()=>GAME_SHELL.talkState());ok(id+': plays in the talk box',!!on,(await text()).slice(0,150));if(!on)return;let seen=await text();
  for(let i=0;i<8;i++){await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(80);seen+=await text()}await shot(id+'_ask');await p.locator('#tk button',{hasText:pick}).first().click();await p.waitForTimeout(300);
  for(let i=0;i<8&&await st(()=>!!GAME_SHELL.talkState());i++){seen+=await text();if(!i)await shot(id+'_reply');await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(100)}const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(500)}
const shut=()=>st(()=>{const b=[...document.querySelectorAll('#ss-sheet.on button')].find(b=>/^(OK|Close|✕|Done)/.test(b.textContent));if(b)b.click()});
await st(()=>{const s=GAME_SHELL.state();s.world.day=80;s.world.moth={state:'woke',given:'vigil',seen:{keepers:1,vigil:1,heralds:1}};s.world.secret={side:'vigil',rank:1,day:50};s.world.vroad={step:6,last:70,did:{}}});
const results=async()=>{for(let i=0;i<4&&await st(()=>!!document.getElementById('vic'));i++){await st(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(400)}await p.waitForTimeout(900)};
const battle=async(n,chk)=>{await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(3200);ok(n+': the fight starts',await st(()=>!!window.__campaignBattle));await shot(n+'_fight');ok(n+': '+chk[0],await st(chk[1]))};
ok('the letter',await arrive('rivermeet',1)==='hc_letter');await small('hc_letter','Why would deserters');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/^Map/.test(b.textContent.trim()));if(b)b.click()});
const jump=async(id,set)=>{await p.evaluate(([id,set])=>{const s=GAME_SHELL.state(),m=s.world.moves;Object.assign(s.world.hollow,set||{});s.world.location='hollowcrest';const n=s.world.nodes.hollowcrest=s.world.nodes.hollowcrest||{};n.visited=n.discovered=true;delete m.fired[id];m.crossed[id]=s.world.day;m.pending=id;GAME_SHELL.render()},[id,set]);await p.waitForTimeout(400)};
ok('the arrival',await arrive('hollowcrest',9)==='hc_arrive');await p.waitForTimeout(200);await scene('hc_arrive','Ask how many');await scene('hc_parley','Take your places');
await battle('gate',['the party is inside, on six tiles of gateway to hold',()=>OBJ.type==='hold'&&OBJ.set.size===6&&units.filter(u=>u.team==='P').every(u=>u.y<=6)]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();
const waits=async(n,re)=>{await p.waitForTimeout(700);const t=await text();ok(n,re.test(t),t.slice(0,150));await shot(n.replace(/ /g,'_'));await st(()=>{const b=document.getElementById('tkLeave');if(b)b.click()});await p.waitForTimeout(400)};await waits('lost, and asked again',/goat asleep/);
await jump('hc_dawn',{step:3,jobs:[],lost:undefined});await st(()=>{GAME_SHELL.state().world.wander=null});await small('hc_dawn','See to the wounded');await shut();await small('hc_noon','Mend the gate');await shut();await scene('hc_nolan','stand the watch');await shut();await small('hc_sally','Go down');
await battle('rams',['three rams, and nobody behind',()=>units.filter(u=>u.tag==='target').length===3&&!(BATTLE.extras.spawns||[]).length&&!BATTLE.wounded]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await waits('thrown back, and asked again',/lamp in the north window/);
await jump('hc_rams',{step:7,nolan:'stand',lost:undefined});await small('hc_rams','Ask Haldis');
await scene('hc_steps','Say nothing until');await scene('hc_breach','Get away from the door');
await battle('last',['Haldis and two old hands before the little door',()=>/^Haldis/.test(BOSS.state().u.n)&&units.filter(u=>u.baseTeam==='E'&&!u.obj).length===3]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await waits('beaten and asked again',/dragged you back/);
await jump('hc_after',{step:9,told:false,haldis:true,lost:undefined});await st(()=>{GAME_SHELL.state().world.wander=null});await scene('hc_after','There is a place for you');
await small('hc_road','Why do you ask');await p.waitForTimeout(900);ok('the cord is shown as a find',/Cord of Hollowcrest/i.test(await st(()=>(document.getElementById('rare')||document.body).innerText)));await shot('cord');await st(()=>{const b=document.querySelector('#rare button');if(b)b.click()});await p.waitForTimeout(500);await shut();
ok('the handshake',await arrive('rivermeet',4)==='hc_rank');await small('hc_rank','Who has the other');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/Journal/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(600);ok('the Journal says what they are now',/Sentinel, in secret/i.test(await st(()=>document.getElementById('sh-col').innerText)));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
