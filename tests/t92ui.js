// Node ownership phase 4a in the browser: after a war victory the realm is one. The opening scene names it and offers the oath,
// the map wears the realm's colour, and the Factions tab shows the realm and drops the absorbed factions.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node t92ui.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!info?'':'  ['+info+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});/* Instant text */
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
const text=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);return e?e.innerText.replace(/\n+/g,' | '):''},sel);
const closeAll=()=>p.evaluate(()=>{for(const sel of ['#ss-sheet','#sh-sheet']){const x=document.querySelector(sel)&&[...document.querySelectorAll(sel+' button')].find(x=>/Close|Continue/.test(x.innerText));if(x)x.click()}});
await closeAll();await p.waitForTimeout(300);await closeAll();
// the Crown wipes out the other three; the next day the realm is one
const loc=await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,s=GAME_SHELL.state();s.world.flags.guide_off=1;C.relState(s).next=1e9;s.factions.standing.crown=300;
  ['syndicate','synod','broken_banner'].forEach(f=>{const cap=Object.keys(C.NODES).find(id=>C.NODES[id].type==='capital'&&C.NODES[id].capital===f);
    Object.keys(C.NODES).forEach(id=>{if(C.ownerOf(s,id)===f)(s.world.nodes[id]=s.world.nodes[id]||{}).owner='crown'});C.wipeOut(s,f,'crown',false,cap)});
  S.advanceDay(s);GAME_SHELL.render();return s.world.location});
ok('the realm is one',await p.evaluate(()=>!!GAME_CAMPAIGN.union(GAME_SHELL.state())&&GAME_DATA.factions.realm.name==='Restored Throne'));
const col=await p.evaluate(()=>{const c=GAME_DATA.factions.realm.color,el=document.createElement('div');el.style.color=c;document.body.appendChild(el);const rgb=getComputedStyle(el).color;el.remove();
  const ns=[...document.querySelectorAll('.sh-map button.n')].filter(x=>!x.classList.contains('cur'));return {rgb,n:ns.length,hit:ns.filter(x=>x.style.borderColor===rgb).length}});
ok('places on the map wear the realm\'s colour',col.hit>0,JSON.stringify(col));
// the opening scene: since the scene polish (#221 to #230) it plays on the field; step through it, gathering every line, and answer the leader's
// talk choices (t0, t1, t2) on the way, up to the scene's own question
await p.evaluate(l=>{GAME_CAMPAIGN.checkMoves(GAME_SHELL.state(),l);GAME_STORY_SCREENS.tick()},loc);await p.waitForTimeout(900);
const scn=()=>p.evaluate(()=>({on:!!Battle.sceneState(),dlg:(document.querySelector('#scDlg')||{}).innerText||'',btns:[...document.querySelectorAll('#scDlg .ch button')].map(x=>({c:x.dataset.c,t:x.innerText}))}));
let seen='',s=await scn();ok('the union opening plays as a scene',s.on);
for(let i=0;i<80&&s.on&&!(s.btns.length&&!/^t\d$/.test(s.btns[0].c));i++){seen+=' | '+s.dlg;
  await p.evaluate(()=>{const b=document.querySelector('#scDlg .ch button');if(b)b.click();else document.getElementById('scn').click()});await p.waitForTimeout(i<3?1200:500);s=await scn()}
seen+=' | '+s.dlg;let t=seen.replace(/\n+/g,' ');
ok('the opening scene names the realm and its motto',/Restored Throne/.test(t)&&/One road, one law/.test(t),t.slice(0,600));
ok('it tells of a war won, not a Moot',/last of the old powers has fallen|last enemy banner/.test(t)&&!/Moot/.test(t),t.slice(0,600));
const oath=s.btns.find(x=>/Swear to the new realm/.test(x.t));ok('it offers the oath',!!oath,JSON.stringify(s.btns));
if(oath){await p.evaluate(c=>document.querySelector('#scDlg .ch button[data-c="'+c+'"]').click(),oath.c);await p.waitForTimeout(500)}
for(let i=0;i<30&&(s=await scn()).on;i++){await p.evaluate(()=>{const b=document.querySelector('#scDlg .ch button');if(b)b.click();else document.getElementById('scn').click()});await p.waitForTimeout(400)}
const rk=await p.evaluate(()=>{const S=GAME_SAVE,st=GAME_SHELL.state();return S.sworn(st)+' '+(S.getRank(st,'realm')||{}).rank});
ok('swearing makes you a Sworn Sword of the Restored Throne',rk==='realm 1',rk);
await closeAll();await p.waitForTimeout(300);
// the Factions tab
await p.evaluate(()=>[...document.querySelectorAll('#sh-col .sh-tabs button')].find(x=>/Factions/.test(x.innerText)).click());await p.waitForTimeout(400);
t=await text('#sh-col');ok('the Factions tab says the realm is one, with its motto and ruler',/The realm is one: the Restored Throne/.test(t)&&/One road, one law/.test(t)&&/rules from Crown Keep/.test(t),t.slice(0,700));
ok('your rank is in the realm',/Sworn Sword/.test(t)&&/Restored Throne · rank 1 of 4/.test(t));
const cards=(t.split('(your people)')[1]||'').split(/How the realm sees you/i)[0];
ok('the absorbed factions are gone from the faction cards',/Restored Throne/.test(cards)&&!/Royal|Mercantile Syndicate|Ascendant Synod|Broken Banner/.test(cards),cards);
ok('no relation numbers are shown',!/-?0\.\d\d/.test(t));
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();
