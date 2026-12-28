// Joining the Canopy Wardens on screen: the offer, the try-out fight, the report, the beacon and the oath, and the Seven Fires on the Factions tab.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node twardens_ui.js   (SHOTS=/dir saves screenshots)
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(300);await p.evaluate(()=>[...document.querySelectorAll('#sh-col .card b')].find(x=>x.innerText.trim()==='Wood Elf').click());await p.waitForTimeout(300);
await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(500);await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(900);
await p.evaluate(()=>{const s=GAME_SHELL.state(),f=s.world.flags;['g_buy','g_fight','g_grove','g_factions','mc_done','guide_done','tips_off','tip_g_send','gd_gear','gd_skills','gd_fight','gd_watch','gd_ashbark','gd_factions'].forEach(k=>f[k]=1);s.world.rbNext=1e9;GAME_CAMPAIGN.rollWander=()=>null;GAME_SAVE.markMet(s,'canopy');GAME_CAMPAIGN.discoverRoute(s,'seedwatch','glasswood_spires');GAME_SHELL.render()});
// play whatever scene is up: tap on, take the option asked for by its id, the first of any other; say how many lines were seen
const play=async(pick,name)=>{let n=0;for(let i=0;i<140;i++){const s=await p.evaluate(pick=>{const d=document.querySelector('#scn');if(!d)return{on:false};const q=[...d.querySelectorAll('.dlg button')];if(q.length){const x=q.find(b=>b.innerText.includes(pick))||q[0];x.click();return{on:true,asked:q.map(b=>b.innerText).join('|')}}d.click();return{on:true,t:(d.querySelector('.dlg')||{}).innerText}},pick);
  if(!s.on&&n)return true;if(s.on){n++;if(name&&n%6===0)await shot(name+'_'+String(n).padStart(3,'0'))}await p.waitForTimeout(260)}return false};
const btn=t=>p.evaluate(t=>{const x=[...document.querySelectorAll('#sh-sheet button,#sh-col button,#vic button,#ss-sheet button')].find(x=>x.offsetParent&&new RegExp(t).test(x.innerText.trim()));if(x)x.click();return!!x},t);
const go=async id=>{await p.evaluate(id=>GAME_SHELL.travelPath([id]),id);await p.waitForTimeout(1600)};
await go('sylvan_watch');ok('arriving at Sylvan Watch plays the offer',await p.evaluate(()=>!!document.querySelector('#scn')));await play('We will hold it','a');
await p.waitForTimeout(600);await shot('a_card');ok('a card names the new quest',await p.evaluate(()=>/New quest: The Ringing Trees/.test((document.querySelector('#ss-sheet')||{}).innerText||'')));
ok('the try-out is taken',await p.evaluate(()=>GAME_CAMPAIGN.jobActive(GAME_SHELL.state(),'canopy_tryout')));
for(let i=0;i<4;i++){await btn('^(OK|Onward|Continue|Close)$');await p.waitForTimeout(250)}
await go('tanglewick');for(let i=0;i<4;i++){await btn('^(OK|Onward|Continue|Continue the journey|Close)$');await p.waitForTimeout(250)}
await go('glasswood_spires');await shot('b_step');const t=await p.evaluate(()=>document.body.innerText);ok('the quiet stand is told',/seed-keepers are on their knees/.test(t));
await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/Hold until morning/.test(x.innerText));if(x)x.click()});await p.waitForTimeout(900);
for(let i=0;i<4&&!(await p.evaluate(()=>typeof units!=='undefined'&&units.some(u=>u.job==='giant_spider')));i++){await btn('^(Fight|Start battle|Onward)');await p.waitForTimeout(1200)}
ok('the greyed beasts come, and it is a night to survive',await p.evaluate(()=>units.filter(u=>u.baseTeam==='E').every(u=>/^Greyed /.test(u.n||u.name))&&/Survive/i.test(document.body.innerText)));await shot('c_fight');
await p.evaluate(()=>finishBattle(true));await p.waitForTimeout(1500);for(let i=0;i<10;i++){await btn('^(OK|Continue|Next: reports.*|Onward|Close)$');await p.waitForTimeout(350)}
ok('the night is held',await p.evaluate(()=>!!GAME_SHELL.state().world.flags.canopy_tryout_won));
await go('tanglewick');for(let i=0;i<4;i++){await btn('^(OK|Onward|Continue|Close)$');await p.waitForTimeout(250)}
await go('sylvan_watch');await p.evaluate(()=>{const s=GAME_SHELL.state();if(!GAME_CAMPAIGN.jobDone(s,'canopy_tryout')){GAME_CAMPAIGN.reportJob(s,'canopy_tryout')}GAME_CAMPAIGN.acceptOffer(s,'canopy');GAME_SHELL.render();GAME_SHELL.travelPath(['tanglewick'])});await p.waitForTimeout(1600);
for(let i=0;i<4;i++){await btn('^(OK|Onward|Continue|Close)$');await p.waitForTimeout(250)}
if(!(await p.evaluate(()=>!!document.querySelector('#scn'))))await go('sylvan_watch');
ok('the swearing-in plays',await p.evaluate(()=>!!document.querySelector('#scn')));await play('The people behind me','d');
ok('the oath is sworn',await p.evaluate(()=>GAME_SHELL.state().world.flags.oath_canopy==='people'&&GAME_SHELL.state().inventory.items.watchers_knot===1));
for(let i=0;i<5;i++){await btn('^(OK|Onward|Continue|Close)$');await p.waitForTimeout(250)}
await btn('^Factions');await p.waitForTimeout(500);const f=await p.evaluate(()=>document.querySelector('#sh-col').innerText);await shot('e_factions');
ok('the Factions tab shows the rank and seven fires',/Watcher/.test(f)&&/SEVEN FIRES/i.test(f)&&['Fernwake','Highcrown','Ashbark','Reedwater','Stonecress','Longshade','Saltreach'].every(n=>f.includes(n))&&/You held the Glasswood/.test(f),f.slice(0,300));
ok('and not the Hearthwatch, far away',!/Their chapels shelter anyone/.test(f));
await p.evaluate(()=>{const e=document.querySelector('#sh-fires');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await shot('f_fires');
for(const t of ['Journal','Roster','Map']){await btn('^'+t);await p.waitForTimeout(300)}
ok('no page errors',errs.length===0,errs.join(' | '));
await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
