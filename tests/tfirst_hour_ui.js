// The first hour (design/living_boards.md, part 3): the title menu and Extras, plain words on a new campaign, map names clear of markers, the map down to
// the tabs, Shop first on a town's card, skills readable before one is picked, and battle tips that do not hide what they speak of.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tfirst_hour_ui.js   (SHOTS=dir to save pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:780},hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
  const shot=n=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/fh_'+n+'.png'}):0,tap=re=>p.evaluate(re=>{const x=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&new RegExp(re).test(x.textContent.trim())).pop();if(x)x.click();return !!x},re);
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  const menu=()=>p.evaluate(()=>[...document.querySelectorAll('#sh-col button')].map(x=>x.textContent));
  let m=await menu();ok(m.includes('New campaign')&&m.includes('Extras')&&!m.some(t=>/Skirmish|simulator|Boss fight/.test(t)),'the title holds the campaign; the rest is under Extras ('+m.join(', ')+')');await shot('title');
  await tap('^Extras$');await p.waitForTimeout(300);m=await menu();ok(/Skirmish/.test(m)&&/simulator/.test(m)&&m.filter(t=>/Boss fight/.test(t)).length===2,'Extras holds them all');await shot('extras');
  await tap('^Boss fight: Harrowmere');await p.waitForTimeout(300);ok(await p.evaluate(()=>/Spoilers/.test(document.getElementById('sh-sheet').textContent)),'a boss fight still asks first');
  await tap('^Back$');await p.waitForTimeout(200);await tap('^Back$');await p.waitForTimeout(200);if(!(await menu()).includes('New campaign')){await tap('^Back$');await p.waitForTimeout(200)}
  ok((await menu()).includes('New campaign'),'Back returns to the title');
  await tap('^New campaign$');await p.waitForTimeout(400);const words=await p.evaluate(()=>document.getElementById('sh-col').textContent);
  ok(!/1-AP|JP gain|initiate blending/.test(words)&&/The Squire is a/.test(words)&&/The Apprentice is/.test(words)&&/The Acolyte is/.test(words)&&/The Scout is a/.test(words),'the first screen speaks plainly');await p.evaluate(()=>document.querySelector('#sh-col .sh-main').scrollTo(0,1e4));await shot('calling');
  await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(600);await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(900);
  for(let i=0;i<3;i++){await tap('^(Onward|Close)$');await p.waitForTimeout(150)}
  const gap=await p.evaluate(()=>Math.round(document.querySelector('.sh-tabs').getBoundingClientRect().top-document.querySelector('.sh-map').getBoundingClientRect().bottom));ok(gap>=0&&gap<4,'the map reaches the tabs (gap '+gap+')');
  // names against everything drawn on the map, at several zooms, with the whole human land known
  await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();Object.keys(C.NODES).forEach(id=>{if(C.NODES[id].region==='human'&&!C.NODES[id].hidden)C.discover(s,id)})});
  const clash=()=>p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),L=[...document.querySelectorAll('.sh-map .lbl')],O=[...document.querySelectorAll('.sh-map .n,.sh-map .bdg,.sh-map .qm')],hit=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    return {n:L.length,bad:L.filter(l=>{const r=R(l);return O.reduce((s,o)=>s+hit(r,R(o)),0)+L.reduce((s,o)=>s+(o===l?0:hit(r,R(o))),0)>.18*r.width*r.height}).map(l=>l.textContent)}});
  for(const z of [5,4,3,2]){await p.evaluate(z=>{const k='coc_mapz2',m=JSON.parse(localStorage.getItem(k)||'{}');for(let i=0;i<12;i++){const b=document.querySelector('.zc button[aria-label="Zoom in"]');b&&b.click()}for(let i=0;i<Math.round(Math.log(5/z)/Math.log(1.3));i++)document.querySelector('.zc button[aria-label="Zoom out"]').click()},z);await p.waitForTimeout(250);const c=await clash();ok(c.n>10&&c.bad.length<=c.n*(z>2?.04:.15),'zoom '+z+': names are clear of markers and each other ('+c.bad.length+' of '+c.n+(c.bad.length?': '+c.bad.slice(0,6):'')+')');await shot('map'+z)}
  await p.evaluate(()=>document.querySelector('button.n[aria-label="Kingsway Cross"]').click());await p.waitForTimeout(300);
  ok(await p.evaluate(()=>{return ([...document.querySelectorAll('#sh-sheet button')].find(x=>x.textContent==='Shop').compareDocumentPosition([...document.querySelectorAll('#sh-sheet b')].find(x=>x.textContent==='The tavern'))&4)>0}),'Shop comes before the tavern');await shot('town');
  await tap('^Close$');await tap('^Roster$');await p.waitForTimeout(200);await p.evaluate(()=>document.querySelector('#sh-col [data-unit]').click());await p.waitForTimeout(200);await tap('^Learn$');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>{const i=[...document.querySelectorAll('.stv-list .t i')],two=i.filter(e=>e.clientHeight>18).length,cut=i.filter(e=>e.scrollHeight>e.clientHeight+2).length;return two>2&&cut<=1}),'skills can be read before one is picked');await shot('learn');
  // the first fight's tips
  await p.evaluate(()=>{const C=GAME_CAMPAIGN;document.getElementById('shell').classList.remove('on');const st=GAME_SHELL.state();st.world.flags.tips_on=1;delete st.world.flags.tips_off;window.__seen=[];
    Battle.start({map:'first_golden_reach',hideOverlay:true,placement:true,closeFoe:true,coach:{get:id=>C.tipGet(st,id)||(C.TUTOR.TIPS.find(t=>t.id===id)),mark(id){__seen.push(id)},skip(){}}})});await p.waitForTimeout(900);
  const tip=()=>p.evaluate(()=>{const e=document.getElementById('coach');if(!e)return null;const w=e.getBoundingClientRect(),c=document.getElementById('cv').getBoundingClientRect(),k=c.width/document.getElementById('cv').clientWidth,P=HITS.filter(h=>PL?POS.P.some(([x,y])=>x===h.x&&y===h.y):units.some(u=>u.hp>0&&u.x===h.x&&u.y===h.y)).map(h=>[c.left+h.cx*k,c.top+h.cy*k]);
    return {t:e.querySelector('b').textContent,n:P.length,hid:P.filter(([x,y])=>x>w.left&&x<w.right&&y>w.top&&y<w.bottom).length,on:w.top>=0&&w.bottom<=innerHeight}});
  let t=await tip();ok(t&&t.on&&t.hid<=1,'the placing tip leaves the blue tiles in sight ('+JSON.stringify(t)+')');await shot('place');
  await tap('^Got it$');await p.waitForTimeout(300);await tap('^Begin battle$');await p.waitForTimeout(2500);t=await tip();if(t)ok(t.on&&t.hid<=2,'the next tip does not hide the fighters ('+JSON.stringify(t)+')');await shot('turn');
  ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
