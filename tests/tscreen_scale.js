// The interface's one scale (game/screen_scale.js) on small phones, phones, tablets and computers: the scale itself, taps that
// land where they are aimed, Confirm beside the tile and on the screen, the world map, a turned tablet. SHOTS=<folder> saves pictures.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
const URL=process.env.GAME_URL||'http://localhost:8766/index.html',SHOTS=process.env.SHOTS;
const SCREENS=[['small phone',320,568,1,.89],['phone',390,844,1,1],['phone sideways',844,390,1,1],['tablet',820,1180,1,1.38],['tablet sideways',1180,820,1,1.38],['computer',1440,900,0,1.47]];
(async()=>{const br=await chromium.launch();
for(const [n,w,h,touch,want] of SCREENS){
  const ctx=await br.newContext({viewport:{width:w,height:h},isMobile:!!touch,hasTouch:!!touch,deviceScaleFactor:1}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const shot=async k=>{if(SHOTS)await p.screenshot({path:`${SHOTS}/${n.replace(/ /g,'_')}_${k}.png`})};
  await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});
  await p.goto(URL);await p.waitForTimeout(2500);
  const v=await p.evaluate(()=>({s:GAME_SCALE.s,mode:GAME_SCALE.mode,iw:innerWidth,ih:innerHeight,meta:document.querySelector('meta[name=viewport]').content,dw:document.getElementById('shell').offsetWidth}));
  ok(n+': the scale',v.s===want&&v.mode===(touch?'meta':'zoom'),v);
  ok(n+': the game sees the scaled size',Math.abs(v.iw-w/want)<2&&Math.abs(v.dw-v.iw)<2,v);
  if(want===1)ok(n+': the page is untouched',v.meta==='width=device-width,initial-scale=1,viewport-fit=cover'&&!await p.evaluate(()=>document.documentElement.style.zoom),v);
  // the world map
  await p.click('button:has-text("New campaign")');await p.waitForTimeout(300);await shot('1new');
  await p.click('button:has-text("Begin")',{force:true});await p.waitForTimeout(1500);await p.evaluate(()=>{try{Battle.skipScene()}catch(e){}});await p.waitForTimeout(1500);await shot('2map');
  // a battle
  await p.evaluate(()=>{document.getElementById('shell').classList.remove('on');document.querySelectorAll('#ss-sheet,#sh-sheet').forEach(e=>e.classList.remove('on'));const B=(c,n)=>({id:n,name:n,primary:c,level:3});
    Battle.start({map:'greycrown_peak',placement:false,hideOverlay:true,firstStrike:'P',playerBuilds:[B('squire','Ada'),B('scout','Bryn'),B('acolyte','Cole')],enemyBuilds:[B('rogue','Xan'),B('scout','Yor'),B('squire','Zed')],onEnd:()=>{}})});
  const mv=p.locator('#acts button',{hasText:/^\s*Move/}).first();await mv.waitFor({state:'visible',timeout:40000});await p.waitForTimeout(900);await shot('3battle');
  await mv.click();await p.waitForTimeout(700);
  const got=await p.evaluate(()=>{window.__taps=[];$('cv').addEventListener('click',e=>{const t=pickTile(e);__taps.push(t&&[t.x,t.y])},true);
    const r=$('cv').getBoundingClientRect(),near=HITS.filter(h=>Math.hypot(h.cx-HITS.find(q=>q.x===active.x&&q.y===active.y).cx,h.cy-HITS.find(q=>q.x===active.x&&q.y===active.y).cy)<HEXR()*2.2&&!units.some(u=>u.x===h.x&&u.y===h.y));
    const real=GAME_SCALE.mode==='zoom'?GAME_SCALE.s:1; // real pixels to aim at, worked out from the page's own numbers
    return near.map(h=>({x:h.x,y:h.y,px:(r.left+h.cx)*real,py:(r.top+h.cy)*real,over:document.elementFromPoint((r.left+h.cx)*real,(r.top+h.cy)*real)===$('cv')})).filter(h=>h.over)});
  let hit=0,ask=null;
  for(const t of got){await p.mouse.click(t.px,t.py);await p.waitForTimeout(350);
    const l=await p.evaluate(()=>__taps.pop());if(l&&l[0]===t.x&&l[1]===t.y)hit++;
    ask=await p.evaluate(()=>{const a=$('ask');if(!a||!a.offsetHeight)return null;const r=a.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:innerWidth,h:innerHeight}});
    if(ask){ask.tx=t.px/(v.mode==='zoom'?want:1);ask.ty=t.py/(v.mode==='zoom'?want:1);break}}
  ok(n+': a tap lands on the tile under it',got.length&&hit>0,{tried:got.length,hit});
  ok(n+': Confirm opens on the screen',ask&&ask.l>=0&&ask.t>=0&&ask.r<=ask.w+1&&ask.b<=ask.h+1,ask);
  ok(n+': and beside the tile',ask&&Math.hypot(Math.max(ask.l-ask.tx,0,ask.tx-ask.r),Math.max(ask.t-ask.ty,0,ask.ty-ask.b))<150,ask);
  await shot('4confirm');
  if(n==='tablet'){await p.setViewportSize({width:h,height:w});await p.waitForTimeout(900);const q=await p.evaluate(()=>[GAME_SCALE.s,innerWidth,innerHeight]);ok('a turned tablet keeps its scale',q[0]===want&&Math.abs(q[1]-h/want)<2,q);await shot('5turned')}
  if(n==='computer'){await p.setViewportSize({width:800,height:450});await p.waitForTimeout(500);const q=await p.evaluate(()=>[GAME_SCALE.s,innerWidth,innerHeight]);ok('a small window goes back to 1',q[0]===1&&q[1]===800,q)}
  ok(n+': no page errors',!errs.length,errs);await ctx.close()}
await br.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
