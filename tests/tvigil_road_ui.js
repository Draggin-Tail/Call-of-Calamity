// The Lamplighter's Road on screen (data/vigil_road.js): the five meetings play through to their question and end, both fights start with their pillar and
// their lamp-bearers, a loss is offered again, and the Journal says what is next.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tvigil_road_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const NEVER=/\bangel|\bdemon|calamity/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}),st=f=>p.evaluate(f);
await st(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.inventory.gold=900;s.roster.forEach(u=>{u.level=40});const k=C.MOVES.filter(m=>/^vr_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...k);s.world.moves={crossed:{},fired:{},cancelled:{},pending:null}});
const arrive=(at,days)=>p.evaluate(([at,days])=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.location=at;s.world.day+=days;const n=s.world.nodes[at]=s.world.nodes[at]||{};n.visited=n.discovered=true;const r=C.checkMoves(s,at);GAME_SHELL.render();return r&&r.id},[at,days]);
const text=()=>st(()=>['scn','tk','ss-sheet'].map(i=>{const e=document.getElementById(i);return e&&getComputedStyle(e).display!=='none'?e.innerText:''}).join(' '));
async function scene(id,pick,re){let seen='',chose=false;await p.waitForTimeout(1600);ok(id+': is acted',await st(()=>!!Battle.sceneState()));
  for(let i=0;i<110&&await st(()=>!!Battle.sceneState());i++){if(chose&&id==='vr_dusk_over'&&/\bmorning\b/i.test(await st(()=>{const e=document.querySelector('#scn .lbt');return e?e.innerText:''})))break;seen+=' '+await text();const btn=p.locator('#scn button:visible',{hasText:pick});
    if(!chose&&await btn.count()){await shot(id+'_ask');await btn.first().click();chose=true;await p.waitForTimeout(600);await shot(id+'_reply');continue}
    await st(()=>{(document.querySelector('#scn')||document.body).click()});await p.waitForTimeout(330);if([3,7,11,15].includes(i))await shot(id+'_'+i)}
  ok(id+': asks, and ends',chose&&(id==='vr_dusk_over'||!await st(()=>!!Battle.sceneState())));const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(900)}
async function small(id,pick,re){await p.waitForTimeout(700);const on=await st(()=>GAME_SHELL.talkState());ok(id+': plays in the talk box',!!on,(await text()).slice(0,150));if(!on)return;let seen=await text();
  for(let i=0;i<8;i++){await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(80);seen+=await text()}await shot(id+'_ask');await p.locator('#tk button',{hasText:pick}).first().click();await p.waitForTimeout(300);
  for(let i=0;i<8&&await st(()=>!!GAME_SHELL.talkState());i++){seen+=await text();if(!i)await shot(id+'_reply');await st(()=>GAME_SHELL.talkTap());await p.waitForTimeout(100)}const m=seen.match(re||NEVER);ok(id+': says no more than it should',!m,m&&m[0]);await p.waitForTimeout(500)}
const shut=()=>st(()=>{const b=[...document.querySelectorAll('#ss-sheet.on button')].find(b=>/^(OK|Close|✕|Done)/.test(b.textContent));if(b)b.click()});
await st(()=>{const s=GAME_SHELL.state();s.world.day=50;s.world.moth={state:'woke',given:'vigil',seen:{keepers:1,vigil:1,heralds:1}};s.world.secret={side:'vigil',rank:1,day:50}});
const results=async()=>{for(let i=0;i<4&&await st(()=>!!document.getElementById('vic'));i++){await st(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(400)}await p.waitForTimeout(900)};
ok('received',await arrive('rivermeet',3)==='vr_received');await scene('vr_received','What was it');await shut();
ok('the pilgrims',await arrive('rivermeet',3)==='vr_miracles');await scene('vr_miracles','Ask Jem');await shut();
ok('the lighting',await arrive('rivermeet',3)==='vr_lighting');await scene('vr_lighting','Stand at the pillar');
const battle=async(n,chk)=>{await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(3200);ok(n+': the fight starts',await st(()=>!!window.__campaignBattle));await shot(n+'_fight');ok(n+': '+chk[0],await st(chk[1]))};
await battle('lighting',['the pillar stands, unlit, on the party\'s side',()=>units.some(u=>u.obj==='lamp'&&u.unlit&&u.team==='P'&&u.keep)]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await shut();
ok('a loss brings it back',await arrive('rivermeet',3)==='vr_square_again');await small('vr_square_again','Not today');await shut();
await st(()=>{const s=GAME_SHELL.state();s.world.vroad={step:3,last:s.world.day-3,did:{}};GAME_CAMPAIGN.checkMoves(s,'rivermeet');GAME_SHELL.render()});await scene('vr_plague','Speak to the people');
await battle('bearers',['four lamp-bearers in the lane',()=>units.filter(u=>u.guest).length===4]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await shut();
for(const [id,pick] of [['vr_lit','Is anybody hurt'],['vr_bearers_in','Why would anybody']]){await p.evaluate(id=>{const s=GAME_SHELL.state(),m=s.world.moves;delete m.fired[id];m.crossed[id]=s.world.day;m.pending=id;GAME_SHELL.render()},id);await small(id,pick);await shut()}
await st(()=>{const s=GAME_SHELL.state();s.world.vroad={step:4,last:s.world.day-3,did:{}};GAME_CAMPAIGN.checkMoves(s,'rivermeet');GAME_SHELL.render()});await scene('vr_voice','Who were you');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/Journal/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(600);ok('the Journal says what is next',/making for the mountains/.test(await st(()=>document.getElementById('sh-col').innerText)));
await st(()=>{const s=GAME_SHELL.state();s.world.vroad={step:5,last:s.world.day-3,did:{}};GAME_CAMPAIGN.checkMoves(s,'rivermeet');GAME_SHELL.render()});await scene('vr_pass','Stay by the wagons');
await battle('pass',['Vesk in the road with two Ash Hoods',()=>/^Vesk/.test(BOSS.state().u.n)&&units.filter(u=>u.baseTeam==='E'&&!u.obj).length===3]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();await shut();
ok('a lost pass comes back',await arrive('rivermeet',3)==='vr_pass_again');await small('vr_pass_again','Not yet');await shut();
await p.evaluate(id=>{const s=GAME_SHELL.state(),m=s.world.moves;s.world.vroad.step=6;s.world.vroad.pass={woken:1,sunk:1};delete s.world.vroad.lost;delete m.fired[id];m.crossed[id]=s.world.day;m.pending=id;GAME_SHELL.render()},'vr_dusk_over');
await scene('vr_dusk_over','Take him down alive');await scene('vr_grave','She ought to be able');await shut();   // the one runs straight into the other
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
