// Wide screens (design: dev_notes, "One interface scale"): the map fills the width, a place's card opens beside it and the map stays live,
// other sheets are a dimmed panel, tabs use two columns, a resize keeps the spot; a tablet upright and a phone keep the bottom sheet.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
const SCREENS=[['computer',1440,900,0,1],['tablet sideways',1180,820,1,1],['phone sideways',844,390,1,1],['tablet upright',820,1180,1,0],['phone',390,844,1,0]];
(async()=>{const br=await chromium.launch();
for(const [n,w,h,touch,wide] of SCREENS){
  const ctx=await br.newContext({viewport:{width:w,height:h},isMobile:!!touch,hasTouch:!!touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms),near=(a,b,d=2)=>Math.abs(a-b)<=d;
  await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});
  await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await W(2300);
  await p.click('button:has-text("New campaign")');await W(200);await p.click('button:has-text("Begin")',{force:true});await W(1300);await E(()=>{try{Battle.skipScene()}catch(e){}});await W(1000);
  await E(()=>{document.querySelectorAll('#ss-sheet').forEach(e=>e.classList.remove('on'));const st=GAME_SHELL.state(),C=GAME_CAMPAIGN;C.tipSkip(st);C.guideCoach=()=>null;C.guideCheck=()=>[];
    const id=Object.keys(C.JOBS).find(i=>{const o=C.JOBS[i];return o.steps&&o.at&&!o.hidden});st.world.jobs=st.world.jobs||{};window.__jl=C.jobList;C.jobList=s=>[Object.assign({},C.JOBS[id],{id,state:'active',steps:[{text:'A step',done:false}]})];GAME_SHELL.render()});await W(600);
  const R=()=>E(()=>{const r=q=>{const e=document.querySelector(q);if(!e||!e.offsetWidth)return null;const x=e.getBoundingClientRect();return{l:x.left,t:x.top,r:x.right,b:x.bottom}},m=document.querySelector('.sh-map');return{iw:innerWidth,ih:innerHeight,cls:document.getElementById('shell').className,map:r('.sh-map'),pan:r('#sh-sheet.on .p'),tabs:r('.sh-tabs'),fl:r('.sh-float .card'),inner:m&&m.firstChild.getBoundingClientRect().width,f:m&&[(m.scrollLeft+m.clientWidth/2)/m.scrollWidth,(m.scrollTop+m.clientHeight/2)/m.scrollHeight],title:(document.querySelector('#sh-sheet.on h2')||{}).textContent}});
  const dot=name=>E(nm=>{const r=document.querySelector('.sh-map button.n[aria-label="'+nm+'"]').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},name);
  let q=await R();ok(n+': the map fills the width',near(q.map.l,0)&&near(q.map.r,q.iw)&&q.inner>=q.iw-1,q);ok(n+': wide or not',/\bwide\b/.test(q.cls)===!!wide,q.cls);
  if(wide&&q.ih>=520)ok(n+': your quests float inside the map',q.fl&&q.fl.r<=q.map.r&&q.fl.b<=q.map.b&&q.map.b<=q.tabs.t+1,q);else ok(n+': your quests stay below the map',!q.fl);
  await E(()=>GAME_SHELL.nodeSheet('rivermeet'));await W(350);q=await R();const d=await dot('Rivermeet');
  if(wide){
    ok(n+': a place opens in a panel beside the map',q.pan&&near(q.pan.r,q.iw)&&near(q.pan.t,0)&&near(q.pan.b,q.ih)&&near(q.map.r,q.pan.l)&&near(q.tabs.r,q.pan.l),q);
    ok(n+': and is in sight',d[0]>q.map.l&&d[0]<q.pan.l&&d[1]>q.map.t&&d[1]<q.map.b,[d,q.map]);
    await p.locator('.sh-map button.n[aria-label="Kingsway Cross"]').click();await W(300);q=await R();ok(n+': another place can be picked meanwhile',q.title==='Kingsway Cross',q.title);
    await p.locator('.sh-tabs button',{hasText:'Journal'}).click();await W(300);q=await R();ok(n+': a tab puts the panel away',!q.pan&&!/side/.test(q.cls),q);
    await p.locator('.sh-tabs button',{hasText:'Map'}).click();await W(300);await E(()=>GAME_SHELL.nodeSheet('rivermeet'));await W(300);
    await E(()=>{const m=document.querySelector('.sh-map').firstChild;m.dispatchEvent(new MouseEvent('click',{bubbles:true}))});await W(200);q=await R();ok(n+': so does tapping bare map',!q.pan&&near(q.map.r,q.iw),q);
    await E(()=>GAME_SHELL.factionSheet('crown'));await W(300);q=await R();ok(n+': any other sheet dims the map behind it',q.pan&&!/look/.test(q.cls)&&await E(()=>{const b=getComputedStyle(document.getElementById('sh-sheet'));return b.pointerEvents!=='none'&&/0\.62/.test(b.backgroundColor)}),q);
  }else{ok(n+': a place opens in a sheet from the bottom',q.pan&&near(q.pan.l,0)&&near(q.pan.r,q.iw)&&near(q.pan.b,q.ih)&&q.pan.t>q.ih*.1,q)}
  await p.keyboard.press('Escape');await W(200);
  // a road stop: it has to be answered, so on a wide screen it is a window in the middle, not the side panel
  await E(()=>{const C=GAME_CAMPAIGN,t=C.travel,to=Object.keys(C.NODES[GAME_SHELL.state().world.location].links)[0];C.travel=st=>({ok:true,events:[],days:1,wander:{kind:'gift',text:'A patrol waves you over.',gold:5}});try{GAME_SHELL.travelPath([GAME_SHELL.state().world.location,to])}finally{setTimeout(()=>{C.travel=t},50)}});await W(900);q=await R();
  ok(n+': a road stop '+(wide?'is a window in the middle, the map whole behind it':'comes up from the bottom'),q.title==='A friendly patrol'&&(wide?near(q.pan.l,q.iw-q.pan.r)&&near(q.pan.t,q.ih-q.pan.b)&&q.pan.t>8&&near(q.map.r,q.iw):near(q.pan.b,q.ih)&&near(q.pan.l,0)),q);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/stop_'+n.replace(/ /g,'_')+'.png'});
  await p.keyboard.press('Escape');await W(200);
  await p.locator('.sh-tabs button',{hasText:'Roster'}).click();await W(300);const c=await E(()=>[...document.querySelectorAll('.card[data-unit]')].slice(0,2).map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right]}));
  ok(n+': the roster is in '+(wide?'two columns':'one column'),wide?c[1][0]>=c[0][2]&&near(c[0][1],c[1][1]):near(c[0][0],c[1][0]),c);
  await p.locator('.sh-tabs button',{hasText:'Map'}).click();await W(400);
  if(n==='computer'||n==='tablet sideways'){const a=(await R()).f;await p.setViewportSize(touch?{width:h,height:w}:{width:1100,height:760});await W(1000);q=await R();ok(n+': a '+(touch?'turn':'resize')+' redraws the map on the same spot',near(q.map.r,q.iw)&&Math.hypot(q.f[0]-a[0],q.f[1]-a[1])<.04,[a,q]);if(touch)ok(n+': and upright it is not wide',!/\bwide\b/.test(q.cls),q.cls)}
  await p.click('button:has-text("World")');await W(500);q=await R();ok(n+': the world map fills the width',q.inner>=q.iw-1&&near(q.map.r,q.iw),q);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/wide_'+n.replace(/ /g,'_')+'.png'});
  ok(n+': no page errors',!errs.length,errs);await ctx.close()}
await br.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
