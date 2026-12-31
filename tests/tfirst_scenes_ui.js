// First-visit scenes in the real game (data/first_scenes.js): the star on the map, each scene through to its fight, the road or the gate. Run with serve.js. SHOTS=<folder> saves pictures.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(3000);
const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
const put=(at,cls,more)=>p.evaluate(([at,cls,more])=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=C.newGame({race:'human',name:'Rowan'});s.world.flags.guide_off=1;s.world.flags.tips_off=1;s.world.rbNext=1e9;s.world.day=9;s.inventory.gold=500;s.world.location=at;C.discover(s,at);s.world.nodes[at].visited=true;
  C.attackTick=()=>{};if(cls)s.roster[1].primary=cls;Object.assign(s.world,more||{});GAME_SHELL._set(s);GAME_SHELL.render()},[at,cls,more]);
const go=path=>p.evaluate(x=>GAME_SHELL.travelPath(x),path);
const scene=()=>p.evaluate(()=>{const s=Battle.sceneState&&Battle.sceneState();return s&&{id:s.id,intro:s.intro,log:s.log,units:s.units,who:s.speaker}});
// plays a scene: always the first of the leader's words, `pick` at the story choice; `at` lists log lengths to picture
async function play(name,pick,times){let last=null,seen=-1,opts=null;await p.waitForFunction(()=>Battle.sceneState&&Battle.sceneState(),null,{timeout:8000});
  for(let i=0;i<260;i++){const s=await scene();if(!s)break;last=s;if(s.intro){await p.evaluate(()=>document.querySelector('#scn').click());await p.waitForTimeout(150);continue}
    if(s.log.length!==seen){seen=s.log.length;if(times&&times.includes(seen)){await p.waitForTimeout(700);await shot(name+'_'+seen)}}
    const did=await p.evaluate(pick=>{const B=[...document.querySelectorAll('#scDlg .ch button')];if(B.length){const t=B.find(x=>x.dataset.c==='t0')||B.find(x=>x.dataset.c===pick);if(t){const o=B.map(x=>x.dataset.c);t.click();return o}}else document.querySelector('#scn')&&document.querySelector('#scn').click();return null},pick);
    if(did&&!/^t/.test(did[0]))opts=did;await p.waitForTimeout(60)}if(last)last.opts=opts;return last}
