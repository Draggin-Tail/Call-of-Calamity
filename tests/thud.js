// The full-screen battle HUD in portrait and landscape: no page scrolling, the command menu fits on screen, the board zooms, pans and rotates,
// a skill list replaces the commands, others' turns hide the menu, and the ⋯ menu holds the camera, FX, Log and Retreat. Serve the game folder on 8766 first (node serve.js &), then:
// NODE_PATH=$(npm root -g) node thud.js
const {chromium}=require('playwright');
let fails=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)fails++};
async function run(b,w,h,tag){
  const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(1000);
  const clickT=async(sel,t)=>{await p.evaluate(([sel,t])=>{const x=[...document.querySelectorAll(sel)].find(x=>x.innerText.trim()===t&&x.offsetParent);x&&x.click()},[sel,t]);await p.waitForTimeout(400)};
  await clickT('#sh-sheet button','Close');await clickT('#ss-sheet button','Onward');
  await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.location='thornfield';C.discover(s,'thornfield');GAME_SHELL.render()});
  await clickT('#sh-col button','Map');
  await p.evaluate(()=>document.querySelector('button.n[aria-label="Thornfield"]').click());await p.waitForTimeout(400);
  await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet button')].find(x=>/^Fight:/.test(x.innerText.trim())).click());await p.waitForTimeout(400);
  await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet button')].find(x=>/Start battle/.test(x.innerText)).click());await p.evaluate(()=>{if(Battle.sceneState())Battle.skipScene()});/* a quest fight's scene (quest_scenes.js) */await p.waitForTimeout(2500);
  const inView=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||!e.offsetParent)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1},sel);
  ok(tag+': placement shows Begin battle on screen',await p.evaluate(()=>{const x=[...document.querySelectorAll('#acts button')].find(x=>/Begin battle/.test(x.innerText));if(!x)return false;const r=x.getBoundingClientRect();return r.bottom<=innerHeight+1}));
  const tip=()=>p.evaluate(()=>{const e=document.getElementById('coach');if(!e)return true;const r=e.getBoundingClientRect(),b=[...e.querySelectorAll('button')].pop().getBoundingClientRect(),t=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);return r.top>=0&&r.bottom<=innerHeight&&e.contains(t)});
  ok(tag+': a first-week tip is whole and tappable while placing',await p.evaluate(()=>!!document.getElementById('coach'))&&await tip());
  await clickT('#acts button','Begin battle');
  for(let i=0;i<20;i++){if(await p.evaluate(()=>{const e=document.querySelector('#acts button.cmd');return!!(e&&e.offsetParent)&&!busy}))break;await p.waitForTimeout(1000)}
  ok(tag+': and on your turn',await tip());
  ok(tag+': the action points stand in one row',await p.evaluate(()=>new Set([...document.querySelectorAll('#who .pip')].map(e=>e.offsetTop)).size===1));
  ok(tag+': the page itself never scrolls',await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1));
  ok(tag+': the command panel is fully on screen',await inView('#info'));
  ok(tag+': the active unit card is on screen',await inView('#cards .uc.now'));
  ok(tag+': the map reaches under the panels: no solid band at the bottom',await p.evaluate(()=>getComputedStyle(document.getElementById('hud')).backgroundImage==='none'&&document.getElementById('bw').clientHeight===innerHeight));
  ok(tag+': the card shows HP and MP, and no turn meter',await p.evaluate(()=>{const c=document.querySelector('#cards .uc.now');return!!c.querySelector('.hp')&&!/\bCT\b/.test(c.textContent)}));
  ok(tag+': the unit whose turn it is stands clear of the panels',await p.evaluate(()=>{const t=HITS.find(h=>h.x===active.x&&h.y===active.y),c=document.getElementById('cv').getBoundingClientRect(),x=c.left+t.cx,y=c.top+t.cy;return x>0&&x<innerWidth&&y>0&&!['info','cards','bar'].some(i=>{const r=document.getElementById(i).getBoundingClientRect();return x>r.left&&x<r.right&&y>r.top&&y<r.bottom})}));
  const tags=await p.evaluate(()=>{const o=active.st;active.st=Object.assign({},o,{shield:8,quick:2,haste:2,steeled:2,slow:2,blind:1,marked:2,exposed:2,silence:1,feral:2,regen:{n:3,d:4}});render();const b=document.querySelector('#cards .uc.now .tags'),r={n:b.children.length,last:b.lastChild.textContent,all:tagsOf(active).length,fits:b.scrollHeight<=b.clientHeight+1,regen:/Regen 3/.test(b.textContent)};active.st=o;render();return r});
  ok(tag+': tags keep to two rows and the last counts the rest '+JSON.stringify(tags),tags.fits&&tags.regen&&tags.last==='+'+(tags.all-tags.n+1));
  ok(tag+': others\' turns hide the command menu',await p.evaluate(()=>{const a=active,b=busy;active=units.find(u=>u.team==='E');busy=true;render();const h=!document.getElementById('info').offsetHeight&&!!document.querySelector('#cards .uc.E');active=a;busy=b;render();return h&&!!document.getElementById('info').offsetHeight}));
  ok(tag+': the turn order shows portraits',await p.evaluate(()=>document.querySelectorAll('#bar .chip img').length>=4));
  const clear=()=>p.evaluate(()=>{const B=[...document.querySelectorAll('#cam button')].map(e=>[e,e.getBoundingClientRect()]);return B.length===5&&B.every(([e,r])=>r.height>=36&&r.left>=0&&r.bottom<=innerHeight&&e===document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)&&!['bar','obj','hint','cards','info','top'].some(i=>{const q=document.getElementById(i).getBoundingClientRect();return q.height&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom}))});
  const tipShown=v=>p.evaluate(v=>{const e=document.getElementById('coach');if(e)e.style.display=v},v);await tipShown('none'); // a first-week tip lies over everything until it is answered
  ok(tag+': turn and zoom are on screen, clear of every panel',await clear());
  const vm=()=>p.evaluate(()=>VMODE),v0=await vm();await p.click('#cam #vtb');const v1=await vm();await p.click('#cam #vtb');await p.click('#cam #vtb');ok(tag+': one tap changes the camera height',v1!==v0&&await vm()===v0);
  const zq=await p.evaluate(()=>ZEFF);await p.click('#cam [aria-label="Zoom in"]');const zr=await p.evaluate(()=>ZEFF);await p.click('#cam [aria-label="Zoom out"]');ok(tag+': one tap zooms',zr>zq);await tipShown('');
  const z0=await p.evaluate(()=>ZEFF);await p.evaluate(()=>zoomBy(1.5));await p.waitForTimeout(300);
  const zz=await p.evaluate(()=>{const bw=document.getElementById('bw');bw.scrollTo(60,40);return {z:ZEFF,sw:bw.scrollWidth,cw:bw.clientWidth,sl:bw.scrollLeft,st:bw.scrollTop}});
  ok(tag+': zoom in makes the board bigger ('+z0.toFixed(2)+' -> '+zz.z.toFixed(2)+')',zz.z>z0);
  ok(tag+': a zoomed board can be panned',zz.sw>zz.cw&&zz.sl>0);
  const t0=await p.evaluate(()=>VIEW.t);await p.evaluate(()=>document.querySelector('#cam .rot.r').click());await p.waitForTimeout(300);
  ok(tag+': the rotate button turns the view',await p.evaluate(t=>VIEW.t===t+60,t0));
  await p.evaluate(()=>document.querySelector('#acts button.cmd').click());await p.waitForTimeout(300);
  ok(tag+': a skill list replaces the commands, with a back row',await p.evaluate(()=>!!document.querySelector('#acts button.back')&&![...document.querySelectorAll('#acts button')].some(x=>/^Move/.test(x.innerText))));
  const rows=await p.evaluate(()=>{const m=menu,ab=active.ab,pr=active.build.primary,o={n:0,bad:[]},hit=(a,b)=>a.height&&b.height&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
    for(const j in JOBS){const l=(JOBS[j].ab||[]).filter(a=>AB[a]);if(!l.length)continue;active.ab=[active.attackId,...l];active.build.primary=j;menu='p';render();
      if(hit(document.getElementById('hint').getBoundingClientRect(),document.getElementById('info').getBoundingClientRect()))o.bad.push(j+': under the hint');
      for(const x of document.querySelectorAll('#acts button[data-sk]')){const s=x.querySelector('small'),X=LO.resolve(active,AB[x.dataset.sk]),mp=manaCost(active,x.dataset.sk);o.n++;if(!s.offsetHeight||!s.textContent.trim()||s.offsetHeight>28||(!AB[x.dataset.sk].tip&&(mp&&!s.textContent.includes(mp+' MP')||X.r>1&&!s.textContent.includes('range '+X.r))))o.bad.push(x.innerText)}}
    active.ab=ab;active.build.primary=pr;menu=m;render();return o});
  ok(tag+': every skill in every class list shows its numbers in two lines at most, clear of the hint ('+rows.n+' rows)',rows.n>300&&!rows.bad.length);if(rows.bad.length)console.log(rows.bad.slice(0,8));
  await p.evaluate(()=>document.querySelector('#acts button.back').click());await p.waitForTimeout(300);
  ok(tag+': back returns to the commands',await p.evaluate(()=>[...document.querySelectorAll('#acts button')].some(x=>/^Move/.test(x.innerText))));
  // ---- aim and confirm: the answer stands beside the target, the forecast between two cards
  const st=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),vis=id=>!!document.getElementById(id).offsetHeight,box=e=>e.getBoundingClientRect(),hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,o={};
    ZOOM=null;pick('move');const k=[...mvMap().keys()][0].split(',').map(Number);await tap(...k);await w(600);const ask=document.getElementById('ask');
    o.move=ask.innerText;o.menu=vis('info');o.cards=document.querySelectorAll('#cards .uc').length;o.hgt=document.querySelector('#hgt b').textContent===fmtH(ht(k[0],k[1]));
    ask.lastElementChild.click();o.back=!vis('ask')&&vis('info');
    const f=units.find(u=>u.team==='E');let t=null;for(let y=0;y<H&&!t;y++)for(let x=0;x<W&&!t;x++)if(inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&dist({x,y},active)===1)t=[x,y];f.x=t[0];f.y=t[1];f.hp=f.max;
    pick(active.attackId);await tap(f.x,f.y);await w(600);const a=box(ask),c=[...document.querySelectorAll('#cards .uc')];
    o.atk=ask.innerText;o.two=c.length===2&&c[1].classList.contains('E');o.loss=!!c[1].querySelector('.loss');o.num=+document.querySelector('.pred .num').textContent===predict(active,mode,f).dmg;o.lit=document.querySelectorAll('#bar .chip.tgt').length>0;
    o.on=a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight&&!hit(a,box(document.getElementById('cards')))&&!hit(a,box(document.getElementById('hint')));
    const h=HITS.find(q=>q.x===f.x&&q.y===f.y),cv=box(document.getElementById('cv')),x=cv.left+h.cx,y=cv.top+h.cy;o.seen=y<box(document.getElementById('cards')).top&&!(x>a.left&&x<a.right&&y>a.top&&y<a.bottom);
    o.cam=!hit(a,box(document.getElementById('cam')))&&!hit(box(document.getElementById('cam')),box(document.getElementById('cards')));cancelAct();return o});
  ok(tag+': turn and zoom stay clear while confirming',st.cam);
  ok(tag+': a move is confirmed beside its tile, with one card and no menu',/^Move here/.test(st.move)&&/Cancel/.test(st.move)&&!st.menu&&st.cards===1);
  ok(tag+': the height shown is the chosen tile\'s',st.hgt);ok(tag+': Cancel brings the menu back',st.back);
  ok(tag+': an attack shows two cards, the number and the HP it takes',/^Confirm · \d AP/.test(st.atk)&&st.two&&st.loss&&st.num);
  ok(tag+': the target is lit in the turn bar, and in plain sight',st.lit&&st.seen);ok(tag+': the popup is on screen, clear of the cards and the pill',st.on);
  // ---- inspect: tap a unit for its card, hold a card for the Status screen, hold a tag for what it does
  const vis=sel=>p.evaluate(q=>{const e=document.querySelector(q);return!!e&&e.offsetHeight>0},sel);
  const hold=async sel=>{const r=await (await p.$(sel)).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});await p.waitForTimeout(450)};
  await p.evaluate(()=>{const e=document.getElementById('coach');if(e)e.remove();COACHQ=[]});
  const foe=await p.evaluate(async()=>{const f=units.find(u=>u.team==='E');Object.assign(f.st,{bleed:{n:3,d:4},slow:2});await tap(f.x,f.y);await new Promise(r=>setTimeout(r,700));return{n:f.n,cards:document.querySelectorAll('#cards .uc').length,each:LO.dotDefence(f,'bleed',4),turn:Math.round(LO.dotDefence(f,'bleed',4)),all:Math.round(LO.dotDefence(f,'bleed',4)*3)}});
  ok(tag+': tapping a unit puts its card with yours and hides the menu',foe.cards===2&&!(await vis('#info')));
  await hold('#cards .uc.r .tags span');const why=await p.evaluate(()=>{const e=document.querySelector('#why>div');if(!e)return null;const r=e.getBoundingClientRect();return{t:e.innerText,on:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}});
  ok(tag+': holding Bleed explains it with live numbers',!!why&&why.on&&/Bleed/.test(why.t)&&new RegExp('Damage each turn\\s+'+foe.turn+'\\b').test(why.t)&&/Turns left\s+3/.test(why.t)&&new RegExp('Still to come\\s+'+foe.all+'\\b').test(why.t));
  await p.mouse.click(4,h-4);await p.waitForTimeout(150);ok(tag+': a tap closes it',!(await vis('#why')));
  await hold('#cards .uc.r .pt');const S1=await p.evaluate(()=>{const e=document.getElementById('stv');return e&&{t:e.innerText,tags:e.querySelectorAll('.stv-tags span').length,b:[...e.querySelectorAll('button')].map(x=>x.innerText.trim())}});
  ok(tag+': holding an enemy card opens its Status, read only',!!S1&&S1.t.includes(foe.n)&&S1.tags>=2&&!/EXP|\bJP\b/.test(S1.t)&&!S1.b.some(x=>/^(Classes|Equip|Learn)$/.test(x)));
  const own=await p.evaluate(()=>{const n=+document.querySelector('#stv .stv-nav span').textContent.split('/')[1];for(let i=0;i<n;i++){const t=document.getElementById('stv').innerText;if(/EXP/.test(t))return{t,n};document.querySelector('#stv [aria-label="Next unit"]').click()}return null});
  ok(tag+': the arrows reach your own, who show EXP and JP',!!own&&/JP/.test(own.t)&&own.n>=4);
  await p.evaluate(()=>[...document.querySelectorAll('#stv button')].find(x=>x.innerText.trim()==='Back').click());ok(tag+': Back returns to the battle',!(await vis('#stv'))&&!(await vis('#shell')));
  await p.evaluate(async()=>{await tap(FOCUS.x,FOCUS.y)});ok(tag+': tapping the unit again brings the menu back',await vis('#info'));
  await hold('#cards .uc.now .pt');ok(tag+': your own card opens too, even while the map slides',await vis('#stv'));await p.evaluate(()=>GAME_SHELL.inspectClose());
  ok(tag+': the battle menu starts closed',!(await inView('#sh-retreat')));
  await p.evaluate(()=>document.getElementById('mnb').click());await p.waitForTimeout(200);
  ok(tag+': the ⋯ menu shows Log and Retreat',await inView('#sh-retreat')&&await p.evaluate(()=>[...document.querySelectorAll('#top span button')].some(x=>x.innerText.trim()==='Log'&&x.offsetParent)));
  ok(tag+': the ⋯ menu still centres the view',await p.evaluate(()=>[...document.querySelectorAll('#top .zm button')].filter(b=>b.offsetHeight).length===1)&&await inView('.zm'));
  ok(tag+': no page errors',!errs.length);if(errs.length)console.log(errs);
  await p.close();
}
(async()=>{const b=await chromium.launch();await run(b,390,664,'portrait');await run(b,844,390,'landscape');await b.close();console.log(fails?fails+' FAILED':'ALL PASS')})().catch(e=>{console.log('ERR',e.message.split('\n')[0]);process.exit(1)});
