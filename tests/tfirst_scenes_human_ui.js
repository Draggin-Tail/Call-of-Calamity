// The human wild zones' first-visit scenes, each played in the real game: the class line, the fight starting where the scene stopped, the last words, and the guided first fight in the Golden Reach.
// Run with serve.js. ONLY=<place,...> plays some; SHOTS=<folder> saves pictures.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
const Z={golden_reach:['',/Home's|eleven gold/,/ledger/],beacon_hill:['',/counting chimneys/],hollow_fields:['cleric',/Say 'em loud/],muster_field:['',/That's ink/,/names wrote down/],signal_tower:['',/marchin' the wrong way/,/stacked and dry/],
  lowmeadows:['beastlord',/Then you tell 'em/,/never looked back/],hungry_mile:['',/chairs scrape/,/It was always ash/],greycrown_peak:['druid',/Tell it I've stopped/,/ask for somebody else/],mirefen:['rogue',/other forty/,/Good for her/],
  fogwater:['cleric',/that in writing/,/"Paid\."/],bargemans_cairn:['',/picks up her stone/],long_stair:['',/counting again/],pyre_field:['wizard',/beside your foot/,/For the record/]};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(3000);
const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
async function play(name,every){let last=null,seen=-1;await p.waitForFunction(()=>Battle.sceneState&&Battle.sceneState(),null,{timeout:8000});
  for(let i=0;i<300;i++){const s=await p.evaluate(()=>{const s=Battle.sceneState();return s&&{id:s.id,intro:s.intro,log:s.log.map(l=>l.text).join(' '),n:s.log.length,units:s.units}});if(!s)break;last=s;
    if(s.n!==seen){seen=s.n;if(every&&process.env.SHOTS&&every.includes(s.n)){await p.waitForTimeout(650);await shot(name+'_'+s.n)}}
    await p.evaluate(()=>{const B=[...document.querySelectorAll('#scDlg .ch button')];if(B.length)B[0].click();else{const o=document.querySelector('#scn');if(o)o.click()}});await p.waitForTimeout(40)}return last}
for(const [id,[cls,line,after]] of Object.entries(Z)){if(process.env.ONLY&&!process.env.ONLY.split(',').includes(id))continue;
  const fight=await p.evaluate(([id,cls])=>{const C=GAME_CAMPAIGN,s=C.newGame({race:'human',name:'Rowan'}),f=s.world.flags;C.attackTick=()=>{};f.tips_off=1;if(id!=='golden_reach')f.guide_off=1;s.world.rbNext=1e9;s.world.day=3;s.inventory.gold=500;const at=Object.keys(C.NODES[id].links).find(l=>!C.NODES[l].dungeon&&!C.FIRST[l]&&C.NODES[l].region==='human')||Object.keys(C.NODES[id].links)[0];
    s.world.location=at;C.discover(s,at);s.world.nodes[at].visited=true;s.roster.forEach(u=>u.level=id==='golden_reach'?1:5);if(cls)s.roster[1].primary=cls;GAME_SHELL._set(s);GAME_SHELL.render();GAME_SHELL.travelPath([id]);return !!C.FIRST[id].fight},[id,cls]);
  let s=await play(id,[2,6,fight?9:11]);ok(id+': plays'+(cls?', with the '+cls+'\'s line':''),s&&s.id==='first_'+id&&line.test(s.log),s&&s.log.slice(-160));await p.waitForTimeout(fight?450:1300);
  if(!fight){const r=await p.evaluate(id=>{const s=GAME_SHELL.state();return{at:s.world.location,wait:GAME_CAMPAIGN.firstWaiting(s,id),w:!!s.world.wander,shell:document.querySelector('#shell').classList.contains('on')}},id);ok(id+': quiet, and cleared',r.at===id&&!r.wait&&!r.w&&r.shell,r);continue}
  const r=await p.evaluate(()=>({place:!!PL,foes:units.filter(u=>u.baseTeam==='E').map(u=>u.x+','+u.y),n:units.filter(u=>u.baseTeam==='E').length,ease:BATTLE.ease,close:Math.min(...units.filter(u=>u.baseTeam==='E').flatMap(e=>POS.P.map(([x,y])=>dist({x,y},e)))),stuck:units.some(u=>ROCKS.includes(u.x+','+u.y)),walk:units.filter(u=>u.baseTeam==='E').every(e=>units.filter(isPartyU).some(q=>{const d=aiWalk(e,units.filter(isPartyU))(e.x,e.y);return d>=0&&d<40}))}));
  const stage=s.units.filter(u=>/^f\d/.test(u.id)).map(u=>u.x+','+u.y);await shot(id+'_fight');
  ok(id+': the fight starts where the scene stopped, on open ground, everyone in reach',r.place&&r.foes.join()===stage.join()&&!r.stuck&&r.walk&&r.close>=2,{r,stage});
  if(id==='golden_reach')ok('and there it is the guided first fight, soft foes and one close by',r.ease&&r.ease.hp===.5&&r.close===2,r);
  await p.evaluate(()=>beginBattle());await p.waitForTimeout(250);await p.evaluate(()=>{units.filter(u=>u.baseTeam==='E').forEach(u=>u.hp=0);finishBattle(true)});
  s=await play(id+'_won',[1]);ok(id+': last words',s&&s.id==='first_'+id+'_won'&&after.test(s.log),s&&s.log);await p.waitForSelector('#vic',{timeout:9000});
  ok(id+': cleared',await p.evaluate(id=>!GAME_CAMPAIGN.firstWaiting(GAME_SHELL.state(),id),id));await p.evaluate(()=>{const b=[...document.querySelectorAll('#vic button')].find(x=>/Continue/.test(x.textContent));if(b)b.click()});await p.waitForTimeout(500)}
ok('no page errors',!errs.length,errs);await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