const wins=()=>p.evaluate(()=>{units.filter(u=>u.baseTeam==='E').forEach(u=>u.hp=0);finishBattle(true)});
const words=s=>s.log.map(l=>l.text).join(' ');
// the map
await put('heron_hide');await p.waitForTimeout(300);
let r=await p.evaluate(()=>{const n=document.querySelector('.n.unk[data-node="gallows_hill"]'),f=[...document.querySelectorAll('.b-first')];return{wild:n&&n.className,label:n&&n.getAttribute('aria-label'),stars:f.length,t:f[0]&&f[0].textContent}});
ok('from the next place the wild zone shows as one, with the star',!!r.wild&&/wild/.test(r.wild)&&r.label==='Unmarked wild place'&&r.stars>=1&&r.t==='✦',r);if(process.env.SHOTS){await p.evaluate(()=>{const m=document.querySelector('.sh-map'),n=document.querySelector('.b-first').getBoundingClientRect(),r=m.getBoundingClientRect();m.scrollLeft+=n.left-r.left-r.width/2;m.scrollTop+=n.top-r.top-r.height/2});await p.waitForTimeout(300)}await shot('map');
await p.evaluate(()=>document.querySelector('.n.unk[data-node="gallows_hill"]').click());await p.waitForTimeout(200);let t=await p.textContent('#sh-sheet');ok('and its card warns before setting out, without naming it',/Something there will stop you/.test(t)&&!/Gallows/.test(t),t.slice(0,300));await shot('card');
// Gallows Hill, with a Necromancer
await put('heron_hide','necro');await go(['gallows_hill']);let s=await play('gallows',null,[1,2,3,8,12,16]);
ok('Gallows Hill plays, with the Necromancer\'s line',s&&s.id==='first_gallows_hill'&&/I asked him/.test(words(s))&&/more rope/.test(words(s)),s&&s.log.length);
await p.waitForTimeout(500);r=await p.evaluate(()=>({foes:units.filter(u=>u.baseTeam==='E').map(u=>u.x+','+u.y+':'+u.n),place:!!PL,shell:document.querySelector('#shell').classList.contains('on'),fade:!!document.querySelector('.scveil')}));
ok('it runs straight into placing the party: no card, no fade, the foes where they stood',r.place&&!r.shell&&!r.fade&&r.foes[0]==='9,2:Brigand'&&s.units.filter(u=>/^f/.test(u.id)).every((u,i)=>r.foes[i].startsWith(u.x+','+u.y)),r);await shot('gallows_fight');
await p.evaluate(()=>beginBattle());await p.waitForTimeout(300);await p.evaluate(()=>Battle.abort());await p.waitForSelector('#vic',{timeout:9000});await p.click('#vic button:has-text("Continue")');await p.waitForTimeout(600);
r=await p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,'gallows_hill')}});ok('a lost fight sends the party back and the star stays',r.at==='heron_hide'&&r.wait,r);
await go(['gallows_hill']);s=await play('again',null,[1]);ok('the next try is the short one',s&&s.id==='first_gallows_hill_again'&&s.log.length===1,s);
await p.waitForTimeout(500);await p.evaluate(()=>beginBattle());await p.waitForTimeout(300);await wins();s=await play('won',null,[1]);ok('and a win brings her back for the last words',s&&s.id==='first_gallows_hill_won'&&/handcart/.test(words(s)),s);
await p.waitForSelector('#vic',{timeout:9000});await p.click('#vic button:has-text("Continue")');await p.waitForTimeout(800);
r=await p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,'gallows_hill'),stars:document.querySelectorAll('.b-first').length,sword:document.querySelectorAll('.b-zone').length}});ok('then the hill is cleared: one star fewer, only its danger',r.at==='gallows_hill'&&!r.wait&&r.sword>r.stars,r);
// Elk Meadow, with a Tracker
await put('koestielve','tracker');await go(['elk_meadow']);s=await play('elk',null,[1,2,3,6,8,11,13]);
ok('Elk Meadow plays, with the Tracker\'s line, and names a real road',s&&/stood round her/.test(words(s))&&/you'll come to Rimestair/.test(words(s)),s&&words(s).slice(-300));await p.waitForTimeout(1200);
r=await p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,'elk_meadow'),known:GAME_CAMPAIGN.isDiscovered(s,'rimestair'),w:s.world.wander,shell:document.querySelector('#shell').classList.contains('on')}});ok('no fight: the meadow is cleared and the road is on the map',r.at==='elk_meadow'&&!r.wait&&r.known&&!r.w&&r.shell,r);
// a longer road ends at the scene: quiet, won and paid alike
const stopped=async(from,path,run)=>{await put(from);await p.evaluate(x=>x.forEach(id=>GAME_CAMPAIGN.discover(GAME_SHELL.state(),id)),path);await go(path);await run();await p.waitForTimeout(2200);return p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,w:!!s.world.wander,scene:!!Battle.sceneState()}})};
r=await stopped('koestielve',['elk_meadow','rimestair'],()=>play('stop'));ok('a journey through the meadow ends there',r.at==='elk_meadow'&&!r.w&&!r.scene,r);
r=await stopped('carrow_tower',['kings_mile','dewfall_glade'],()=>play('stop2','pay'));ok('so does one through the gate',r.at==='kings_mile'&&!r.w&&!r.scene,r);
r=await stopped('heron_hide',['gallows_hill','lamp_stairs'],async()=>{await play('stop3');await p.waitForTimeout(500);await p.evaluate(()=>beginBattle());await p.waitForTimeout(300);await wins();await play('stop4');await p.waitForSelector('#vic',{timeout:9000});await p.click('#vic button:has-text("Continue")')});ok('and one through a fight that was won',r.at==='gallows_hill'&&!r.w&&!r.scene,r);
// King's Mile: turn back, pay, force
await put('carrow_tower');await go(['kings_mile']);s=await play('mile','turn',[2,4,7]);ok('King\'s Mile asks, and offers only what can be done',s&&s.opts.join()==='pay,fight,turn',s&&s.opts);await p.waitForTimeout(900);
r=await p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,'kings_mile')}});ok('turning back leaves the gate shut and marked',r.at==='carrow_tower'&&r.wait,r);
await go(['kings_mile']);s=await play('mile2','pay');await p.waitForTimeout(900);r=await p.evaluate(()=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,'kings_mile'),gold:s.inventory.gold,flag:!!s.world.flags.gate_kings_mile}});
ok('the second time is short; paying opens it',s.id==='first_kings_mile_again'&&r.at==='kings_mile'&&!r.wait&&r.gold<500&&r.flag,r);
await put('carrow_tower');await go(['kings_mile']);s=await play('mile3','fight');await p.waitForTimeout(500);r=await p.evaluate(()=>({place:!!PL,foes:units.filter(u=>u.baseTeam==='E').map(u=>u.x+','+u.y+':'+(u.build&&u.build.race))}));ok('forcing it is a fight on the spot, against wood elves',r.place&&r.foes[0]==='4,3:wood_elf',r);await shot('mile_fight');
await p.evaluate(()=>beginBattle());await p.waitForTimeout(300);await wins();s=await play('mile_won');ok('and the Wardens remember how',s&&/remember how/.test(words(s)),s);
ok('no page errors',!errs.length,errs);await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
