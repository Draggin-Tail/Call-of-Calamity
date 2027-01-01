// The dungeons' scenes in the real game (data/dungeon_scenes.js): Start battle plays the scene, the fight starts where it stopped, clearing the last floor brings the last words back at the mouth. Run with serve.js.
// ONLY=<dungeon,...> plays some; PART=1/2 or 2/2 half of them; SHOTS=<folder> saves pictures.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.2,hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(3000);await p.addStyleTag({content:'#rare{display:none!important}'});/* a cleared dungeon's unique pops up over the next one */
const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
async function play(name,every){let last=null,seen=-1;await p.waitForFunction(()=>Battle.sceneState&&Battle.sceneState(),null,{timeout:8000}).catch(()=>{});
  for(let i=0;i<300;i++){const s=await p.evaluate(()=>{const s=Battle.sceneState();return s&&{id:s.id,log:s.log.map(l=>l.text).join(' '),n:s.log.length,units:s.units}});if(!s)break;last=s;
    if(s.n!==seen){seen=s.n;if(every&&process.env.SHOTS&&every.includes(s.n)){await p.waitForTimeout(900);await shot(name+'_'+s.n)}}
    await p.evaluate(()=>{const B=[...document.querySelectorAll('#scDlg .ch button')];if(B.length)B[0].click();else{const o=document.querySelector('#scn');if(o)o.click()}});await p.waitForTimeout(40)}return last}
let list=await p.evaluate(()=>Object.entries(GAME_CAMPAIGN.QUEST_SCENES).filter(([k])=>/^quest_dg_/.test(k)).map(([k,X])=>[k,X.enc,X.ends]));if(process.env.ONLY)list=list.filter(x=>process.env.ONLY.split(',').includes(x[1].replace(/^dg_|_\d$/g,'')));
if(process.env.PART){const [a,n]=process.env.PART.split('/').map(Number);list=list.filter((x,i)=>i%n===a-1)}
for(const [key,enc,ends] of list){
  const at=await p.evaluate(enc=>{const C=GAME_CAMPAIGN,s=C.newGame({race:'human',name:'Rowan'}),f=s.world.flags,E=C.ENCOUNTERS[enc],dg=E.dungeon;C.attackTick=()=>{};f.tips_off=1;f.guide_off=1;s.world.rbNext=1e9;s.world.day=3;
    const id=Object.keys(C.NODES).find(k=>C.NODES[k].dungeon===dg);C.reveal(s,id);s.world.location=id;C.discover(s,id);(s.world.nodes[id]=s.world.nodes[id]||{}).visited=true;s.world.dungeons={[dg]:{stage:E.floor-1,cleared:false,clearedDay:-1,clears:0}};
    s.roster.forEach(u=>u.level=8);GAME_SHELL._set(s);GAME_SHELL.render();GAME_SHELL._brief(C.dungeonFight(s,dg));const B=[...document.querySelectorAll('#shell button')].find(x=>x.textContent==='Start battle');if(!B)return null;B.click();return id},enc);
  const s=await play(key,[1,2,5,8]);ok(key+': Start battle plays it',s&&s.id===key&&s.n>4,{at,s:s&&s.id,n:s&&s.n});await p.waitForTimeout(450);if(!s)continue;
  const r=await p.evaluate(()=>{const E=units.filter(u=>u.baseTeam==='E');return{place:!!PL,foes:E.map(u=>u.x+','+u.y),walk:E.every(e=>{const G=reach(e,99,9);return units.filter(isPartyU).some(q=>[...G.keys()].some(k=>{const [x,y]=k.split(',').map(Number);return dist({x,y},q)<=1}))}),stuck:units.some(u=>ROCKS.includes(u.x+','+u.y))}});
  const stage=s.units.filter(u=>/^f\d/.test(u.id)).sort((a,b)=>a.id<b.id?-1:1).map(u=>u.x+','+u.y);await shot(key+'_fight');
  ok(key+': the fight starts where it stopped, on open ground, in reach',r.place&&r.foes.slice().sort().join()===stage.slice().sort().join()&&!r.stuck&&r.walk,{r,stage});
  if(ends)await p.evaluate(enc=>{const C=GAME_CAMPAIGN,E=C.ENCOUNTERS[enc];E.floor=C.DUNGEONS[E.dungeon].floors.length},enc);/* as if this were the last floor */
  await p.evaluate(()=>beginBattle());await p.waitForTimeout(250);await p.evaluate(()=>{units.filter(u=>u.baseTeam==='E').forEach(u=>u.hp=0);finishBattle(true)});
  if(ends){const o=await play(key+'_won',[1]);ok(key+': last words',!!o&&o.id===key+'_won',o&&o.id)}
  await p.waitForSelector('#vic',{timeout:9000}).catch(()=>ok(key+': results',false));if(ends)await p.evaluate(enc=>{GAME_CAMPAIGN.ENCOUNTERS[enc].floor=1},enc);
  await p.evaluate(()=>{for(let i=0;i<3;i++){const b=[...document.querySelectorAll('#vic button')].find(x=>/Continue|Next/.test(x.textContent));if(b)b.click()}});await p.waitForTimeout(450)}
ok('no page errors',!errs.length,errs);await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
