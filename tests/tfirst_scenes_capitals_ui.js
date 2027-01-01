// The capitals' first scenes in the real game (data/first_scenes_capitals.js): walking in plays the scene, and the faction's own first meeting follows by itself when it is due; once only. Run with serve.js.
// ONLY=<place,...> plays some; SHOTS=<folder> saves pictures; NO=1 plays the endings for a city that has changed hands.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
const MEET={crown_keep:'meet_crown_keep',river_cities:'meet_gildhaven',voldun:'meet_voldun',outlaws_rest:'meet_outlaws_rest'};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.2,hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(3000);await p.addStyleTag({content:'#rare{display:none!important}'});/* a unique found on the road there pops up over it */
async function play(name){let last=null,seen=-1,stuck=0;await p.waitForFunction(()=>Battle.sceneState&&Battle.sceneState(),null,{timeout:6000}).catch(()=>{});
  for(let i=0;i<700;i++){const s=await p.evaluate(()=>{const s=Battle.sceneState();return s&&{id:s.id,n:s.log.length}});if(!s||last&&s.id!==last.id)break;last=s;
    if(s.n!==seen){seen=s.n;if(process.env.SHOTS&&s.n){await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOTS+'/'+name+'_'+String(s.n).padStart(2,'0')+'.png'})}}
    await p.evaluate(()=>{const B=[...document.querySelectorAll('#scDlg .ch button')];if(B.length)B[0].click();else{const o=document.querySelector('#scn');if(o)o.click()}});await p.waitForTimeout(40)}return last}
let list=await p.evaluate(()=>Object.keys(GAME_CAMPAIGN.FIRST).filter(k=>GAME_CAMPAIGN.FIRST[k].capital));ok('eight capitals',list.length===8,list);if(process.env.ONLY)list=list.filter(x=>process.env.ONLY.split(',').includes(x));
for(const id of list){if(process.env.NO&&!MEET[id])continue;
  const start=await p.evaluate(([id,no])=>{const C=GAME_CAMPAIGN,s=C.newGame({race:'human',name:'Rowan'}),f=s.world.flags;C.attackTick=()=>{};f.tips_off=1;f.guide_off=1;s.world.rbNext=1e9;s.world.day=3;s.world.calm=0;
    const from=Object.keys(C.NODES[id].links).find(l=>C.NODES[l].type!=='zone'&&C.NODES[l].type!=='dungeon');s.world.location=from;[from,id].forEach(x=>C.discover(s,x));(s.world.nodes[from]=s.world.nodes[from]||{}).visited=true;if(no)s.world.nodes[id].owner='neutral';
    GAME_SHELL._set(s);GAME_SHELL.render();const star=C.firstWaiting(s,id),say=C.firstWarning(s,[id]);window.__go=()=>GAME_SHELL.travelPath([id]);return{star,say,own:C.ownerOf(s,id)}},[id,!!process.env.NO]);
  ok(id+': the map marks it and says so',start.star&&/You have never seen/.test(start.say),start);
  await p.evaluate(()=>window.__go());const s=await play(id);ok(id+': walking in plays it',s&&s.id==='first_'+id&&s.n>3,s);
  if(MEET[id]&&!process.env.NO){const m=await play(id+'_meet');ok(id+': the first meeting follows',m&&m.id===MEET[id],m)}
  await p.waitForTimeout(900);const e=await p.evaluate(id=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();return{at:s.world.location,waits:C.firstWaiting(s,id),scene:(Battle.sceneState()||{}).id||null,wander:!!s.world.wander}},id);
  ok(id+': then the party is in the city, and it is over',e.at===id&&!e.waits&&!e.wander&&!e.scene,e);
  await p.evaluate(()=>{if(Battle.sceneState())Battle.skipScene();if(window.GAME_STORY_SCREENS)GAME_STORY_SCREENS.close()});await p.waitForTimeout(500)}
ok('no page errors',!errs.length,errs);await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
