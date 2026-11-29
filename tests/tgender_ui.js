// Sexes in the browser (design/gender_art.md): Man / Woman on the new-campaign screen (hero and companions), the recruit sheet's toggle and next name, portraits and board art by sex.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tgender_ui.js
const {chromium}=require('playwright');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>x.textContent==='New campaign').click());await p.waitForTimeout(400);
// hero woman, companion 1 man
await p.evaluate(()=>{const rows=document.querySelectorAll('#sh-col .row');const hero=[...document.querySelectorAll('button')].filter(x=>x.textContent==='Woman')[0];hero.click();});await p.waitForTimeout(200);
await p.evaluate(()=>{const c=document.querySelector('.sh-comp[data-i="1"]');[...c.querySelectorAll('button')].find(x=>x.textContent==='Man').click();});await p.waitForTimeout(200);
const names=await p.evaluate(()=>[...document.querySelectorAll('.sh-comp b')].map(x=>x.textContent));ok(names.join()==='Aldric,Joss','companion names follow sex '+names);
const src=await p.evaluate(()=>[...document.querySelectorAll('img.sh-face')].map(i=>i.getAttribute('src')));ok(/squire_f\.png$/.test(src[0]),'hero face '+src[0]);
await p.screenshot({path:'/tmp/s_new.png',fullPage:true});
await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>x.textContent==='Begin').click());await p.waitForTimeout(800);
await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());
const ro=await p.evaluate(()=>GAME_SHELL.state().roster.map(u=>[u.name,u.sex,u.primary]));
ok(ro[0][0]==='Mira'&&ro[0][1]==='f'&&ro[1][1]==='m'&&ro[2][1]==='m','roster '+JSON.stringify(ro));
// recruit a woman at Kingsway Cross
await p.evaluate(()=>{const st=GAME_SHELL.state();st.inventory.gold=5000;GAME_SHELL.render();});
await p.evaluate(()=>{[...document.querySelectorAll('#sh-col button')].find(x=>/^Map$/i.test(x.textContent.trim()))?.click()});await p.waitForTimeout(300);
await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.evaluate(()=>{const C=GAME_CAMPAIGN,s=GAME_SHELL.state();s.world.flags.guide_off=1;s.world.location='deepdelve';C.discover(s,'deepdelve');s.factions.standing.ironbound=0;GAME_SHELL.render();});
await p.evaluate(()=>document.querySelector('button.n[aria-label="Deepdelve"]').click());await p.waitForTimeout(400);
const hasR=await p.evaluate(()=>{const b=[...document.querySelectorAll('#sh-sheet button')].find(x=>/^Recruit/.test(x.textContent.trim()));if(b)b.click();return !!b});ok(hasR,'recruit button on the place sheet');await p.waitForTimeout(400);
await p.evaluate(()=>[...document.querySelectorAll('.sh-rsex button')].find(x=>x.textContent==='Woman').click());await p.waitForTimeout(300);
const nx=await p.evaluate(()=>document.querySelector('.sh-rsex .dim').textContent);ok(/Hilda/.test(nx),'next woman named '+nx);
await p.screenshot({path:'/tmp/s_rec.png'});
await p.evaluate(()=>[...document.querySelectorAll('#sh-sheet .card button')][1].click());await p.waitForTimeout(300);
const last=await p.evaluate(()=>{const r=GAME_SHELL.state().roster;const u=r[r.length-1];return [u.name,u.sex,u.primary]});ok(last[0]==='Hilda'&&last[1]==='f','hired '+JSON.stringify(last));
const urls=await p.evaluate(()=>{const r=GAME_SHELL.state().roster;return r.map(u=>PORT.url(GAME_SAVE.toBuild(u),'P'))});ok(/squire_f/.test(urls[0])&&/scout\.png/.test(urls[1])&&/_f\.png/.test(urls[3]),'portraits '+urls.join(' '));
const sp=await p.evaluate(()=>[PORT.look('enchanter',{sex:'m'}),PORT.look('enchanter',{sex:'f'}),PORT.look('warrior',{name:'Agathe'}),PORT.look('warrior',{name:'Bandit'}),PORT.look('dire_wolf',{sex:'f'})]);
ok(sp.join()==='enchanter_m,enchanter,warrior_f,warrior,dire_wolf','looks '+sp);
const imgs=await p.evaluate(async()=>{const fs=['portraits_gai/enchanter_m.png','sprites/gai/enemy/warrior_f.png','sprites/gai/ally/druid_m.png'];const r=[];for(const f of fs)r.push((await fetch(f)).ok);return r});ok(imgs.every(x=>x),'files served');
console.log(errs.join('\n'));ok(!errs.length,'no page errors');await b.close();console.log(fails?fails+' FAIL':'ALL PASS')})();
