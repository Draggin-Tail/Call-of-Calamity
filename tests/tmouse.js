// Mouse controls (game/mouse.js) on the battle board and the world map: drag pans and does not click or turn the view, the wheel
// zooms on the pointer, a right-click explains, holding the left button does not; a finger still holds.
const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1280,height:800}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await W(2500);
// real pixels per page pixel: not 1 where screen_scale.js zooms the page
const K=await E(()=>window.GAME_SCALE&&GAME_SCALE.mode==='zoom'?GAME_SCALE.s:1),M=p.mouse,drag=async(x,y,dx,dy)=>{await M.move(x*K,y*K);await M.down();await M.move((x+dx/2)*K,(y+dy/2)*K);await M.move((x+dx)*K,(y+dy)*K);await M.up();await W(120)};
await p.click('button:has-text("New campaign")');await W(300);await p.click('button:has-text("Begin")',{force:true});await W(1500);await E(()=>{try{Battle.skipScene()}catch(e){}});await W(1500);
// ---- the world map
for(let i=0;i<6&&!await E(()=>/wheel/.test((document.getElementById('sh-coach')||{}).textContent||''));i++){const b=p.locator('#sh-sheet button:visible, #sh-coach button:has-text("Got it"):visible').last();if(await b.count())await b.click().catch(()=>{});await W(400)}
const box=()=>E(()=>{const b=document.querySelector('.sh-map'),r=b.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,l:b.scrollLeft,t:b.scrollTop,sw:b.scrollWidth}});
const says=await E(()=>document.getElementById('sh-coach')&&document.getElementById('sh-coach').textContent);ok('map: the lesson speaks of the wheel',/mouse wheel/.test(says||''),says);
let a=await box();await E(()=>{window.__c=0;document.querySelector('.sh-map').addEventListener('click',()=>__c++)});
await drag(a.x+a.w*.5,a.y+a.h*.7,-90,-60);let b=await box();ok('map: a drag pans it with the pointer',Math.abs(b.l-a.l-90)<3&&Math.abs(b.t-a.t-60)<3,[a,b]);
ok('map: and clicks nothing',await E(()=>__c===0&&!(document.querySelector('#sh-sheet.on'))));
const at=[a.x+a.w*.3,a.y+a.h*.7],under=q=>[(q.l+at[0]-q.x)/q.sw,(q.t+at[1]-q.y)/q.sw];
await M.move(at[0]*K,at[1]*K);a=await box();await M.wheel(0,120);await W(500);b=await box();ok('map: the wheel zooms out',b.sw<a.sw*.95,[a.sw,b.sw]);
await M.wheel(0,-120);await W(500);b=await box();ok('map: and in, on the pointer',b.sw>a.sw*.97&&Math.abs(under(a)[0]-under(b)[0])<.02&&Math.abs(under(a)[1]-under(b)[1])<.02,[under(a),under(b),a.sw,b.sw]);
// ---- the battle board
await E(()=>{document.getElementById('shell').classList.remove('on');const B=(c,n)=>({id:n,name:n,primary:c,level:3});
  Battle.start({map:'greycrown_peak',placement:false,hideOverlay:true,firstStrike:'P',playerBuilds:[B('squire','Ada'),B('scout','Bryn'),B('acolyte','Cole')],enemyBuilds:[B('rogue','Xan'),B('scout','Yor'),B('squire','Zed')],onEnd:()=>{}})});
await p.locator('#acts button',{hasText:/^\s*Move/}).first().waitFor({state:'visible',timeout:40000});await W(1000);
const st=()=>E(()=>{const b=$('bw'),c=$('cv').getBoundingClientRect(),u=HITS.find(h=>h.x===active.x&&h.y===active.y);return{l:b.scrollLeft,t:b.scrollTop,z:ZEFF,a:VIEW.t,f:!!FOCUS,ux:c.left+u.cx*c.width/$('cv').offsetWidth,uy:c.top+u.cy*c.height/$('cv').offsetHeight,cx:c.left,cw:c.width}});
const mid=await E(()=>{for(let y=innerHeight*.45;y<innerHeight*.7;y+=10)for(let x=innerWidth*.5;x>innerWidth*.2;x-=10){const k=window.GAME_SCALE&&GAME_SCALE.mode==='zoom'?GAME_SCALE.s:1;if(document.elementFromPoint(x*k,y*k)===$('cv')&&pickTile({clientX:x,clientY:y}))return[x,y]}});
a=await st();await drag(mid[0],mid[1],-80,-50);b=await st();
ok('board: a drag pans it with the pointer',Math.abs(b.l-a.l-80)<3&&Math.abs(b.t-a.t-50)<3,[a,b]);ok('board: and neither clicks nor turns the view',!b.f&&b.a===a.a,b);
await drag(mid[0],mid[1],80,50);a=await st();const fr=q=>(mid[0]-q.cx)/q.cw;
await M.move(mid[0]*K,mid[1]*K);await M.wheel(0,-120);await W(300);b=await st();ok('board: the wheel zooms in, on the pointer',b.z>a.z*1.08&&Math.abs(fr(a)-fr(b))<.01,[a.z,b.z,fr(a),fr(b)]);
await M.wheel(0,240);await W(300);const c=await st();ok('board: and out',c.z<b.z*.9,[b.z,c.z]);
for(let i=0;i<14;i++){await M.wheel(0,200);await W(40)}await W(200);a=await st();await drag(mid[0],mid[1],-90,0);b=await st();ok('board: zoomed right out, a drag still does not turn it',a.z<1.02&&b.a===a.a,[a,b]);
await E(()=>{ZOOM=null;render();focusActive(true)});await W(900);a=await st();
const open=()=>E(()=>{const s=document.getElementById('stv');return!!(s&&s.offsetHeight)}),shut=async()=>{await p.keyboard.press('Escape');await E(()=>{const b=[...document.querySelectorAll('#stv button')].find(x=>/back|close|✕|×/i.test(x.textContent+x.getAttribute('aria-label')));if(b)b.click()});await W(300)};
await M.move(a.ux*K,a.uy*K);await M.down();await W(600);const heldOpen=await open();await M.up();await W(200);ok('board: holding the left button on a unit opens nothing',!heldOpen&&!await open());
await M.click(a.ux*K,a.uy*K,{button:'right'});await W(400);ok('board: a right-click on a unit opens its Status',await open());await shut();ok('board: which closes again',!await open());
const tip=()=>E(()=>tipEl.style.display==='block'?tipEl.textContent:'');
const mb=await p.locator('#acts button',{hasText:/^\s*Move/}).first().boundingBox();await M.click(mb.x+20,mb.y+15,{button:'right'});await W(200);const t1=await tip();
ok('board: a right-click on a command explains it, and stays',t1.length>5&&!await E(()=>!!mode),t1);
await M.move(mid[0]*K,mid[1]*K);await M.click(mid[0]*K,mid[1]*K);await W(200);ok('board: the next click puts it away',!await tip());await E(()=>{FOCUS=null;inspect='';render()});await W(200);
await p.locator('#acts button',{hasText:/^\s*Move/}).first().click();await W(300);ok('board: a plain click still works',await E(()=>!!mode));
// a finger: a hold still explains
await E(()=>{const b=[...document.querySelectorAll('#acts button')].find(x=>x.dataset.d),r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',clientX:r.left+5,clientY:r.top+5}))});await W(500);ok('touch: a hold still explains',(await tip()).length>5);
await E(()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'})));ok('touch: and lets go with the finger',!await tip());
ok('no page errors',!errs.length,errs);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
await br.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
