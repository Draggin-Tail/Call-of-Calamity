// The Sleeping Seed, on screen (data/hollow_vale.js): the lead, the valley, supper, the gate, the edge, Bess's three answers, the threshing yard, the snow and the letter.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node thollow_vale_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const NEXT={hv_arrive:/evening/i,hv_supper:/night/i,hv_knows:/dawn/i};
const NEVER=/\bangel|\bdemon|calamity/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}),st=f=>p.evaluate(f);
await st(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.inventory.gold=900;s.roster.forEach(u=>{u.level=40});const k=C.MOVES.filter(m=>/^hv_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...k);s.world.moves={crossed:{},fired:{},cancelled:{},pending:null}});
const arrive=(at,days)=>p.evaluate(([at,days])=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.location=at;s.world.day+=days;const n=s.world.nodes[at]=s.world.nodes[at]||{};n.visited=n.discovered=true;const r=C.checkMoves(s,at);GAME_SHELL.render();return r&&r.id},[at,days]);
const text=()=>st(()=>['scn','tk','ss-sheet'].map(i=>{const e=document.getElementById(i);return e&&getComputedStyle(e).display!=='none'?e.innerText:''}).join(' '));
async function scene(id,pick,re){let seen='',chose=false;await p.waitForTimeout(1600);ok(id+': is acted',await st(()=>!!Battle.sceneState()));
  for(let i=0;i<110&&await st(()=>!!Battle.sceneState());i++){if(chose&&NEXT[id]&&NEXT[id].test(await st(()=>{const e=document.querySelector('#scn .lbt');return e?e.innerText:''})))break;seen+=' '+await text();const btn=p.locator('#scn button:visible',{hasText:pick});
    if(!chose&&await btn.count()){await shot(id+'_ask');await btn.first().click();chose=true;await p.waitForTimeout(600);await shot(id+'_reply');continue}
    await st(()=>{(document.querySelector('#scn')||document.body).click()});await p.waitForTimeout(330);if([3,7,11,15].includes(i))await shot(id+'_'+i)}
  ok(id+': asks, and ends',chose&&(NEXT[id]||!await st(()=>!!Battle.sceneState())));const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(900)}
async function small(id,pick,re){await p.waitForTimeout(700);const on=await st(()=>GAME_SHELL.talkState());ok(id+': plays in the talk box',!!on,(await text()).slice(0,150));if(!on)return;let seen=await text();
  for(let i=0;i<8;i++){await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(80);seen+=await text()}await shot(id+'_ask');await p.locator('#tk button',{hasText:pick}).first().click();await p.waitForTimeout(300);
  for(let i=0;i<8&&await st(()=>!!GAME_SHELL.talkState());i++){seen+=await text();if(!i)await shot(id+'_reply');await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(100)}const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(500)}
const shut=()=>st(()=>{const b=[...document.querySelectorAll('#ss-sheet.on button')].find(b=>/^(OK|Close|✕|Done)/.test(b.textContent));if(b)b.click()});
await st(()=>{const s=GAME_SHELL.state();s.world.day=80;s.world.moth={state:'woke',given:'vigil',seen:{keepers:1,vigil:1,heralds:1}};s.world.secret={side:'vigil',rank:2,day:50};s.world.vroad={step:6,last:70,did:{}};s.world.hollow={step:11,last:70,jobs:[],did:{}}});
const results=async()=>{for(let i=0;i<4&&await st(()=>!!document.getElementById('vic'));i++){await st(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(400)}await p.waitForTimeout(900)};
const battle=async(n,chk)=>{await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(3200);ok(n+': the fight starts',await st(()=>!!window.__campaignBattle));await shot(n+'_fight');ok(n+': '+chk[0],await st(chk[1]))};
ok('the lead',await arrive('rivermeet',1)==='hv_lead');await small('hv_lead','by way of Thatchley');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/^Map/.test(b.textContent.trim()));if(b)b.click()});await p.waitForTimeout(600);await shot('map');
const jump=async(id,set)=>{await p.evaluate(([id,set])=>{const s=GAME_SHELL.state(),m=s.world.moves;s.world.wander=null;Object.assign(s.world.vale,set||{});s.world.location='hollow_vale';const n=s.world.nodes.hollow_vale=s.world.nodes.hollow_vale||{};n.visited=n.discovered=true;delete m.fired[id];m.crossed[id]=s.world.day;m.pending=id;GAME_SHELL.render()},[id,set]);await p.waitForTimeout(400)};
ok('the valley',await arrive('hollow_vale',3)==='hv_arrive');await p.waitForTimeout(200);await scene('hv_arrive','What about the people');await scene('hv_supper','Eat half');await scene('hv_bell','Hold the gate open');
await battle('gate',['seven people outside, and the way in behind the party',()=>OBJ.type==='evacuate'&&units.filter(u=>u.guest).length===7&&units.filter(u=>u.team==='P'&&!u.guest).every(u=>u.y<=6)]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();
const waits=async(n,re)=>{await p.waitForTimeout(700);const t=await text();ok(n,re.test(t),t.slice(0,150));await shot(n.replace(/ /g,'_'));await st(()=>{const b=document.getElementById('tkLeave');if(b)b.click()});await p.waitForTimeout(400)};await waits('lost, and asked again',/gate shut in the end/);
await jump('hv_morning',{step:3,lost:undefined});await small('hv_morning','Bring them in');await shut();await scene('hv_walk','Stay behind me');
await battle('edge',['Tolly to bring home, and only beasts',()=>OBJ.type==='escort'&&units.some(u=>u.guest&&u.n==='Tolly Sill')]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await waits('driven back, and asked again',/boots off/);
await jump('hv_knows',{step:4,lost:undefined});await scene('hv_knows','It stays until');
ok('the answer is kept',await st(()=>{const v=GAME_SHELL.state().world.vale;return v.step===5&&v.plan==='spring'}));
await scene('hv_yard','You were hungry');
await battle('yard',['Bess, and one barn hand who is still standing by her',()=>/^Elder Bess/.test(BOSS.state().u.n)&&units.filter(u=>u.baseTeam==='E'&&!u.obj).length===2]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await waits('beaten and asked again',/come round in a cart/);
await jump('hv_after',{step:6,plan:'share',soldiers:'in',bess:true,lost:undefined});await st(()=>{GAME_SHELL.state().world.wander=null});await scene('hv_after','in your packs');await small('hv_road','Averil may be right');await shut();
ok('the letter',await arrive('rivermeet',15)==='hv_spring');await small('hv_spring','I am sorry, Averil');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/Journal/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(600);ok('the Journal says where things stand',/The seed is asleep/.test(await st(()=>document.getElementById('sh-col').innerText)));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
