// The raid on Wick House, on screen (data/wick_house.js): asked home, supper, the fight in the hall, the open door, the keys and the morning.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node twick_house_ui.js   (SHOTS=<folder> saves pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
const NEXT={wk_supper:/night/i};
const NEVER=/\bangel|\bdemon|calamity/i;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1200);
const shot=n=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}),st=f=>p.evaluate(f);
await st(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.inventory.gold=900;s.roster.forEach(u=>{u.level=40});const k=C.MOVES.filter(m=>/^wk_/.test(m.id));C.MOVES.length=0;C.MOVES.push(...k);s.world.moves={crossed:{},fired:{},cancelled:{},pending:null}});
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
await st(()=>{const s=GAME_SHELL.state();s.world.day=80;s.world.moth={state:'woke',given:'vigil',seen:{keepers:1,vigil:1,heralds:1}};s.world.secret={side:'vigil',rank:2,day:50};s.world.vroad={step:6,last:70,did:{}};s.world.hollow={step:11,last:70,jobs:[],did:{}};s.world.vale={step:8,last:70,plan:'now',did:{}}});
const results=async()=>{for(let i=0;i<4&&await st(()=>!!document.getElementById('vic'));i++){await st(()=>{const b=[...document.querySelectorAll('#vic button')].filter(b=>/^(Next|Continue|Done)/.test(b.textContent)).pop();if(b)b.click()});await p.waitForTimeout(400)}await p.waitForTimeout(900)};
const battle=async(n,chk)=>{await p.click('#ss-sheet button:has-text("Fight")');await p.waitForTimeout(3200);ok(n+': the fight starts',await st(()=>!!window.__campaignBattle));await shot(n+'_fight');ok(n+': '+chk[0],await st(chk[1]))};
ok('asked home',await arrive('rivermeet',1)==='wk_ask');await small('wk_ask','What sort of pie');await shut();
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/^Map/.test(b.textContent.trim()));if(b)b.click()});
const jump=async(id,set)=>{await p.evaluate(([id,set])=>{const s=GAME_SHELL.state(),m=s.world.moves;s.world.wander=null;Object.assign(s.world.wick,set||{});s.world.location='wick_house';const n=s.world.nodes.wick_house=s.world.nodes.wick_house||{};n.visited=n.discovered=true;delete m.fired[id];m.crossed[id]=s.world.day;m.pending=id;GAME_SHELL.render()},[id,set]);await p.waitForTimeout(400)};
ok('the house',await arrive('wick_house',3)==='wk_supper');await p.waitForTimeout(200);await scene('wk_supper','Ask him to read');await scene('wk_night','Go through him');
await battle('hall',['Dunmore leads, and the party is at the other end',()=>OBJ.type==='leader'&&units.find(u=>u.leader).n==='Dunmore the Hand'&&units.filter(u=>u.team==='P').every(u=>u.y>=10)]);await st(()=>Battle.abort&&Battle.abort());await p.waitForTimeout(900);await results();
const waits=async(n,re)=>{await p.waitForTimeout(700);const t=await text();ok(n,re.test(t),t.slice(0,150));await shot(n.replace(/ /g,'_'));await st(()=>{const b=document.getElementById('tkLeave');if(b)b.click()});await p.waitForTimeout(400)};await waits('beaten, and asked again',/big table against the door/);
await jump('wk_door',{step:3,lost:undefined});await scene('wk_door','leave the seed');await shut();await small('wk_keys','not going to guess');await shut();await scene('wk_morning','Give Averil the pen');await shut();
ok('the answers are kept',await st(()=>{const v=GAME_SHELL.state().world.wick;return v.step===5&&v.suspect==='none'&&v.wrote==='averil'}));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-col button')].find(b=>/Journal/.test(b.textContent));if(b)b.click()});await p.waitForTimeout(600);ok('the Journal says where things stand',/Lambert is dead/.test(await st(()=>document.getElementById('sh-col').innerText)));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'all passed');await b.close();process.exit(fails?1:0)})();
